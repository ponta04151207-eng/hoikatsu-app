/* 見やすい版: 通園ルート・所要時間の目安(有料。無料は候補に入れた1園だけ。ほかはぼかし)
   自宅と職場の住所から、園ごとに「家→園→職場」の時間と、まっすぐ職場へ行くより何分増えるか(寄り道)を、
   徒歩・自転車・車の目安で出して、寄り道が少ない順に並べる。
   - 自宅・職場の住所は、このスマホの中だけで位置にする(route-towns.js の町丁目の代表点。外には送らない)。
   - 「いまいる場所」を使うときも、位置はスマホの中だけで使う。
   - 園の場所は、園の住所だけを国土地理院の住所検索で調べる(features.js と同じ保存場所を使う)。調べられないときは町丁目の代表点。
   - 距離は直線 × 道のりの係数。信号・坂・電車は入れていない目安。 */
(function(){
  'use strict';
  var R_KEY = 'hoikatsu-improved-route-v1', PT_KEY = 'hoikatsu-simple-route-pt-v1', GEO_KEY = 'hoikatsu-improved-geo-v1';
  function g(k, d){ try{ var s = localStorage.getItem(k); return s === null ? d : JSON.parse(s); }catch(e){ return d; } }
  function p(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
  function esc(t){ return String(t == null ? '' : t).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function prem(){ if(/[?&]rtpaid=1/.test(location.search)) return true; return window.HK_PREMIUM !== false; } /* TEMP-TEST: 試し用だけ。?rtpaid=1 で有料の見え方を見る。本番(main)に入れる前に消す */
  var CR = '<svg viewBox="0 0 32 32" width="15" height="15" aria-hidden="true" style="vertical-align:-2px"><path d="M4 11l6 5 6-9 6 9 6-5-3 15H7z" fill="#ffd36b" stroke="#f0b429" stroke-width="1.5" stroke-linejoin="round"/></svg>';

  /* 乗り物ごとの目安: 分速(m)と、直線から道のりにする係数 */
  var MODES = {
    walk: {l:'徒歩', i:'🚶', v:80, k:1.25},
    bike: {l:'自転車', i:'🚲', v:200, k:1.25},
    car:  {l:'車', i:'🚗', v:300, k:1.3}
  };
  var st = g(PT_KEY, {}) || {}; if(!MODES[st.mode]) st.mode = 'bike';
  function save(){ p(PT_KEY, st); }

  /* ---------- 町丁目のデータ(はじめて使うときに読み込む) ---------- */
  var towns = null, loading = false, waits = [];
  function needTowns(cb){
    if(window.HK_TOWNS){ towns = towns || buildIdx(window.HK_TOWNS); cb(); return; }
    waits.push(cb); if(loading) return; loading = true;
    var s = document.createElement('script'); s.src = 'route-towns.js?v=1';
    s.onload = function(){ towns = buildIdx(window.HK_TOWNS || {}); loading = false; var w = waits; waits = []; w.forEach(function(f){ f(); }); };
    s.onerror = function(){ loading = false; waits = []; setMsg('住所のデータを読み込めませんでした。電波のよいところで、もう一度どうぞ。'); };
    document.head.appendChild(s);
  }
  var KN = {'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9};
  function kan(t){ if(!t) return NaN; if(/^\d+$/.test(t)) return +t; var m = t.match(/^([一二三四五六七八九])?(十)?([一二三四五六七八九])?$/); if(!m) return NaN; if(!m[2]) return KN[m[1]] || NaN; return (m[1] ? KN[m[1]] : 1) * 10 + (m[3] ? KN[m[3]] : 0); }
  function buildIdx(T){
    var I = {};
    Object.keys(T).forEach(function(mu){
      var b = {};
      T[mu].forEach(function(r){
        var m = r[0].match(/^(.*?)([一二三四五六七八九十]+)丁目$/), base = m ? m[1] : r[0], n = m ? kan(m[2]) : 0;
        var e = b[base] || (b[base] = {ch:{}, pts:[]}); e.ch[n] = [r[1], r[2]]; e.pts.push([r[1], r[2]]);
      });
      var names = Object.keys(b).sort(function(x, y){ return y.length - x.length; });
      I[mu] = {b:b, names:names};
    });
    I._mu = Object.keys(T).sort(function(x, y){ return y.length - x.length; });
    return I;
  }
  function nrm(t){
    return String(t || '').trim().replace(/[０-９]/g, function(c){ return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })
      .replace(/[−－‐―ー–—](?=\d)/g, '-').replace(/\s+/g, '').replace(/^東京都/, '').replace(/^東京/, '');
  }
  function avg(a){ var x = 0, y = 0; a.forEach(function(q){ x += q[0]; y += q[1]; }); return [x / a.length, y / a.length]; }
  /* 住所の文字 → 位置(町丁目の代表点)。{p, label, rough} か {err} */
  function locate(text){
    if(!towns) return {err:'wait'};
    var t = nrm(text); if(!t) return {err:'empty'};
    var mu = null, i;
    for(i = 0; i < towns._mu.length; i++){
      var m = towns._mu[i], short = m.replace(/^西多摩郡/, '');
      if(t.indexOf(m) === 0){ mu = m; t = t.slice(m.length); break; }
      if(short !== m && t.indexOf(short) === 0){ mu = m; t = t.slice(short.length); break; }
    }
    if(!mu) mu = '世田谷区';
    var X = towns[mu]; if(!X) return {err:'none'};
    var hit = null;
    for(i = 0; i < X.names.length; i++){ var nm = X.names[i]; if(nm && t.indexOf(nm) === 0){ hit = nm; break; } }
    if(!hit){ return {err: /駅/.test(text) ? 'station' : 'none'}; }
    var e = X.b[hit], rest = t.slice(hit.length), mm = rest.match(/^(\d+|[一二三四五六七八九十]+)(丁目|-|番|$)/), n = mm ? kan(mm[1]) : NaN;
    if(!isNaN(n) && e.ch[n]) return {p:e.ch[n], label:mu + hit + (n ? n + '丁目' : '')};
    if(e.ch[0] && !isNaN(n)) return {p:e.ch[0], label:mu + hit};
    if(e.ch[0] && e.pts.length === 1) return {p:e.ch[0], label:mu + hit};
    return {p:avg(e.pts), label:mu + hit + '(丁目がわからないので町全体の真ん中)', rough:true};
  }

  /* ---------- 園の場所 ---------- */
  var ADDR = {}, geo = g(GEO_KEY, {}) || {}, gBusy = false;
  function addrRows(){ return (window.SHISUU_ADDR && SHISUU_ADDR.rows) || []; }
  function addrOf(area, name){
    if(!ADDR._ok){ addrRows().forEach(function(r){ ADDR[r[0] + '|' + r[1]] = r[2]; }); ADDR._ok = 1; }
    return ADDR[area + '|' + name] || '';
  }
  function gardenPt(area, name){
    var a = addrOf(area, name); if(!a) return null;
    var c = geo[a]; if(c && c.length === 2) return {p:c, exact:true};
    var l = locate('世田谷区' + a.split(/\s+/)[0]); return l.p ? {p:l.p, exact:false} : null;
  }
  function gsi(q){
    return fetch('https://msearch.gsi.go.jp/address-search/AddressSearch?q=' + encodeURIComponent(q)).then(function(r){ if(!r.ok) throw new Error('x'); return r.json(); }).then(function(a){
      var f = a && a[0]; if(!f || !f.geometry || !f.geometry.coordinates) return null; var c = f.geometry.coordinates; return [c[1], c[0]];
    });
  }
  /* 園の住所だけを調べる(1回だけ。結果はこのスマホに残す) */
  function geoGardens(list, done){
    geo = g(GEO_KEY, {}) || {};
    var todo = list.filter(function(a){ return a && geo[a] === undefined; });
    if(!todo.length || gBusy){ done && done(); return; }
    gBusy = true; var i = 0, fin = 0, errs = 0, stop = false, total = todo.length;
    function end(){ gBusy = false; p(GEO_KEY, geo); done && done(); }
    function next(){
      if(stop) return;
      if(i >= total){ if(fin >= total) end(); return; }
      var a = todo[i++];
      gsi('東京都世田谷区' + a.split(/\s+/)[0]).then(function(c){ geo[a] = c || 0; }, function(){ errs++; if(errs >= 4 && !stop){ stop = true; end(); } })
        .then(function(){ fin++; if(!stop){ if(total > 8) setMsg('園の場所を調べています…(' + fin + '/' + total + ')。1回だけで、次からは早くなります。'); next(); } });
    }
    for(var k = 0; k < 5; k++) next();
  }

  /* ---------- 計算 ---------- */
  function hav(a, b){ var R = 6371, r = Math.PI / 180, dl = (b[0] - a[0]) * r, dn = (b[1] - a[1]) * r, x = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dn / 2) * Math.sin(dn / 2); return 2 * R * Math.asin(Math.sqrt(x)); }
  function mins(km, mo){ var m = MODES[mo]; return km * 1000 * m.k / m.v; }
  function rd(x){ return Math.max(1, Math.round(x)); }
  function fmtMin(x){ x = rd(x); return x >= 60 ? Math.floor(x / 60) + '時間' + (x % 60 ? x % 60 + '分' : '') : x + '分'; }
  function pts(){ return {h: st.home && st.home.p, w: st.work && st.work.p}; }
  function calc(area, name, mo){
    var P = pts(); if(!P.h) return null;
    var gp = gardenPt(area, name); if(!gp) return {none:true};
    var a = mins(hav(P.h, gp.p), mo), r = {a:a, exact:gp.exact};
    if(P.w){ r.b = mins(hav(gp.p, P.w), mo); r.c = mins(hav(P.h, P.w), mo); r.x = Math.max(0, r.a + r.b - r.c); }
    return r;
  }
  /* 寄り道(分を丸めたもの)が少ない順。同じなら家から近い順 */
  function sortKey(r){ return r && !r.none ? (r.x !== undefined ? Math.round(r.x) * 1000 + r.a : r.a) : 1e12; }
  function xTxt(x){ return x < 1.5 ? '寄り道 ほぼなし' : '寄り道 +' + fmtMin(x); }

  /* ---------- 見た目 ---------- */
  var css = document.createElement('style');
  css.textContent = ''
    + '#secRoute .rt-in{display:grid;gap:6px;margin:8px 0}'
    + '#secRoute .rt-row{display:flex;gap:6px}#secRoute .rt-row input{flex:1;min-width:0;min-height:44px}'
    + '#secRoute .rt-row button{min-height:44px;padding:0 10px;font-size:13.5px;white-space:nowrap;border-radius:14px}'
    + '#secRoute .rt-got{font-size:12.5px;color:#0f6b5f;margin:-2px 0 2px}#secRoute .rt-got.bad{color:#b4532a}'
    + '.rt-modes{display:flex;gap:6px;margin:10px 0 6px}.rt-modes button{flex:1;min-height:44px;border-radius:14px;font-size:14.5px;padding:0 6px}'
    + '.rt-modes button[aria-pressed="true"]{background:#0f8a7a;color:#fff;border-color:#0f8a7a;font-weight:800}'
    + '.rt-list{display:grid;gap:8px;margin-top:8px}'
    + '.rt-it{border:1px solid #d6e6ee;border-radius:14px;padding:10px 12px;background:#fff}'
    + '.rt-it .rt-n{display:flex;justify-content:space-between;gap:8px;align-items:baseline}.rt-it .rt-n b{font-size:15px}'
    + '.rt-x{font-size:13px;font-weight:800;color:#0f6b5f;white-space:nowrap}.rt-x.mid{color:#8a6100}.rt-x.big{color:#b4532a}'
    + '.rt-legs{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:13.5px;margin-top:4px;color:#24343c}'
    + '.rt-legs span b{font-size:15px}'
    + '.rt-rank{display:inline-block;min-width:22px;height:22px;line-height:22px;text-align:center;border-radius:50%;background:#e6f4f1;color:#0f6b5f;font-size:12px;font-weight:800;margin-right:6px}'
    + '.rt-lock{position:relative;margin-top:8px}.rt-lock .rt-bl{filter:blur(4px);user-select:none;-webkit-user-select:none;pointer-events:none}'
    + '.rt-lock .rt-pin{position:absolute;z-index:1;left:50%;top:50%;transform:translate(-50%,-50%);padding:6px 14px;border-radius:999px;background:rgba(255,255,255,.94);border:1.5px solid #f0d9ae;font-size:13.5px;font-weight:800;color:#6b4a00;white-space:nowrap}'
    + '.rt-lk{display:flex;flex-direction:column;align-items:center;gap:4px;margin-top:10px;text-align:center}.rt-lk b{font-size:14.5px;color:#6b4a00;line-height:1.5}.rt-lk small{font-size:12.5px;color:#4d5e67}.rt-lk button{width:100%;margin-top:4px}'
    + '.rt-sample{border:2px dashed #f0b429;border-radius:14px;padding:10px 12px;margin-top:10px;background:#fffaf0}'
    + '.rt-sample .rt-stag{display:inline-block;background:#f0b429;color:#3d2a00;font-weight:800;font-size:13px;padding:2px 10px;border-radius:999px;margin-bottom:6px}'
    + '.rt-note{font-size:12px;color:#4d5e67;margin:8px 0 0;line-height:1.6}'
    + '.rt-msg{font-size:13px;margin:6px 0 0;color:#24343c}'
    + '.rt-more{width:100%;margin-top:8px;min-height:44px}'
    + '.sp-rtx{margin:6px 0 8px;font-size:13.5px;line-height:1.6}.sp-rtx b{font-size:15px}.sp-rtx small{display:block;font-size:12px;color:#4d5e67}'
    + '.sp-rtx.lock{color:#6b4a00;font-weight:700}';
  document.head.appendChild(css);

  function xCls(x){ return x <= 5 ? '' : x <= 15 ? ' mid' : ' big'; }
  function itemHtml(rank, nm, sub, r, mo){
    var m = MODES[mo], h = '<div class="rt-it"><div class="rt-n"><b>' + (rank ? '<span class="rt-rank">' + rank + '</span>' : '') + esc(nm) + '</b>';
    if(r && r.x !== undefined) h += '<span class="rt-x' + xCls(r.x) + '">' + xTxt(r.x) + '</span>';
    h += '</div>' + (sub ? '<div style="font-size:12px;color:#4d5e67">' + esc(sub) + '</div>' : '');
    if(!r || r.none) return h + '<div class="rt-legs">場所がわからないため、計算できませんでした</div></div>';
    h += '<div class="rt-legs"><span>🏠→園 ' + m.i + ' <b>' + fmtMin(r.a) + '</b></span>';
    if(r.b !== undefined) h += '<span>園→🏢 ' + m.i + ' <b>' + fmtMin(r.b) + '</b></span>';
    return h + '</div></div>';
  }
  /* ぼかしの下に入れる文は、いつも同じ見本(本当の結果は画面に入れない) */
  function lockBox(n, txt){
    var fake = '', F = [['あおぞら', 3, 7, 18], ['みどり', 6, 9, 20], ['こばと', 9, 12, 21]];
    for(var i = 0; i < Math.min(3, Math.max(1, n)); i++) fake += '<div class="rt-it"><div class="rt-n"><b><span class="rt-rank">' + (i + 2) + '</span>' + F[i][0] + '保育園</b><span class="rt-x">寄り道 +' + F[i][1] + '分</span></div><div class="rt-legs"><span>🏠→園 <b>' + F[i][2] + '分</b></span><span>園→🏢 <b>' + F[i][3] + '分</b></span></div></div>';
    return '<div class="rt-lock"><span class="rt-pin">🔒 有料プラン</span><div class="rt-bl" aria-hidden="true">' + fake + '</div></div>'
      + '<div class="rt-lk"><b>' + CR + ' ' + txt + '</b><small>無料では、候補に入れた1園だけ見られます</small><button type="button" class="primary" data-rt="paid">有料プランを見る</button></div>';
  }
  function sampleBox(){
    return '<div class="rt-sample"><span class="rt-stag">これは見本です(架空の園と時間)</span>'
      + '<p style="margin:0 0 6px;font-size:13px">自宅と職場を入れると、あなたの候補の園で、このように出ます(自転車の例)。</p>'
      + '<div class="rt-list">' + itemHtml(1, '(見本)ひまわり保育園', '', {a:5, b:16, x:2}, 'bike') + itemHtml(2, '(見本)さくら保育園', '', {a:7, b:21, x:9}, 'bike') + itemHtml(3, '(見本)あおば保育園', '', {a:4, b:27, x:12}, 'bike') + '</div>'
      + '<p class="rt-note" style="margin-top:6px">「寄り道」は、園に寄らずにまっすぐ職場へ行くより、何分増えるかの目安です。</p></div>';
  }

  var msg = '', showAll = 10;
  function setMsg(t){ msg = t; var e = document.getElementById('rtMsg'); if(e) e.textContent = t; }
  function gotLine(k){
    var o = st[k]; if(!o) return '';
    if(o.gps) return '<div class="rt-got">📍 いまいる場所で計算しています</div>';
    return o.p ? '<div class="rt-got">📍 ' + esc(o.label) + 'として計算しています</div>' : '';
  }
  function visitsList(){
    var v = (window.HK && HK.getVisits) ? HK.getVisits().filter(function(x){ return !x.ex && x.area && x.name; }) : [];
    var seen = {}; return v.filter(function(x){ var k = x.area + '|' + x.name; if(seen[k]) return false; seen[k] = 1; return true; });
  }

  function render(){
    var sec = document.getElementById('secRoute'); if(!sec) return;
    var R = g(R_KEY, {}) || {}, P = pts(), mo = st.mode, free = !prem();
    var h = '<h2>🚃 通園の時間くらべ <span style="font-size:11px;font-weight:700;color:#b4532a">(有料・無料は候補の1園だけ)</span></h2>'
      + '<p class="hint" style="margin:0">自宅と職場から、園ごとに「家→園→職場」の時間の目安を出して、寄り道が少ない順に並べます。</p>'
      + '<div class="rt-in">'
      + '<label class="field" for="rtHome" style="margin:0">🏠 自宅の住所(町名と丁目まででOK)</label>'
      + '<div class="rt-row"><input id="rtHome" placeholder="例: 世田谷区桜新町1-1-1" value="' + esc(R.home || '') + '" autocomplete="street-address"><button type="button" data-rt="gps-home">📍 いまの場所</button></div>' + gotLine('home')
      + '<label class="field" for="rtWork" style="margin:4px 0 0">🏢 職場の住所(電車で通う人は、乗る駅のある町)</label>'
      + '<div class="rt-row"><input id="rtWork" placeholder="例: 渋谷区道玄坂2丁目" value="' + esc(R.work || '') + '"><button type="button" data-rt="gps-work">📍 いまの場所</button></div>' + gotLine('work')
      + '<button type="button" class="primary" data-rt="go" style="min-height:44px">この住所で計算する</button>'
      + '<p class="rt-msg" id="rtMsg" role="status">' + esc(msg) + '</p></div>';
    h += '<div class="rt-modes" role="group" aria-label="乗り物">' + Object.keys(MODES).map(function(k){ return '<button type="button" data-rt-mode="' + k + '" aria-pressed="' + (k === mo) + '">' + MODES[k].i + ' ' + MODES[k].l + '</button>'; }).join('') + '</div>';
    if(!P.h){ sec.innerHTML = h + sampleBox() + note(); return; }
    if(!towns){ sec.innerHTML = h + '<p class="hint">読み込んでいます…</p>'; needTowns(render); return; }
    var vs = visitsList(), list = vs.map(function(v){ return {v:v, r:calc(v.area, v.name, mo)}; });
    list.sort(function(a, b){ return sortKey(a.r) - sortKey(b.r); });
    h += '<h3 style="font-size:15px;margin:12px 0 0">候補の園(寄り道が少ない順)</h3>';
    if(P.h && !P.w) h += '<p class="hint" style="margin:4px 0 0">職場を入れると、園→職場の時間と寄り道の分も出ます。いまは家から近い順です。</p>';
    if(!list.length){
      h += '<p class="hint" style="margin:6px 0 0">まだ候補の園がありません。「見学した園」や「園を比べる」に園を入れると、ここに出ます。</p>';
    } else {
      var open = free ? list.slice(0, 1) : list;
      /* 無料: 候補に入れた最初の1園だけ(無料で入れられる候補は1園) */
      if(free){ var first = vs[0]; open = list.filter(function(x){ return x.v === first; }); }
      h += '<div class="rt-list">' + open.map(function(x, i){ return itemHtml(free ? 0 : i + 1, x.v.name, x.v.area + '地域', x.r, mo); }).join('') + '</div>';
    }
    /* 候補以外も入れた、寄り道が少ない園 */
    h += '<h3 style="font-size:15px;margin:14px 0 0">区内の認可保育園で、寄り道が少ない園</h3>';
    if(free){ h += lockBox(3, '区内のほかの園の通園時間は、有料プランで見られます'); }
    else {
      var all = addrRows().map(function(r){ return {a:r[0], n:r[1], r:calc(r[0], r[1], mo)}; }).filter(function(x){ return x.r && !x.r.none; });
      all.sort(function(a, b){ return sortKey(a.r) - sortKey(b.r); });
      var mine = {}; vs.forEach(function(v){ mine[v.area + '|' + v.name] = 1; });
      h += '<div class="rt-list">' + all.slice(0, showAll).map(function(x, i){ return itemHtml(i + 1, x.n + (mine[x.a + '|' + x.n] ? '(候補)' : ''), x.a + '地域・' + addrOf(x.a, x.n), x.r, mo); }).join('') + '</div>';
      if(all.length > showAll) h += '<button type="button" class="rt-more" data-rt="more">もっと見る(全' + all.length + '園)</button>';
    }
    sec.innerHTML = h + note();
  }
  function note(){
    return '<p class="rt-note">・時間は、まっすぐの距離に道のりの分を足して、徒歩は分速80m、自転車は分速200m(時速12km)、車は分速300m(時速18km)で出した目安です。信号・坂・渋滞・駐車、園での受け渡しの時間は入っていません。<br>'
      + '・自宅と職場の住所は、このスマホの中だけで町丁目の真ん中の位置にして使います。外には送りません。実際の場所と数分ずれることがあります。<br>'
      + '・園の場所は、園の住所だけを国土地理院の住所検索で調べます(あなたの住所は送りません)。<br>'
      + '・実際の道順と時間は、園のカードの「くわしく」から地図アプリで確かめてください。<br>'
      + '・町丁目の位置: Geolonia 住所データ(CC BY 4.0)</p>';
  }

  /* fromSet: 設定の「自宅・勤務先」で保存したとき(保存された文字を使う) */
  function applyText(fromSet){
    var hEl = document.getElementById('rtHome'), wEl = document.getElementById('rtWork');
    var R = g(R_KEY, {}) || {}, hT = (!fromSet && hEl) ? hEl.value.trim() : (R.home || ''), wT = (!fromSet && wEl) ? wEl.value.trim() : (R.work || '');
    needTowns(function(){
      var bad = [];
      [['home', hT, '自宅'], ['work', wT, '職場']].forEach(function(q){
        var k = q[0], t = q[1];
        if(st[k] && st[k].gps && !t) return;
        if(!t){ delete st[k]; return; }
        var l = locate(t);
        if(l.p) st[k] = {t:t, p:l.p, label:l.label};
        else { delete st[k]; bad.push(q[2] + (l.err === 'station' ? 'は、駅の名前では調べられません。駅のある町名と丁目(例: 渋谷区道玄坂2丁目)で入れてください。' : 'の住所が見つかりませんでした。区や市の名前と、町名・丁目(例: 世田谷区桜新町1丁目)で入れてください。')); }
      });
      R.home = hT; R.work = wT; p(R_KEY, R); save();
      setMsg(bad.length ? bad.join(' ') : (st.home ? '計算しました。' : ''));
      startGeo(); render(); refreshCards();
    });
  }
  function startGeo(){
    if(!st.home) return;
    var list = prem() ? addrRows().map(function(r){ return r[2]; }) : visitsList().slice(0, 1).map(function(v){ return addrOf(v.area, v.name); });
    geoGardens(list, function(){ if(msg.indexOf('園の場所を調べています') === 0) msg = ''; render(); refreshCards(); });
  }
  function refreshCards(){ if(window.HK && HK.renderFind) try{ HK.renderFind(); }catch(e){} }

  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-rt],[data-rt-mode]'); if(!b) return;
    var md = b.getAttribute('data-rt-mode');
    if(md){ st.mode = md; save(); render(); refreshCards(); return; }
    var k = b.getAttribute('data-rt');
    if(k === 'go'){ setMsg('計算しています…'); applyText(); }
    else if(k === 'more'){ showAll += 20; render(); }
    else if(k === 'paid'){ var t = [].slice.call(document.querySelectorAll('nav button,nav a')).filter(function(x){ return /設定/.test(x.textContent); })[0]; if(t) t.click(); setTimeout(function(){ var a = document.querySelector('.ux-subnav [data-target="tabPaid"]'); if(a) a.click(); }, 80); }
    else if(k === 'gps-home' || k === 'gps-work'){
      var key = k === 'gps-home' ? 'home' : 'work';
      if(!navigator.geolocation){ setMsg('このスマホでは、いまの場所を使えません。住所を入れてください。'); return; }
      setMsg('いまの場所を調べています…(許可の画面が出たら「許可」を押してください)');
      navigator.geolocation.getCurrentPosition(function(pos){
        st[key] = {gps:true, p:[pos.coords.latitude, pos.coords.longitude]}; save();
        var R = g(R_KEY, {}) || {}; R[key] = ''; p(R_KEY, R);
        needTowns(function(){ setMsg((key === 'home' ? '自宅' : '職場') + 'を、いまの場所にしました。'); startGeo(); render(); refreshCards(); });
      }, function(){ setMsg('いまの場所を取れませんでした。住所を入れてください。'); }, {timeout:12000, maximumAge:60000});
    }
  });

  /* ---------- 園のカードの「くわしく」: 家→園→職場の目安 ---------- */
  var baseRoute = window.HKROUTE;
  window.HKROUTE = function(f){
    var h = baseRoute ? baseRoute(f) : '';
    if(!st.home || !towns) return h;
    var mine = visitsList().slice(0, prem() ? 999 : 1).some(function(v){ return v.area === f[0] && v.name === f[1]; });
    var add;
    if(!prem() && !mine) add = '<div class="sp-rtx lock">' + CR + ' 家→園→職場の時間の目安は、有料プランで見られます<small>無料では、候補に入れた1園だけ見られます</small></div>';
    else {
      var r = calc(f[0], f[1], st.mode), m = MODES[st.mode];
      if(!r || r.none) return h;
      add = '<div class="sp-rtx">' + m.i + ' ' + m.l + 'の目安: 家から <b>' + fmtMin(r.a) + '</b>' + (r.b !== undefined ? '・園から職場 <b>' + fmtMin(r.b) + '</b>・' + xTxt(r.x).replace('寄り道 ', '寄り道 <b>') + '</b>' : '') + '<small>まっすぐの距離から出した目安です。乗り物は「候補・比較」の「通園の時間くらべ」で変えられます。</small></div>';
    }
    return h.replace(/(<div class="sp-route"><b>[^<]*<\/b>)/, '$1' + add);
  };

  /* ---------- 置く場所: 候補比較(見学メモ・比較)の「園を比べる」の下 ---------- */
  function mount(){
    if(document.getElementById('secRoute')) return true;
    var cmp = document.getElementById('secCmp'); if(!cmp) return false;
    var s = document.createElement('section'); s.className = 'panel'; s.id = 'secRoute';
    cmp.parentNode.insertBefore(s, cmp.nextSibling);
    render(); return true;
  }
  function boot(){
    mount();
    if(st.home || st.work){ needTowns(function(){ render(); refreshCards(); startGeo(); }); }
    var v = document.getElementById('viewVisit');
    if(v && window.MutationObserver) new MutationObserver(function(){ if(!v.hidden){ mount(); render(); } }).observe(v, {attributes:true, attributeFilter:['hidden']});
    /* 候補の園が変わったら並べ直す */
    if(window.HK && HK.rerender && !HK._rtWrap){ var o = HK.rerender; HK.rerender = function(){ var x = o.apply(this, arguments); try{ render(); }catch(e){} return x; }; HK._rtWrap = 1; }
    document.addEventListener('click', function(e){ if(e.target && e.target.id === 'spRsave') setTimeout(function(){ applyText(true); }, 0); });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.HKRT = {locate:function(t){ return locate(t); }, needTowns:needTowns, calc:calc, render:render};
})();
