/* 保活アプリ ストア版(Google Play)だけの動き ※ 試し版
   - Google Playのアプリ(TWA)から開いたときだけ、ストア版になります。ふつうのブラウザ(ウェブ版)では何もしません。
   - ストア版では、Stripeの購入ボタン・リンクを出さず、グーグルの支払い画面(Digital Goods API + Payment Request)で買います。
   - 買ったあと、購入の確認サーバー(worker/index-play.js の /play/claim)が、いつもの「購入コード」を返します。
   - ブラウザで見た目だけ試すときは、アドレスの最後に ?playtest=1 を付けます(実際には買えません)。
   features.js より前に読み込みます。 */
(function(){
'use strict';
var PKG = 'com.harikea.hoikatsu'; /* Androidアプリのパッケージ名(android/twa-manifest.json と同じにする) */
var SKU = {month: 'hoikatsu_monthly', half: 'hoikatsu_6months'}; /* Play Consoleで作る定期購入の商品ID */
var BILLING = 'https://play.google.com/billing';
var UL_KEY = 'hoikatsu-improved-unlock-v1';
var q = location.search || '', ref = document.referrer || '';
var mock = /[?&]playtest=1(&|$)/.test(q);
var on = mock || /[?&]src=play(&|$)/.test(q) || ref.indexOf('android-app://' + PKG) === 0; /* ほかのアプリ(メールなど)から開いたウェブ版は、ストア版にしない */
try{
  if(on) sessionStorage.setItem('hk-store', mock ? 'mock' : 'play');
  else { var v = sessionStorage.getItem('hk-store'); if(v){ on = true; mock = v === 'mock'; } }
}catch(e){}
var can = !!(window.getDigitalGoodsService && window.PaymentRequest);

function api(){ return (window.HKX && window.HKX.api) || ''; }
function setMsg(el, t){ if(el) el.textContent = t; }
function save(j){ try{ localStorage.setItem(UL_KEY, JSON.stringify({until: j.until, tok: j.token, canc: !!j.cancelAtPeriodEnd})); }catch(e){} }
/* 購入トークンをサーバーに送って、購入コードにする */
function claim(purchaseToken){
  return fetch(api() + '/play/claim', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({purchaseToken: purchaseToken})})
    .then(function(r){ return r.json().then(function(j){ return [r.status, j]; }); });
}
function buy(plan, msg){
  var sku = SKU[plan] || SKU.month;
  if(mock){ setMsg(msg, '(試し表示)ここで、Google Playの支払い画面が開きます。' + (plan === 'half' ? '6ヶ月プラン' : '毎月プラン') + 'の商品ID: ' + sku); return; }
  if(!can){ setMsg(msg, 'この端末では、Google Playでの購入が使えません。Google Playストアのアプリを最新にしてから、もう一度お試しください。'); return; }
  if(!api()){ setMsg(msg, '購入の受付は、準備中です。'); return; }
  setMsg(msg, 'Google Playの支払い画面を開いています…');
  var res;
  window.getDigitalGoodsService(BILLING).then(function(){
    var pr = new PaymentRequest([{supportedMethods: BILLING, data: {sku: sku}}], {total: {label: '合計', amount: {currency: 'JPY', value: '0'}}});
    return pr.show();
  }).then(function(r){
    res = r; setMsg(msg, '購入を確かめています…');
    return claim(r.details.purchaseToken);
  }).then(function(a){
    if(a[0] === 200 && a[1].token){
      save(a[1]); res.complete('success');
      setMsg(msg, '購入ありがとうございます。画面を読み直します。'); setTimeout(function(){ location.reload(); }, 700);
    } else { res.complete('fail'); setMsg(msg, '購入を確かめられませんでした。少し待って「Google Playの購入を復元」をお試しください。(' + (a[1].error || a[0]) + ')'); }
  }).catch(function(e){
    if(res){ try{ res.complete('fail'); }catch(er){} }
    if(e && e.name === 'AbortError') setMsg(msg, '購入を取りやめました。');
    else setMsg(msg, '購入できませんでした。電波のよいところで、もう一度お試しください。');
  });
}
/* 機種変更・入れ直しのとき: Google Playに残っている購入から、購入コードを取り戻す */
function restore(msg){
  if(mock){ setMsg(msg, '(試し表示)ここで、Google Playの購入を探して、購入コードを取り戻します。'); return; }
  if(!can){ setMsg(msg, 'この端末では、Google Playの購入を読み出せません。'); return; }
  setMsg(msg, 'Google Playの購入を探しています…');
  window.getDigitalGoodsService(BILLING).then(function(s){ return s.listPurchases(); }).then(function(list){
    var p = (list || []).filter(function(x){ return x.itemId === SKU.month || x.itemId === SKU.half; })[0];
    if(!p){ setMsg(msg, 'このGoogleアカウントでの購入は、見つかりませんでした。'); return; }
    return claim(p.purchaseToken).then(function(a){
      if(a[0] === 200 && a[1].token){ save(a[1]); setMsg(msg, '購入を取り戻しました。画面を読み直します。'); setTimeout(function(){ location.reload(); }, 700); }
      else setMsg(msg, '購入を確かめられませんでした。(' + (a[1].error || a[0]) + ')');
    });
  }).catch(function(){ setMsg(msg, '読み出せませんでした。電波のよいところで、もう一度お試しください。'); });
}
/* ボタン: data-gpbuy="month|half" / data-gprestore="1" 。近くの [data-gpm] にお知らせを出す */
document.addEventListener('click', function(e){
  var t = e.target && e.target.closest && e.target.closest('[data-gpbuy],[data-gprestore]'); if(!t || !on) return;
  e.preventDefault();
  /* 押したボタンのすぐ後ろにある、見えているお知らせの欄 */
  var msg = null, n = t.nextElementSibling;
  while(n && !msg){ if(n.hasAttribute('data-gpm')) msg = n; n = n.nextElementSibling; }
  if(!msg){ var el = t.parentElement; while(el && !msg){ msg = [].filter.call(el.querySelectorAll('[data-gpm]'), function(x){ return x.offsetParent !== null; })[0] || null; el = el.parentElement; } }
  if(t.hasAttribute('data-gpbuy')) buy(t.getAttribute('data-gpbuy'), msg); else restore(msg);
});

/* ストア版では、ウェブ版向けの「Stripe」の案内を、Google Playの案内に置きかえる(ほかの支払い方法への案内を出さないため) */
function tidy(){
  document.querySelectorAll('a[href*="stripe.com"]').forEach(function(a){ a.style.setProperty('display', 'none', 'important'); });
  document.querySelectorAll('.ux-cancel-n').forEach(function(p){ if(/Stripe/.test(p.textContent)) p.textContent = '解約は、Google Playの「定期購入」の画面で行います。'; });
  document.querySelectorAll('.ux-terms li').forEach(function(li){ if(/Stripe/.test(li.textContent)) li.innerHTML = 'お支払いは、Google Playで行います。'; });
  document.querySelectorAll('.ux-terms li.ux-terms-key').forEach(function(li){ if(/解約・支払い方法の変更/.test(li.textContent) && !li.dataset.gp){ li.dataset.gp = '1'; li.innerHTML = '<b>解約はいつでもできます。</b>Google Playの「お支払いと定期購入」→「定期購入」から手続きできます。次の更新から、請求されなくなります。'; } });
  document.querySelectorAll('.ux-terms [data-portal]').forEach(function(b){ if(b.textContent !== '解約(Google Playの定期購入)') b.textContent = '解約(Google Playの定期購入)'; });
  document.querySelectorAll('.ux-secure, .secbox').forEach(function(s){
    if(s.dataset.gp) return; s.dataset.gp = '1';
    s.innerHTML = '<p class="ux-secure-t" style="margin:0 0 6px; font-weight:900; color:#1f6f61; font-size:14px">🔒 セキュリティ対策について</p><ul class="hint" style="margin:0; padding-left:1.2em; display:grid; gap:4px"><li><b>カード番号は、このアプリでは入力しません。</b>お支払いは、Google Playの画面で行います。</li><li>カード番号は、運営者にも、このアプリにも届きません。</li><li>購入コードは、人に見せないでください。</li></ul>';
  });
  document.querySelectorAll('details.sp-more > summary span').forEach(function(sp){ if(/Stripe/.test(sp.textContent)) sp.innerHTML = '🔒 お支払いは、Google Playの画面で行います<small>カード番号は、このアプリには届きません（くわしく）</small>'; });
}
if(on){
  var tm; new MutationObserver(function(){ clearTimeout(tm); tm = setTimeout(tidy, 80); }).observe(document.documentElement, {childList: true, subtree: true});
  document.addEventListener('DOMContentLoaded', tidy); setTimeout(tidy, 800);
}
window.HKPlay = {on: on, mock: mock, can: can, sku: SKU, buy: buy, restore: restore};
})();
