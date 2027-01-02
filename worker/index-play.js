/* 保活アプリ 購入の確認サーバー(Cloudflare Workers) ※ グーグル課金の試し版(index-play.js)
   これは worker/index.js に「Google Playの購入を確かめる」部分を足したものです。
   ストア版を出すと決めるまで、Cloudflareには貼らないでください(本番は worker/index.js のまま)。
   グーグルの部分は、GP_PACKAGE と GP_SA_KEY を入れたときだけ動きます。入れなければ index.js と同じ動きです。
   - Stripeの「支払われました」の知らせ(webhook)を受けて、期限を記録する
   - アプリに「この購入コードは、いつまで有効か」を答える
   設定のしかたは worker/README.md を見てください。 */

const enc = new TextEncoder();
const GRACE_DAYS = 2; /* 更新の支払いが少し遅れても、すぐには閉じない */

function cors(env, extra) {
  return Object.assign({
    'access-control-allow-origin': env.ALLOW_ORIGIN || '*',
    'access-control-allow-methods': 'GET,POST,OPTIONS',
    'access-control-allow-headers': 'content-type',
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store'
  }, extra || {});
}
const json = (env, obj, status) => new Response(JSON.stringify(obj), { status: status || 200, headers: cors(env) });

function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), x => ('0' + x.toString(16)).slice(-2)).join(''); }
async function hmacHex(secret, msg) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode(msg)));
}
function safeEq(a, b) {
  if (a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
/* Stripeの署名を確かめる(にせの知らせを受けないため) */
export async function verifyStripe(body, header, secret, nowSec) {
  if (!header || !secret) return false;
  const parts = {}; header.split(',').forEach(p => { const i = p.indexOf('='); if (i > 0) (parts[p.slice(0, i)] = parts[p.slice(0, i)] || []).push(p.slice(i + 1)); });
  const t = parts.t && parts.t[0]; if (!t || !parts.v1) return false;
  if (Math.abs((nowSec || Math.floor(Date.now() / 1000)) - Number(t)) > 300) return false;
  const want = await hmacHex(secret, t + '.' + body);
  return parts.v1.some(v => safeEq(v, want));
}
function newToken() {
  const a = new Uint8Array(20); crypto.getRandomValues(a); /* 256は32で割り切れるので、かたよりなし */
  const alpha = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let t = '';
  for (let i = 0; i < 20; i++) t += alpha[a[i] % 32];
  return t;
}
async function stripeGet(env, path) {
  const r = await fetch('https://api.stripe.com/v1/' + path, { headers: { authorization: 'Bearer ' + env.STRIPE_SECRET_KEY } });
  return r.json();
}
async function stripePost(env, path, form) {
  const r = await fetch('https://api.stripe.com/v1/' + path, { method: 'POST', headers: { authorization: 'Bearer ' + env.STRIPE_SECRET_KEY, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(form).toString() });
  return r.json();
}
function periodEnd(sub) {
  if (sub.current_period_end) return sub.current_period_end;
  const it = sub.items && sub.items.data && sub.items.data[0];
  return it ? it.current_period_end : 0;
}
function dateOf(sec) { const d = new Date((sec + 9 * 3600) * 1000); return d.toISOString().slice(0, 10); } /* 日本の日付 */

async function onWebhook(req, env) {
  const body = await req.text();
  const ok = await verifyStripe(body, req.headers.get('stripe-signature'), env.STRIPE_WEBHOOK_SECRET);
  if (!ok) return json(env, { error: 'bad signature' }, 400);
  const ev = JSON.parse(body), o = ev.data && ev.data.object;
  if (!o) return json(env, { ok: true });
  if (ev.type === 'checkout.session.completed') {
    if (o.customer) await env.SUBS.put('cs:' + o.id, JSON.stringify({ customer: o.customer }), { expirationTtl: 60 * 60 * 24 * 30 });
  } else if (ev.type === 'customer.subscription.created' || ev.type === 'customer.subscription.updated' || ev.type === 'customer.subscription.deleted') {
    const status = ev.type === 'customer.subscription.deleted' ? 'canceled' : o.status;
    await env.SUBS.put('sub:' + o.customer, JSON.stringify({ status, until: periodEnd(o), cancelAtPeriodEnd: !!(o.cancel_at_period_end || o.cancel_at), updated: ev.created }));
  }
  return json(env, { ok: true });
}

async function onClaim(url, env) {
  const sid = url.searchParams.get('session') || '';
  if (!/^cs_[A-Za-z0-9_]{10,200}$/.test(sid)) return json(env, { error: 'bad session' }, 400);
  const done = await env.SUBS.get('claim:' + sid);
  if (done) return json(env, { token: done });
  let customer = null;
  const hit = await env.SUBS.get('cs:' + sid);
  if (hit) customer = JSON.parse(hit).customer;
  else if (env.STRIPE_SECRET_KEY) { const s = await stripeGet(env, 'checkout/sessions/' + sid); if (s && s.customer && (s.payment_status === 'paid' || s.status === 'complete')) customer = s.customer; }
  if (!customer) return json(env, { error: 'not found' }, 404);
  const token = newToken();
  await env.SUBS.put('tok:' + token, customer);
  await env.SUBS.put('claim:' + sid, token, { expirationTtl: 60 * 60 * 24 * 30 });
  return json(env, { token });
}

async function status(env, token) {
  if (!/^[A-Z2-9]{20}$/.test(token || '')) return null;
  const customer = await env.SUBS.get('tok:' + token); if (!customer) return null;
  const raw = await env.SUBS.get('sub:' + customer);
  let sub = raw ? JSON.parse(raw) : { status: 'none', until: 0 };
  if (customer.indexOf('gp:') === 0) sub = await gpRefresh(env, customer, sub); /* Google Playで買った人は、ときどきグーグルに聞き直す */
  const until = sub.until ? sub.until + GRACE_DAYS * 86400 : 0;
  const alive = ['active', 'trialing', 'past_due'].indexOf(sub.status) >= 0;
  const now = Math.floor(Date.now() / 1000);
  /* 解約ずみでも、払った期間の最後まで使える */
  const active = (alive || sub.status === 'canceled') && until > now;
  return { active, until: until ? dateOf(until) : null, status: sub.status, cancelAtPeriodEnd: !!sub.cancelAtPeriodEnd, customer, store: customer.indexOf('gp:') === 0 ? 'play' : 'web', product: sub.product || null };
}
async function onStatus(url, env) {
  const s = await status(env, (url.searchParams.get('token') || '').toUpperCase().replace(/[\s-]/g, ''));
  if (!s) return json(env, { error: 'unknown' }, 404);
  return json(env, { active: s.active, until: s.until, status: s.status, cancelAtPeriodEnd: s.cancelAtPeriodEnd, store: s.store });
}
async function onPortal(url, env) {
  const s = await status(env, (url.searchParams.get('token') || '').toUpperCase().replace(/[\s-]/g, ''));
  if (!s) return json(env, { error: 'unknown' }, 404);
  /* Google Playで買った人は、Google Playの「定期購入」の画面で解約する */
  if (s.store === 'play') return json(env, { url: gpManageUrl(env, s.product) });
  /* ストア版のアプリからは、ウェブ(Stripe)で買ったプランの解約画面を開かない(ほかの支払いへの案内になるため) */
  if (url.searchParams.get('app') === 'play') return json(env, { error: 'web' }, 409);
  const r = await stripePost(env, 'billing_portal/sessions', { customer: s.customer, return_url: env.APP_URL || 'https://ponta04151207-eng.github.io/hoikatsu-app/simple/hoikatsu.html' });
  if (!r.url) return json(env, { error: 'portal' }, 502);
  return json(env, { url: r.url });
}


/* ===== 夫婦の同期(部屋) =====
   部屋のコード(12文字)が、あいことば。コードを知っている人だけが、読み書きできる。
   サーバーは、項目ごとに「新しい更新時刻のほうが勝つ」でまぜて、まぜた結果を返す。 */
const ROOM_TTL = 60 * 60 * 24 * 180; /* 最後に使ってから180日で消える */
const ROOM_MAX = 900000; /* 1部屋 約0.9MBまで */
export function mergeItems(a, b) {
  const out = Object.assign({}, a);
  Object.keys(b || {}).forEach(k => {
    const x = b[k];
    if (!x || typeof x.t !== 'number' || k.length > 120) return;
    const y = out[k];
    if (!y || x.t > y.t) out[k] = x.x ? { t: x.t, x: 1 } : { t: x.t, d: x.d };
  });
  return out;
}
function newRoomCode() {
  const a = new Uint8Array(12); crypto.getRandomValues(a);
  const alpha = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let t = '';
  for (let i = 0; i < 12; i++) t += alpha[a[i] % 32];
  return t;
}
const ROOM_RE = /^[A-HJ-NP-Z2-9]{12}$/;
async function onRoom(req, url, env) {
  if (url.pathname === '/room/new' && req.method === 'POST') {
    /* 部屋を作れるのは、有料プランの人だけ。相手は、そのコードで参加すれば無料で使える(1人分の料金で夫婦2人) */
    let body = {}; try { body = await req.json(); } catch (e) {}
    const tok = String(body.tok || '').toUpperCase().replace(/[\s-]/g, '');
    const s = await status(env, tok);
    if (!s || !s.active) return json(env, { error: 'paid' }, 402);
    const code = newRoomCode();
    await env.SUBS.put('room:' + code, JSON.stringify({}), { expirationTtl: ROOM_TTL, metadata: { own: tok } });
    return json(env, { code });
  }
  if (url.pathname === '/room/sync' && req.method === 'POST') {
    const text = await req.text();
    if (text.length > ROOM_MAX) return json(env, { error: 'big' }, 413);
    let body; try { body = JSON.parse(text); } catch (e) { return json(env, { error: 'bad' }, 400); }
    const code = String(body.code || '').toUpperCase();
    if (!ROOM_RE.test(code)) return json(env, { error: 'code' }, 400);
    const got = await env.SUBS.getWithMetadata('room:' + code);
    const cur = got.value;
    if (cur === null) return json(env, { error: 'none' }, 404);
    const meta = got.metadata || {};
    const merged = mergeItems(JSON.parse(cur), body.items || {});
    const out = JSON.stringify(merged);
    if (out.length > ROOM_MAX) return json(env, { error: 'big' }, 413);
    await env.SUBS.put('room:' + code, out, meta.own ? { expirationTtl: ROOM_TTL, metadata: meta } : { expirationTtl: ROOM_TTL });
    /* 部屋を作った人の有料プランが続いているか(相手のスマホは、これで有料の機能が開く) */
    const os = meta.own ? await status(env, meta.own) : null;
    return json(env, { items: merged, now: Date.now(), paid: !!(os && os.active), until: os && os.active ? os.until : null });
  }
  if (url.pathname === '/room/delete' && req.method === 'POST') {
    let body; try { body = await req.json(); } catch (e) { return json(env, { error: 'bad' }, 400); }
    const code = String(body.code || '').toUpperCase();
    if (!ROOM_RE.test(code)) return json(env, { error: 'code' }, 400);
    await env.SUBS.delete('room:' + code);
    return json(env, { ok: true });
  }
  return null;
}


/* ===== メールの通知 =====
   有料プランの人がメールアドレスを登録すると、毎日お昼に、必要なときだけメールを送る。
   - 締切の7日前・前日・当日、見学の前日、空き数を取り込んだ日(毎月1日・15日)
   送信はBrevo(無料で1日300通まで)。設定: シークレット MAIL_API_KEY、変数 MAIL_FROM(送り主のアドレス)、
   Cronトリガー「0 3 * * *」(日本時間12時)・「0 11 * * *」(夜8時)・「0 22 * * *」(朝7時)。 */
const APP_LINK = 'https://ponta04151207-eng.github.io/hoikatsu-app/simple/hoikatsu.html';
const MAIL_RE = /^[^\s@<>"',;]{1,64}@[A-Za-z0-9.-]{1,190}\.[A-Za-z]{2,24}$/;
async function mailSend(env, to, subject, text) {
  if (!env.MAIL_API_KEY || !env.MAIL_FROM) { mailSend.last = 'no-config'; return false; }
  const r = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': env.MAIL_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ sender: { name: '保活アプリ', email: env.MAIL_FROM }, replyTo: { email: env.MAIL_REPLY || 'info@harikea.com' }, to: [{ email: to }], subject, textContent: text })
  });
  if (!r.ok) { let t = ''; try { t = (await r.text()).slice(0, 160); } catch (e) {} mailSend.last = r.status + ' ' + t; }
  return r.ok;
}
async function mailList(env) { const r = await env.SUBS.get('mail:list'); return r ? JSON.parse(r) : []; }
async function mailListSet(env, a) { await env.SUBS.put('mail:list', JSON.stringify(a)); }
function tokOf(body) { return String((body && body.token) || '').toUpperCase().replace(/[\s-]/g, ''); }
async function mailStop(env, token) {
  await env.SUBS.delete('mu:' + token);
  await mailListSet(env, (await mailList(env)).filter(t => t !== token));
}
async function offLink(env, token) {
  const sig = (await hmacHex(env.MAIL_API_KEY || 'x', 'off:' + token)).slice(0, 24);
  return 'https://' + (env.API_HOST || 'hoikatsu-api.ponta04151207.workers.dev') + '/mail/off?t=' + token + '&s=' + sig;
}
function page(msg) {
  return new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>保活アプリ</title><body style="font-family:sans-serif;padding:32px 20px;line-height:1.8;font-size:17px"><p>' + msg + '</p><p><a href="' + APP_LINK + '">保活アプリを開く</a></p></body>', { headers: { 'content-type': 'text/html; charset=utf-8' } });
}
function footer(off) {
  return '\n\nアプリを開く: ' + APP_LINK + '\n\n---\nこのメールは、保活アプリで通知を登録した方にお送りしています。\n通知を止める: ' + off + '\n運営: ハリケア';
}
async function onMail(req, url, env) {
  if (url.pathname === '/mail/off' && req.method === 'GET') {
    const t = String(url.searchParams.get('t') || ''), sg = String(url.searchParams.get('s') || '');
    const want = (await hmacHex(env.MAIL_API_KEY || 'x', 'off:' + t)).slice(0, 24);
    if (!/^[A-Z2-9]{20}$/.test(t) || !safeEq(sg, want)) return page('リンクが正しくありません。アプリの「設定」から止めてください。');
    await mailStop(env, t);
    return page('メールの通知を止めました。また使うときは、アプリの「設定」から登録してください。');
  }
  if (req.method !== 'POST') return null;
  let body; try { body = await req.json(); } catch (e) { return json(env, { error: 'bad' }, 400); }
  const token = tokOf(body);
  const st = await status(env, token);
  if (!st) return json(env, { error: 'unknown' }, 404);
  if (url.pathname === '/mail/start') {
    if (!st.active) return json(env, { error: 'inactive' }, 403);
    const email = String(body.email || '').trim();
    if (!MAIL_RE.test(email)) return json(env, { error: 'address' }, 400);
    const sl = body.slot === 2 ? '2' : ''; /* 2 = 夫婦のもう1人のアドレス(有料の人のスマホから足す) */
    if (sl && !(await env.SUBS.get('mu:' + token))) return json(env, { error: 'first' }, 400);
    if (await env.SUBS.get('mw' + sl + ':' + token)) return json(env, { error: 'wait' }, 429);
    const a = new Uint32Array(1); crypto.getRandomValues(a);
    const code = String(100000 + (a[0] % 900000));
    await env.SUBS.put('mv' + sl + ':' + token, JSON.stringify({ email, code, n: 0 }), { expirationTtl: 1800 });
    await env.SUBS.put('mw' + sl + ':' + token, '1', { expirationTtl: 60 });
    const ok = await mailSend(env, email, '【保活アプリ】確認の番号: ' + code,
      '保活アプリのメール通知の登録で、確認の番号をお送りします。\n\n確認の番号: ' + code + '\n\nアプリの画面に、この番号を入れてください(30分有効)。\n心当たりがないときは、このメールを捨ててください。登録はされません。\n\n---\n保活アプリ(運営: ハリケア)');
    if (!ok) return json(env, { error: 'send', detail: String(mailSend.last || '') }, 502);
    return json(env, { ok: true });
  }
  if (url.pathname === '/mail/verify') {
    const sl = body.slot === 2 ? '2' : '';
    const raw = await env.SUBS.get('mv' + sl + ':' + token);
    if (!raw) return json(env, { error: 'expired' }, 400);
    const v = JSON.parse(raw);
    if (v.n >= 5) { await env.SUBS.delete('mv' + sl + ':' + token); return json(env, { error: 'expired' }, 400); }
    if (String(body.code || '').normalize('NFKC').replace(/\D/g, '') !== v.code) {
      v.n++; await env.SUBS.put('mv' + sl + ':' + token, JSON.stringify(v), { expirationTtl: 1800 });
      return json(env, { error: 'code' }, 400);
    }
    await env.SUBS.delete('mv' + sl + ':' + token);
    if (sl) {
      const cur = await env.SUBS.get('mu:' + token); if (!cur) return json(env, { error: 'first' }, 400);
      const u2 = JSON.parse(cur); u2.email2 = v.email; await env.SUBS.put('mu:' + token, JSON.stringify(u2));
      await mailSend(env, v.email, '【保活アプリ】メール通知を登録しました',
        '家族カレンダーのお知らせを、このアドレスにもお送りします。\n前の日の夜8時と当日の朝7時に、予定がある日だけ届きます。' + footer(await offLink(env, token)));
      return json(env, { ok: true, email2: v.email });
    }
    const prev = await env.SUBS.get('mu:' + token);
    const pv = prev ? JSON.parse(prev) : {};
    await env.SUBS.put('mu:' + token, JSON.stringify(Object.assign(pv, { email: v.email, items: pv.items || [] })));
    const list = await mailList(env); if (list.indexOf(token) < 0) { list.push(token); await mailListSet(env, list); }
    await mailSend(env, v.email, '【保活アプリ】メール通知を登録しました',
      'メール通知の登録が終わりました。\n区の締切や見学の日などを、お知らせがある日だけお送りします。\n家族カレンダーの「家族・共有」で、前の日の夜8時・当日の朝7時のお知らせと、夫婦2人目のアドレスも選べます。\n迷惑メールに入らないよう、このアドレスを連絡先に入れておくと安心です。' + footer(await offLink(env, token)));
    return json(env, { ok: true, email: v.email });
  }
  if (url.pathname === '/mail/status') {
    const raw = await env.SUBS.get('mu:' + token);
    if (!raw) return json(env, { on: false });
    const u0 = JSON.parse(raw);
    return json(env, { on: true, email: u0.email, email2: u0.email2 || '', eve: !!u0.eve, morn: !!u0.morn, fam: !!u0.fam });
  }
  /* 家族カレンダーのお知らせ: 前の日の夜8時(eve)・当日の朝7時(morn)・家族の予定も(fam) */
  if (url.pathname === '/mail/opt') {
    const raw = await env.SUBS.get('mu:' + token); if (!raw) return json(env, { on: false });
    const u = JSON.parse(raw);
    u.eve = !!body.eve; u.morn = !!body.morn; u.fam = !!body.fam;
    await env.SUBS.put('mu:' + token, JSON.stringify(u));
    return json(env, { on: true, eve: u.eve, morn: u.morn, fam: u.fam });
  }
  if (url.pathname === '/mail/stop2') {
    const raw = await env.SUBS.get('mu:' + token); if (!raw) return json(env, { on: false });
    const u = JSON.parse(raw); delete u.email2; await env.SUBS.put('mu:' + token, JSON.stringify(u));
    return json(env, { on: true });
  }
  if (url.pathname === '/mail/stop') { await mailStop(env, token); return json(env, { ok: true }); }
  if (url.pathname === '/mail/sync') {
    const raw = await env.SUBS.get('mu:' + token); if (!raw) return json(env, { on: false });
    const u = JSON.parse(raw);
    const KS = { visit: 1, deadline: 1, ward: 1, fam: 1, own: 1 };
    u.items = (Array.isArray(body.items) ? body.items : []).filter(x => x && /^\d{4}-\d{2}-\d{2}$/.test(x.d) && typeof x.t === 'string').slice(0, 150)
      .map(x => { const o = { d: x.d, t: x.t.slice(0, 60), k: KS[x.k] ? x.k : 'deadline' };
        if (typeof x.tm === 'string' && /^\d{2}:\d{2}$/.test(x.tm)) o.tm = x.tm;
        if (typeof x.it === 'string' && x.it) o.it = x.it.slice(0, 60);
        return o; });
    await env.SUBS.put('mu:' + token, JSON.stringify(u));
    return json(env, { on: true });
  }
  return null;
}
function jstDay(offset) { return new Date(Date.now() + 9 * 3600000 + (offset || 0) * 86400000).toISOString().slice(0, 10); }
export function notice(items, today, in1, in7, vacDay, v2) {
  const out = [];
  items.forEach(x => {
    if (v2 && x.d !== in7) return;
    if (x.k === 'visit' && x.d === in1) out.push('👀 明日は「' + x.t + '」の見学です。');
    if (x.k === 'deadline' || x.k === 'own') {
      if (x.d === today) out.push('⏰ 今日が締切です: ' + x.t);
      else if (x.d === in1) out.push('📣 明日が締切です: ' + x.t);
      else if (x.d === in7) out.push('📅 締切まで、あと7日です: ' + x.t);
    }
  });
  if (vacDay) out.push('🔔 区の空き数を取り込みました。候補園の空きが変わっていないか、アプリで確認できます。');
  if (!out.length) return null;
  const subj = out.some(t => /今日が締切|明日が締切/.test(t)) ? '【保活アプリ】締切が近づいています' : out.some(t => /見学/.test(t)) ? '【保活アプリ】明日は見学です' : out.some(t => /7日/.test(t)) ? '【保活アプリ】締切まで、あと7日です' : '【保活アプリ】空き数を更新しました';
  return { subject: subj, text: out.join('\n') };
}
/* 家族カレンダーのお知らせ(その日の予定をまとめて1通)。when: 'eve' = 前の日の夜、'morn' = 当日の朝 */
const WDJ = '日月火水木金土';
function mdj(s) { const d = new Date(s + 'T00:00:00Z'); return (d.getUTCMonth() + 1) + '月' + d.getUTCDate() + '日(' + WDJ[d.getUTCDay()] + ')'; }
export function notice2(items, day, when, fam) {
  const L = items.filter(x => x.d === day && (fam || x.k !== 'fam')).sort((a, b) => (a.tm || '') < (b.tm || '') ? -1 : 1);
  if (!L.length) return null;
  const line = x => x.k === 'deadline' ? '⏰ 締切: ' + x.t : x.k === 'ward' ? '🏛 区の予定: ' + x.t : x.k === 'visit' ? '👀 見学: ' + x.t : x.k === 'own' ? '📝 ' + x.t : '・' + (x.tm ? x.tm.replace(/^0/, '') + ' ' : '') + x.t + (x.it ? '(持ち物: ' + x.it + ')' : '');
  const head = (when === 'eve' ? '明日、' : '今日、') + mdj(day) + 'の予定です。';
  const dl = L.some(x => x.k === 'deadline');
  const subj = '【保活アプリ】' + (when === 'eve' ? (dl ? '明日が締切です' : '明日の予定(' + L.length + '件)') : (dl ? '今日が締切です' : '今日の予定(' + L.length + '件)'));
  return { subject: subj, text: head + '\n\n' + L.map(line).join('\n') };
}
async function famCron(env, when) {
  const day = when === 'eve' ? jstDay(1) : jstDay(0);
  for (const token of await mailList(env)) {
    const raw = await env.SUBS.get('mu:' + token); if (!raw) continue;
    const u = JSON.parse(raw); if (!(when === 'eve' ? u.eve : u.morn)) continue;
    const st = await status(env, token); if (!st || !st.active) continue;
    const n = notice2(u.items || [], day, when, u.fam); if (!n) continue;
    const off = await offLink(env, token);
    for (const to of [u.email, u.email2].filter(Boolean)) await mailSend(env, to, n.subject, n.text + footer(off));
  }
}
async function onCron(env) {
  if (!env.MAIL_API_KEY) return;
  /* Brevoの鍵は90日使われないと止まるので、毎日1回だけ軽く使う */
  try { await fetch('https://api.brevo.com/v3/smtp/statistics/aggregatedReport?days=1', { headers: { 'api-key': env.MAIL_API_KEY, accept: 'application/json' } }); } catch (e) {}
  const today = jstDay(0), in1 = jstDay(1), in7 = jstDay(7), dd = today.slice(8);
  const vacDay = dd === '01' || dd === '15';
  for (const token of await mailList(env)) {
    const raw = await env.SUBS.get('mu:' + token); if (!raw) continue;
    const u = JSON.parse(raw);
    const st = await status(env, token); if (!st || !st.active) continue; /* 有料期間が終わった人には送らない */
    /* 夜・朝のお知らせを使う人には、お昼は「締切まであと7日」と空き数の日だけ送る(同じ知らせが重ならないように) */
    const v2 = u.eve || u.morn;
    const n = notice(u.items || [], today, v2 ? '' : in1, in7, vacDay, v2);
    if (n) for (const to of [u.email, v2 ? u.email2 : ''].filter(Boolean)) await mailSend(env, to, n.subject, n.text + footer(await offLink(env, token)));
  }
}

/* ===== Google Play の購入を確かめる(ストア版のアプリ用・試し) =====
   しくみ: アプリ(グーグルの支払い画面)で買う → アプリが「購入トークン」をここに送る
   → ここが Google Play Developer API に「本当に買われたか・いつまで有効か」を聞く
   → Stripeと同じ「購入コード」を発行して返す(夫婦の部屋・メールも、今までどおり使える)。
   設定(Workerの「変数とシークレット」):
     GP_PACKAGE   = アプリのパッケージ名(例 com.harikea.hoikatsu)(テキスト)
     GP_SA_KEY    = Google Cloud のサービスアカウントの鍵(JSONを丸ごと)(シークレット)
     GP_RTDN_KEY  = (なくてもよい)グーグルからの知らせ(RTDN)を受けるときの合言葉(シークレット)
   商品ID: 毎月 hoikatsu_monthly / 6ヶ月 hoikatsu_6months(Play Consoleで、この名前の定期購入を作る) */
const GP_PRODUCTS = ['hoikatsu_monthly', 'hoikatsu_6months'];
const GP_API = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/';
let gpTokenCache = null; /* { token, exp } 同じ入れ物の中だけで使い回す */

function b64url(bytes) {
  let s = ''; const a = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
async function sha256hex(t) { return hex(await crypto.subtle.digest('SHA-256', enc.encode(t))); }
/* サービスアカウントの鍵で、グーグルの通行証(アクセストークン)をもらう */
async function gpAccessToken(env) {
  const now = Math.floor(Date.now() / 1000);
  if (gpTokenCache && gpTokenCache.exp - 60 > now) return gpTokenCache.token;
  const sa = JSON.parse(env.GP_SA_KEY);
  const head = b64url(enc.encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' })));
  const body = b64url(enc.encode(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 })));
  const pem = String(sa.private_key).replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, enc.encode(head + '.' + body));
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: head + '.' + body + '.' + b64url(sig) }).toString() });
  const j = await r.json();
  if (!j.access_token) throw new Error('gp auth');
  gpTokenCache = { token: j.access_token, exp: now + (j.expires_in || 3600) };
  return j.access_token;
}
async function gpGetSub(env, purchaseToken) {
  const r = await fetch(GP_API + encodeURIComponent(env.GP_PACKAGE) + '/purchases/subscriptionsv2/tokens/' + encodeURIComponent(purchaseToken), { headers: { authorization: 'Bearer ' + await gpAccessToken(env) } });
  if (!r.ok) return null;
  return r.json();
}
async function gpAck(env, productId, purchaseToken) {
  /* 3日以内に「受け取りました」を送らないと、グーグルが自動で返金する */
  await fetch(GP_API + encodeURIComponent(env.GP_PACKAGE) + '/purchases/subscriptions/' + encodeURIComponent(productId) + '/tokens/' + encodeURIComponent(purchaseToken) + ':acknowledge', { method: 'POST', headers: { authorization: 'Bearer ' + await gpAccessToken(env), 'content-type': 'application/json' }, body: '{}' });
}
/* グーグルの答えを、Stripeと同じ形 { status, until, cancelAtPeriodEnd } にそろえる */
export function gpToSub(g, nowSec) {
  const li = (g.lineItems || []).filter(x => GP_PRODUCTS.indexOf(x.productId) >= 0)
    .sort((a, b) => Date.parse(b.expiryTime || 0) - Date.parse(a.expiryTime || 0))[0];
  const until = li && li.expiryTime ? Math.floor(Date.parse(li.expiryTime) / 1000) : 0;
  const st = g.subscriptionState || '';
  let status = 'none', cancelAtPeriodEnd = false;
  if (st === 'SUBSCRIPTION_STATE_ACTIVE') status = 'active';
  else if (st === 'SUBSCRIPTION_STATE_IN_GRACE_PERIOD') status = 'past_due';
  else if (st === 'SUBSCRIPTION_STATE_CANCELED') { status = 'active'; cancelAtPeriodEnd = true; } /* 自動更新を止めただけ。期限までは使える */
  else if (st === 'SUBSCRIPTION_STATE_EXPIRED') status = 'canceled';
  else if (st === 'SUBSCRIPTION_STATE_ON_HOLD') status = 'unpaid';
  else if (st === 'SUBSCRIPTION_STATE_PAUSED') status = 'paused';
  else if (st.indexOf('PENDING') >= 0) status = 'incomplete';
  if (li && li.autoRenewingPlan && li.autoRenewingPlan.autoRenewEnabled === false && status === 'active') cancelAtPeriodEnd = true;
  return { status, until, cancelAtPeriodEnd, product: li ? li.productId : null, checked: nowSec || Math.floor(Date.now() / 1000), test: !!g.testPurchase, acked: g.acknowledgementState === 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED' };
}
async function gpSave(env, customer, purchaseToken, force) {
  const g = await gpGetSub(env, purchaseToken); if (!g) return null;
  const sub = gpToSub(g);
  if (!sub.acked && sub.product && ['active', 'past_due'].indexOf(sub.status) >= 0) { await gpAck(env, sub.product, purchaseToken); sub.acked = true; }
  await env.SUBS.put('sub:' + customer, JSON.stringify(Object.assign(sub, { gp: 1 })));
  return sub;
}
/* 期限が近いときや、しばらく聞いていないときだけ、グーグルに聞き直す */
async function gpRefresh(env, customer, sub) {
  if (!env.GP_SA_KEY || !env.GP_PACKAGE) return sub;
  const now = Math.floor(Date.now() / 1000);
  if (sub.until && sub.until < now - 60 * 86400) return sub; /* だいぶ前に終わったものは聞かない */
  const wait = sub.until && sub.until - now < 2 * 86400 ? 1800 : 6 * 3600;
  if (sub.checked && now - sub.checked < wait) return sub;
  try {
    const pt = await env.SUBS.get('gppt:' + customer); if (!pt) return sub;
    return (await gpSave(env, customer, pt)) || sub;
  } catch (e) { return sub; }
}
function gpManageUrl(env, product) {
  return 'https://play.google.com/store/account/subscriptions' + (product && env.GP_PACKAGE ? '?sku=' + encodeURIComponent(product) + '&package=' + encodeURIComponent(env.GP_PACKAGE) : '');
}
/* POST /play/claim { purchaseToken } → { token(購入コード), until, active } 同じ購入なら同じコード */
async function onPlayClaim(req, env) {
  if (!env.GP_SA_KEY || !env.GP_PACKAGE) return json(env, { error: 'not ready' }, 503);
  let b = {}; try { b = await req.json(); } catch (e) {}
  const pt = String(b.purchaseToken || '');
  if (!/^[A-Za-z0-9._\-:]{20,1000}$/.test(pt)) return json(env, { error: 'bad token' }, 400);
  const customer = 'gp:' + (await sha256hex(pt)).slice(0, 40);
  const sub = await gpSave(env, customer, pt);
  if (!sub || !sub.product) return json(env, { error: 'not found' }, 404);
  await env.SUBS.put('gppt:' + customer, pt);
  let token = await env.SUBS.get('gpclaim:' + customer);
  if (!token) { token = newToken(); await env.SUBS.put('tok:' + token, customer); await env.SUBS.put('gpclaim:' + customer, token); }
  const s = await status(env, token);
  return json(env, { token, until: s ? s.until : null, active: !!(s && s.active), cancelAtPeriodEnd: !!(s && s.cancelAtPeriodEnd), store: 'play' });
}
/* グーグルからの知らせ(Real-time developer notifications、Pub/Subのpush)。解約・更新をすぐ反映する。なくても、上の聞き直しで反映される */
async function onPlayRtdn(req, url, env) {
  if (!env.GP_RTDN_KEY || !safeEq(url.searchParams.get('key') || '', env.GP_RTDN_KEY)) return json(env, { error: 'forbidden' }, 403);
  try {
    const b = await req.json();
    const d = JSON.parse(atob(b.message.data));
    const n = d.subscriptionNotification;
    if (n && n.purchaseToken && d.packageName === env.GP_PACKAGE) {
      const customer = 'gp:' + (await sha256hex(n.purchaseToken)).slice(0, 40);
      if (await env.SUBS.get('gppt:' + customer)) await gpSave(env, customer, n.purchaseToken);
    }
  } catch (e) {}
  return json(env, { ok: true }); /* 200を返さないと、グーグルが何度も送り直す */
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(env) });
    try {
      if (url.pathname === '/webhook' && req.method === 'POST') return await onWebhook(req, env);
      if (url.pathname === '/claim') return await onClaim(url, env);
      if (url.pathname === '/status') return await onStatus(url, env);
      if (url.pathname === '/portal') return await onPortal(url, env);
      if (url.pathname === '/play/claim' && req.method === 'POST') return await onPlayClaim(req, env);
      if (url.pathname === '/play/rtdn' && req.method === 'POST') return await onPlayRtdn(req, url, env);
      if (url.pathname.indexOf('/room/') === 0) { const r = await onRoom(req, url, env); if (r) return r; }
      if (url.pathname.indexOf('/mail/') === 0) { const r = await onMail(req, url, env); if (r) return r; }
      return json(env, { ok: true, name: 'hoikatsu-api' });
    } catch (e) { return json(env, { error: 'server' }, 500); }
  },
  /* Cronトリガー: 「0 3 * * *」(お昼12時)・「0 11 * * *」(夜8時)・「0 22 * * *」(朝7時) */
  async scheduled(event, env, ctx) {
    /* 決めた3つの時刻だけ動かす(ほかのトリガーがあっても、メールを何度も送らないように) */
    if (event.cron === '0 11 * * *') ctx.waitUntil(famCron(env, 'eve'));
    else if (event.cron === '0 22 * * *') ctx.waitUntil(famCron(env, 'morn'));
    else if (event.cron === '0 3 * * *') ctx.waitUntil(onCron(env));
  }
};
