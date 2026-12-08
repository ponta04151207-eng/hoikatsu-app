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


/* ===== LINEの通知 =====
   有料プランの人が、LINEの公式アカウントとつなぐと、毎日お昼に、必要なときだけ通知を送る。
   - 締切の7日前・前日・当日、見学の前日、空き数を取り込んだ日(毎月1日・15日)
   設定: シークレット LINE_CHANNEL_SECRET と LINE_TOKEN、Cronトリガー「0 3 * * *」(日本時間12時)。 */
const APP_LINK = 'https://ponta04151207-eng.github.io/hoikatsu-app/improved/hoikatsu.html';
async function lineVerify(body, sig, secret) {
  if (!sig || !secret) return false;
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(body)));
  let b = ''; mac.forEach(x => { b += String.fromCharCode(x); });
  return safeEq(btoa(b), sig);
}
async function lineSend(env, path, body) {
  const r = await fetch('https://api.line.me/v2/bot/message/' + path, { method: 'POST', headers: { authorization: 'Bearer ' + env.LINE_TOKEN, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return r.ok;
}
const lineReply = (env, rt, text) => lineSend(env, 'reply', { replyToken: rt, messages: [{ type: 'text', text }] });
async function lineList(env) { const r = await env.SUBS.get('line:list'); return r ? JSON.parse(r) : []; }
async function lineListSet(env, a) { await env.SUBS.put('line:list', JSON.stringify(a)); }
function tokOf(body) { return String((body && body.token) || '').toUpperCase().replace(/[\s-]/g, ''); }
async function lineUnlink(env, token) {
  const raw = await env.SUBS.get('lu:' + token);
  if (raw) { const u = JSON.parse(raw); await env.SUBS.delete('lid:' + u.uid); }
  await env.SUBS.delete('lu:' + token);
  await lineListSet(env, (await lineList(env)).filter(t => t !== token));
}
async function onLine(req, url, env) {
  if (url.pathname === '/line/webhook' && req.method === 'POST') {
    const body = await req.text();
    if (!(await lineVerify(body, req.headers.get('x-line-signature'), env.LINE_CHANNEL_SECRET))) return json(env, { error: 'bad signature' }, 400);
    const evs = (JSON.parse(body).events) || [];
    for (const ev of evs) {
      const uid = ev.source && ev.source.userId; if (!uid) continue;
      if (ev.type === 'follow') {
        await lineReply(env, ev.replyToken, '友だち追加、ありがとうございます。\n保活アプリの「設定」→「LINEで通知を受け取る」で出る、6けたの番号を送ってください。\n(例: 連携 123456)');
      } else if (ev.type === 'unfollow') {
        const t = await env.SUBS.get('lid:' + uid); if (t) await lineUnlink(env, t);
      } else if (ev.type === 'message' && ev.message && ev.message.type === 'text') {
        const tx = ev.message.text.normalize('NFKC');
        const m = tx.match(/(\d{6})/);
        if (/解除|停止|やめ/.test(tx)) {
          const t = await env.SUBS.get('lid:' + uid);
          if (t) await lineUnlink(env, t);
          await lineReply(env, ev.replyToken, '通知を止めました。また使うときは、アプリから、つなぎ直してください。');
        } else if (m) {
          const token = await env.SUBS.get('lk:' + m[1]);
          if (!token) { await lineReply(env, ev.replyToken, '番号が見つかりませんでした。番号は30分で使えなくなります。アプリで、もう一度番号を出してください。'); continue; }
          await env.SUBS.delete('lk:' + m[1]);
          const old = await env.SUBS.get('lid:' + uid); if (old && old !== token) await lineUnlink(env, old);
          const prev = await env.SUBS.get('lu:' + token); const items = prev ? JSON.parse(prev).items || [] : [];
          await env.SUBS.put('lu:' + token, JSON.stringify({ uid, items }));
          await env.SUBS.put('lid:' + uid, token);
          const list = await lineList(env); if (list.indexOf(token) < 0) { list.push(token); await lineListSet(env, list); }
          await lineReply(env, ev.replyToken, '✅ 保活アプリとつながりました。\n締切の7日前・前日・当日、見学の前日、空き数を更新した日に、お知らせします。\n止めるときは「停止」と送ってください。');
        } else {
          await lineReply(env, ev.replyToken, 'このアカウントは、お知らせ専用です。お問い合わせは、アプリの「設定」→「お問い合わせ」からお願いします。');
        }
      }
    }
    return json(env, { ok: true });
  }
  if (req.method !== 'POST') return null;
  let body; try { body = await req.json(); } catch (e) { return json(env, { error: 'bad' }, 400); }
  const token = tokOf(body);
  const st = await status(env, token);
  if (!st) return json(env, { error: 'unknown' }, 404);
  if (url.pathname === '/line/link') {
    if (!st.active) return json(env, { error: 'inactive' }, 403);
    const a = new Uint32Array(1); crypto.getRandomValues(a);
    const code = String(100000 + (a[0] % 900000));
    await env.SUBS.put('lk:' + code, token, { expirationTtl: 1800 });
    return json(env, { code });
  }
  if (url.pathname === '/line/status') return json(env, { linked: !!(await env.SUBS.get('lu:' + token)) });
  if (url.pathname === '/line/unlink') { await lineUnlink(env, token); return json(env, { ok: true }); }
  if (url.pathname === '/line/sync') {
    const raw = await env.SUBS.get('lu:' + token); if (!raw) return json(env, { linked: false });
    const u = JSON.parse(raw);
    u.items = (Array.isArray(body.items) ? body.items : []).filter(x => x && /^\d{4}-\d{2}-\d{2}$/.test(x.d) && typeof x.t === 'string').slice(0, 80)
      .map(x => ({ d: x.d, t: x.t.slice(0, 60), k: x.k === 'visit' ? 'visit' : 'deadline' }));
    await env.SUBS.put('lu:' + token, JSON.stringify(u));
    return json(env, { linked: true });
  }
  return null;
}
function jstDay(offset) { return new Date(Date.now() + 9 * 3600000 + (offset || 0) * 86400000).toISOString().slice(0, 10); }
export function lineMessage(items, today, in1, in7, vacDay) {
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
  if (!out.length) return '';
  return '【保活アプリのお知らせ】\n' + out.join('\n') + '\n\nアプリを開く: ' + APP_LINK;
}
async function onCron(env) {
  if (!env.LINE_TOKEN) return;
  const today = jstDay(0), in1 = jstDay(1), in7 = jstDay(7), dd = today.slice(8);
  const vacDay = dd === '01' || dd === '15';
  for (const token of await lineList(env)) {
    const raw = await env.SUBS.get('lu:' + token); if (!raw) continue;
    const u = JSON.parse(raw);
    const st = await status(env, token); if (!st || !st.active) continue; /* 有料期間が終わった人には送らない */
    const text = lineMessage(u.items || [], today, in1, in7, vacDay);
    if (text) await lineSend(env, 'push', { to: u.uid, messages: [{ type: 'text', text }] });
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
      if (url.pathname.indexOf('/line/') === 0) { const r = await onLine(req, url, env); if (r) return r; }
      return json(env, { ok: true, name: 'hoikatsu-api' });
    } catch (e) { return json(env, { error: 'server' }, 500); }
  },
  async scheduled(event, env, ctx) { ctx.waitUntil(onCron(env)); }
};
