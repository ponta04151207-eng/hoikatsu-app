/* グーグル課金の試し版Worker(worker/index-play.js)の動きを、にせのグーグルで確かめる
   使い方: node tools/test_worker_play.mjs <テスト用のRSA秘密鍵.pem> */
import fs from 'node:fs';
import assert from 'node:assert';
import crypto from 'node:crypto';
const src = new URL('../worker/index-play.js', import.meta.url);
const tmp = '/tmp/index-play-test.mjs'; fs.copyFileSync(src, tmp);
const mod = await import(tmp); const W = mod.default;
const pem = fs.readFileSync(process.argv[2], 'utf8');
const kv = new Map();
const env = { ALLOW_ORIGIN: '*', GP_PACKAGE: 'com.example.hoikatsu', GP_SA_KEY: JSON.stringify({ client_email: 'sa@test.iam.gserviceaccount.com', private_key: pem }), GP_RTDN_KEY: 'rtdnkey',
  SUBS: { get: async k => kv.has(k) ? kv.get(k) : null, put: async (k, v) => { kv.set(k, v); }, delete: async k => kv.delete(k) } };
let state = 'SUBSCRIPTION_STATE_ACTIVE', acked = false, ackCalls = 0, googleCalls = 0, autoRenew = true;
const exp = new Date(Date.now() + 30 * 86400e3).toISOString();
globalThis.fetch = async (u, o) => {
  u = String(u);
  if (u.startsWith('https://oauth2.googleapis.com/token')) { const a = new URLSearchParams(o.body).get('assertion').split('.'); /* 署名が本物の鍵で正しく付いているか */
    assert.ok(crypto.verify('RSA-SHA256', Buffer.from(a[0] + '.' + a[1]), crypto.createPublicKey(pem), Buffer.from(a[2], 'base64url')));
    const cl = JSON.parse(Buffer.from(a[1], 'base64url')); assert.equal(cl.scope, 'https://www.googleapis.com/auth/androidpublisher'); assert.equal(cl.iss, 'sa@test.iam.gserviceaccount.com'); return new Response(JSON.stringify({ access_token: 'AT', expires_in: 3600 })); }
  if (u.includes('/purchases/subscriptionsv2/tokens/')) { googleCalls++; assert.equal(o.headers.authorization, 'Bearer AT'); if (u.includes('BADTOKEN')) return new Response('{}', { status: 404 });
    return new Response(JSON.stringify({ subscriptionState: state, acknowledgementState: acked ? 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED' : 'ACKNOWLEDGEMENT_STATE_PENDING', lineItems: [{ productId: 'hoikatsu_monthly', expiryTime: exp, autoRenewingPlan: { autoRenewEnabled: autoRenew } }] })); }
  if (u.includes(':acknowledge')) { ackCalls++; acked = true; return new Response('{}'); }
  throw new Error('unexpected fetch ' + u);
};
const call = async (path, body) => { const r = await W.fetch(new Request('https://w.example' + path, body ? { method: 'POST', body: JSON.stringify(body) } : {}), env); return [r.status, await r.json()]; };
const PT = 'purchase-token-abcdefghijklmnopqrstuvwxyz.0123';
let [s1, j1] = await call('/play/claim', { purchaseToken: PT });
assert.equal(s1, 200); assert.match(j1.token, /^[A-Z2-9]{20}$/); assert.equal(j1.active, true); assert.equal(ackCalls, 1);
let [s2, j2] = await call('/play/claim', { purchaseToken: PT });
assert.equal(j2.token, j1.token, '同じ購入なら同じコード'); assert.equal(ackCalls, 1, '2回目は受け取り済み');
let [s3, j3] = await call('/status?token=' + j1.token); assert.equal(j3.active, true); assert.equal(j3.store, 'play');
let [s4, j4] = await call('/portal?token=' + j1.token + '&app=play'); assert.match(j4.url, /^https:\/\/play\.google\.com\/store\/account\/subscriptions\?sku=hoikatsu_monthly&package=com\.example\.hoikatsu$/);
let [s5] = await call('/play/claim', { purchaseToken: 'BADTOKEN-xxxxxxxxxxxxxxxxxxxx' }); assert.equal(s5, 404);
let [s6] = await call('/play/claim', { purchaseToken: '<script>' }); assert.equal(s6, 400);
/* 解約(自動更新オフ): 期限までは使える、解約ずみの印が付く */
state = 'SUBSCRIPTION_STATE_CANCELED'; autoRenew = false;
const c = [...kv.entries()].find(([k]) => k.startsWith('sub:gp:'))[0];
const sub = JSON.parse(kv.get(c)); sub.checked = 0; kv.set(c, JSON.stringify(sub)); /* 前に聞いたのは昔、ということにする */
let [s7, j7] = await call('/status?token=' + j1.token); assert.equal(j7.active, true); assert.equal(j7.cancelAtPeriodEnd, true);
/* 聞き直しは6時間に1回まで */
const before = googleCalls; await call('/status?token=' + j1.token); assert.equal(googleCalls, before);
/* RTDN: 合言葉なしは断る、ありなら聞き直す */
state = 'SUBSCRIPTION_STATE_EXPIRED';
let [s8] = await call('/play/rtdn', { message: { data: '' } }); assert.equal(s8, 403);
const data = Buffer.from(JSON.stringify({ packageName: 'com.example.hoikatsu', subscriptionNotification: { notificationType: 13, purchaseToken: PT, subscriptionId: 'hoikatsu_monthly' } })).toString('base64');
let [s9] = await call('/play/rtdn?key=rtdnkey', { message: { data } }); assert.equal(s9, 200);
assert.equal(JSON.parse(kv.get(c)).status, 'canceled');
/* ウェブ(Stripe)で買ったコードの解約画面は、ストア版のアプリからは開かない */
kv.set('tok:WEBWEBWEBWEBWEBWEBWE', 'cus_1'); kv.set('sub:cus_1', JSON.stringify({ status: 'active', until: Math.floor(Date.now() / 1000) + 86400 }));
let [s10, j10] = await call('/portal?token=WEBWEBWEBWEBWEBWEBWE&app=play'); assert.equal(s10, 409); assert.equal(j10.error, 'web');
let [s11, j11] = await call('/status?token=WEBWEBWEBWEBWEBWEBWE'); assert.equal(j11.store, 'web'); assert.equal(j11.active, true);
/* 設定がないときは、グーグルの部分は動かない */
const env0 = Object.assign({}, env, { GP_SA_KEY: '' });
const r0 = await W.fetch(new Request('https://w.example/play/claim', { method: 'POST', body: '{}' }), env0); assert.equal(r0.status, 503);
console.log('ok: すべての確認が通りました');
