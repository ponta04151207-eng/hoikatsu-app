/* 保活アプリ 購入の確認サーバー(Cloudflare Workers)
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
  const sub = raw ? JSON.parse(raw) : { status: 'none', until: 0 };
  const until = sub.until ? sub.until + GRACE_DAYS * 86400 : 0;
  const alive = ['active', 'trialing', 'past_due'].indexOf(sub.status) >= 0;
  const now = Math.floor(Date.now() / 1000);
  /* 解約ずみでも、払った期間の最後まで使える */
  const active = (alive || sub.status === 'canceled') && until > now;
  return { active, until: until ? dateOf(until) : null, status: sub.status, cancelAtPeriodEnd: !!sub.cancelAtPeriodEnd, customer };
}
async function onStatus(url, env) {
  const s = await status(env, (url.searchParams.get('token') || '').toUpperCase().replace(/[\s-]/g, ''));
  if (!s) return json(env, { error: 'unknown' }, 404);
  return json(env, { active: s.active, until: s.until, status: s.status, cancelAtPeriodEnd: s.cancelAtPeriodEnd });
}
async function onPortal(url, env) {
  const s = await status(env, (url.searchParams.get('token') || '').toUpperCase().replace(/[\s-]/g, ''));
  if (!s) return json(env, { error: 'unknown' }, 404);
  const r = await stripePost(env, 'billing_portal/sessions', { customer: s.customer, return_url: env.APP_URL || 'https://ponta04151207-eng.github.io/hoikatsu-app/' });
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
    const code = newRoomCode();
    await env.SUBS.put('room:' + code, JSON.stringify({}), { expirationTtl: ROOM_TTL });
    return json(env, { code });
  }
  if (url.pathname === '/room/sync' && req.method === 'POST') {
    const text = await req.text();
    if (text.length > ROOM_MAX) return json(env, { error: 'big' }, 413);
    let body; try { body = JSON.parse(text); } catch (e) { return json(env, { error: 'bad' }, 400); }
    const code = String(body.code || '').toUpperCase();
    if (!ROOM_RE.test(code)) return json(env, { error: 'code' }, 400);
    const cur = await env.SUBS.get('room:' + code);
    if (cur === null) return json(env, { error: 'none' }, 404);
    const merged = mergeItems(JSON.parse(cur), body.items || {});
    const out = JSON.stringify(merged);
    if (out.length > ROOM_MAX) return json(env, { error: 'big' }, 413);
    await env.SUBS.put('room:' + code, out, { expirationTtl: ROOM_TTL });
    return json(env, { items: merged, now: Date.now() });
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
   Cronトリガー「0 3 * * *」(日本時間12時)。 */
const APP_LINK = 'https://ponta04151207-eng.github.io/hoikatsu-app/improved/hoikatsu.html';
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
    if (await env.SUBS.get('mw:' + token)) return json(env, { error: 'wait' }, 429);
    const a = new Uint32Array(1); crypto.getRandomValues(a);
    const code = String(100000 + (a[0] % 900000));
    await env.SUBS.put('mv:' + token, JSON.stringify({ email, code, n: 0 }), { expirationTtl: 1800 });
    await env.SUBS.put('mw:' + token, '1', { expirationTtl: 60 });
    const ok = await mailSend(env, email, '【保活アプリ】確認の番号: ' + code,
      '保活アプリのメール通知の登録で、確認の番号をお送りします。\n\n確認の番号: ' + code + '\n\nアプリの画面に、この番号を入れてください(30分有効)。\n心当たりがないときは、このメールを捨ててください。登録はされません。\n\n---\n保活アプリ(運営: ハリケア)');
    if (!ok) return json(env, { error: 'send', detail: String(mailSend.last || '') }, 502);
    return json(env, { ok: true });
  }
  if (url.pathname === '/mail/verify') {
    const raw = await env.SUBS.get('mv:' + token);
    if (!raw) return json(env, { error: 'expired' }, 400);
    const v = JSON.parse(raw);
    if (v.n >= 5) { await env.SUBS.delete('mv:' + token); return json(env, { error: 'expired' }, 400); }
    if (String(body.code || '').normalize('NFKC').replace(/\D/g, '') !== v.code) {
      v.n++; await env.SUBS.put('mv:' + token, JSON.stringify(v), { expirationTtl: 1800 });
      return json(env, { error: 'code' }, 400);
    }
    await env.SUBS.delete('mv:' + token);
    const prev = await env.SUBS.get('mu:' + token);
    await env.SUBS.put('mu:' + token, JSON.stringify({ email: v.email, items: prev ? JSON.parse(prev).items || [] : [] }));
    const list = await mailList(env); if (list.indexOf(token) < 0) { list.push(token); await mailListSet(env, list); }
    await mailSend(env, v.email, '【保活アプリ】メール通知を登録しました',
      'メール通知の登録が終わりました。\n締切の7日前・前日・当日、見学の前日、区の空き数を更新した日(毎月1日・15日)に、お知らせします。\n迷惑メールに入らないよう、このアドレスを連絡先に入れておくと安心です。' + footer(await offLink(env, token)));
    return json(env, { ok: true, email: v.email });
  }
  if (url.pathname === '/mail/status') {
    const raw = await env.SUBS.get('mu:' + token);
    return json(env, raw ? { on: true, email: JSON.parse(raw).email } : { on: false });
  }
  if (url.pathname === '/mail/stop') { await mailStop(env, token); return json(env, { ok: true }); }
  if (url.pathname === '/mail/byoji') {
    /* 病児保育の段取りを、使う日の前の晩(20時)に送る。20時を過ぎてからの申し込みは、すぐ送る。本文はアプリが作り、本人の登録アドレスにだけ送る */
    if (!st.active) return json(env, { error: 'inactive' }, 403);
    const raw = await env.SUBS.get('mu:' + token); if (!raw) return json(env, { error: 'off' }, 400);
    const d = String(body.d || '');
    if (d !== jstDay(1)) return json(env, { error: 'date' }, 400);
    const text = String(body.text || '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').slice(0, 1500);
    if (!text) return json(env, { error: 'bad' }, 400);
    const ck = 'mb:' + token + ':' + jstDay(0), cnt = +((await env.SUBS.get(ck)) || 0);
    if (cnt >= 3) return json(env, { error: 'many' }, 429);
    await env.SUBS.put(ck, String(cnt + 1), { expirationTtl: 60 * 60 * 30 });
    const u = JSON.parse(raw);
    u.byoji = { d, text, sent: false };
    let sent = false;
    if (jstHour() >= 20) {
      sent = await mailSend(env, u.email, byojiSubj(d), text + footer(await offLink(env, token)));
      if (!sent) return json(env, { error: 'send' }, 502);
      u.byoji.sent = true;
    }
    await env.SUBS.put('mu:' + token, JSON.stringify(u));
    return json(env, { ok: true, sent });
  }
  if (url.pathname === '/mail/sync') {
    const raw = await env.SUBS.get('mu:' + token); if (!raw) return json(env, { on: false });
    const u = JSON.parse(raw);
    u.items = (Array.isArray(body.items) ? body.items : []).filter(x => x && /^\d{4}-\d{2}-\d{2}$/.test(x.d) && typeof x.t === 'string').slice(0, 80)
      .map(x => ({ d: x.d, t: x.t.slice(0, 60), k: x.k === 'visit' ? 'visit' : 'deadline' }));
    await env.SUBS.put('mu:' + token, JSON.stringify(u));
    return json(env, { on: true });
  }
  return null;
}
function jstHour() { return new Date(Date.now() + 9 * 3600000).getUTCHours(); }
function byojiSubj(d) { const t = new Date(d + 'T00:00:00Z'); return '【保活アプリ】明日(' + (t.getUTCMonth() + 1) + '/' + t.getUTCDate() + ')の病児保育の段取り'; }
/* 毎日20時(Cron「0 11 * * *」): 病児保育の段取りを申し込んだ人に送る */
async function onEvening(env) {
  if (!env.MAIL_API_KEY) return;
  const in1 = jstDay(1);
  for (const token of await mailList(env)) {
    const raw = await env.SUBS.get('mu:' + token); if (!raw) continue;
    const u = JSON.parse(raw);
    if (!u.byoji || u.byoji.d !== in1 || u.byoji.sent) continue;
    const st = await status(env, token); if (!st || !st.active) continue;
    if (await mailSend(env, u.email, byojiSubj(in1), u.byoji.text + footer(await offLink(env, token)))) { u.byoji.sent = true; await env.SUBS.put('mu:' + token, JSON.stringify(u)); }
  }
}
function jstDay(offset) { return new Date(Date.now() + 9 * 3600000 + (offset || 0) * 86400000).toISOString().slice(0, 10); }
export function notice(items, today, in1, in7, vacDay) {
  const out = [];
  items.forEach(x => {
    if (x.k === 'visit' && x.d === in1) out.push('👀 明日は「' + x.t + '」の見学です。');
    if (x.k === 'deadline') {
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
    const n = notice(u.items || [], today, in1, in7, vacDay);
    if (n) await mailSend(env, u.email, n.subject, n.text + footer(await offLink(env, token)));
  }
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
      if (url.pathname.indexOf('/room/') === 0) { const r = await onRoom(req, url, env); if (r) return r; }
      if (url.pathname.indexOf('/mail/') === 0) { const r = await onMail(req, url, env); if (r) return r; }
      return json(env, { ok: true, name: 'hoikatsu-api' });
    } catch (e) { return json(env, { error: 'server' }, 500); }
  },
  async scheduled(event, env, ctx) { ctx.waitUntil(event && event.cron === '0 11 * * *' ? onEvening(env) : onCron(env)); }
};
