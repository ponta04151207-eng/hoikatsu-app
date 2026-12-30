/* 見やすい版: 病児・病後児保育の「予約の受付時刻・予約方法」と「明日の朝の段取り(電話する順番)」。
   - 一覧(預け先を探す > 病児・病後児)に、予約のしかたと受付時刻を足す(無料)。調布市の施設も足す。
   - 段取りの画面: 使う日を選ぶと、前の日の電話予約・ネット予約・当日の朝に電話する順番を出す(有料。無料は1施設だけ)。
   - 前夜のメール: 有料でメール通知を登録している人に、前の日の20時に段取りを送る(Worker の /mail/byoji と 20時のCron)。
   空き状況は、施設が公開していないので載せない。
   データ: 世田谷区「施設一覧・指導医」(ページ1547、2026年12月15日更新のページから)と「令和8年度版 せたがや病児・病後児保育のご案内」(2026年2月発行)。
           調布市「調布市病児・病後児保育事業の利用方法」(2026年12月10日更新)。
   時刻は 分(0時からの分) で持つ。null は資料に書いていない。 */
(function(){
  'use strict';
  var esc = (window.HK && HK.esc) || function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var CHECKED = '2026年12月31日';
  var SRC = [
    ['世田谷区「病児・病後児保育」施設一覧・指導医', 'https://www.city.setagaya.lg.jp/documents/1547/shisetuitirann_v2.pdf'],
    ['世田谷区「令和8年度版 せたがや病児・病後児保育のご案内」(2026年2月発行)', 'https://www.city.setagaya.lg.jp/documents/1546/r8byoujigoannai.pdf'],
    ['調布市「調布市病児・病後児保育事業の利用方法」(2026年12月10日更新)', 'https://www.city.chofu.lg.jp/050020/p028115.html']
  ];
  /* 予約のしかた。名前は azuke.js の病児・病後児の行と同じ。
     net: [受付を始める日(-1=前日、-2=前々日、'prev'=前の開室日), 始まりの分, 当日の締切の分(nullは書いていない)]
     tp: 前日の電話予約 [始まり, 終わり]  td: 当日の電話予約 [始まり, 終わり(null)]
     tdSat: 土曜の当日予約 true/false/null(書いていない)  tdNoNet: 当日の電話は、ネットができない人だけ  tdFree: 空きがあるときだけ
     sat: 開いている土曜(第何週)。'all' は毎週。 mon: 月曜・休み明けの注意 */
  var BK = {
    'ハグルーム': {how:'ネット・電話', net:[-1, 600, 450], tp:[600, 1080], td:[480, 600], tdSat:false, sat:[1, 3, 5], cancel:'当日7:30まで(電話かネット)', mon:'前日が休みの月曜は、いなみ小児科を受診してから入室(〜18:00)。', note:'土曜の分は、金曜10:00〜18:00にネットか電話で。土曜の当日予約はできません。'},
    '病児保育こがも': {how:'前日はネット、当日は電話', net:[-1, 600, 450], tp:null, td:[480, 600], tdSat:false, sat:[3], cancel:'当日7:45まで(ネット)', note:'前日の予約はネットだけ、当日の予約は電話だけです。第3土曜は前日予約だけです。'},
    '病児保育室ソレイユ': {how:'前日はネット(テオテ)、当日は電話', net:[-1, 600, 465], tp:null, td:[480, 600], tdSat:null, sat:[2, 4], cancel:'当日7:45まで', warn:'区の案内冊子(2026年2月)では「前日に電話で予約(月〜金10:00〜18:00)」と書かれていて、区の施設一覧(ウェブ予約「テオテ」)と食い違っています。予約の前に施設に確かめてください。'},
    '病児保育室アップル': {how:'ネット(できない人は当日に電話)', net:[-1, 600, 600], tp:null, td:[480, null], tdNoNet:true, tdSat:null, sat:[2], cancel:'当日7:00まで(ネット)', note:'ネットは当日10:00まで受け付けています。'},
    '下北沢ひよこ園': {how:'電話だけ', net:null, tp:[480, 1080], tpOpen:true, td:[480, 1080], tdSat:true, sat:[3], cancel:'当日8:00まで(電話かメール)', mon:'月曜・祝日明けは、指導医を受診してから入室。', note:'前日(前の開園日)か当日に電話します。第3土曜は8:00〜16:00に受け付け。'},
    'シェ・モア(山口小児科内科 病児保育室)': {how:'ネット(できない人は当日に電話)', net:[-2, 1380, 480], tp:null, td:[450, null], tdNoNet:true, tdSat:null, sat:[4], cancel:'当日7:00まで(ネット)', note:'ネットは前々日の23:00から受け付けます。使えるかどうかは、最後は診察で決まります。'},
    'ニコのおうち(ニコこどもクリニック 病児保育室)': {how:'ネット・電話', net:[-1, 600, 450], tp:[600, 1110], tpDays:[2, 3, 4, 5], td:[480, null], tdFree:true, tdSat:false, sat:[2], cancel:'当日7:30まで(ネットか留守番電話)', mon:'月曜・連休明けは、ニコこどもクリニックを受診してから入室。', note:'前日の電話予約は火〜金曜の分だけ。土曜(第2週)の分は、金曜10:00〜18:30にネットか電話で。当日の電話は、空きがあるときだけです。'},
    'ナオミ保育園 病後児保育室バンビ': {how:'電話だけ', net:null, tp:[480, 1080], td:[480, 1080], tdSat:false, sat:[1, 3], cancel:'当日7:45まで', note:'病後児だけです。土曜の電話は9:30から。土曜の当日予約はできません。'},
    '病児・病後児保育室かんがるーむ': {how:'電話だけ', net:null, tp:[600, 1080], td:[480, 600], tdSat:true, sat:'all', cancel:'当日8:00まで(電話は7:45〜8:00、メールは8:00まで)', note:'月曜の分は、土曜10:00〜12:00に電話で予約します。'},
    'ポピンズルーム千歳烏山': {how:'電話だけ', net:null, tp:[600, 1080], td:[480, 600], tdSat:false, sat:[4], cancel:'当日7:30まで(留守番電話)', mon:'利用の初日・月曜・祝日明けは、からすやま小児科を受診してから入室。', note:'第4土曜も10:00〜13:00に予約を受け付けます。土曜の当日予約はできません。'},
    '子育てステーション烏山 病後児保育室にこりんるーむ': {how:'電話だけ', net:null, tp:[480, 1080], td:[480, 1080], tdSat:true, sat:'all', cancel:'当日8:00まで', note:'当面は病後児だけです。土曜は8:00〜13:00。'},
    'ポピンズルーム調布': {how:'ネットだけ(市の病児保育予約システム)', net:['prev', 600, null], tp:null, td:null, sat:[], cancel:'施設に確認', note:'電話での予約は受け付けていません。前の開室日の10:00から予約システムで申し込み、「予約確定」の通知が来たら確定です。確定したら、システムで問診票を入れます。', city:'調布'},
    'エンゼルケアルーム': {how:'休止中', stop:'2026年4月1日から、当面のあいだ休止しています(調布市のページ)。', city:'調布'}
  };
  /* 調布市の施設(一覧に足す行。azuke.js と同じ形: 名前, 種類, 地域, 住所, 電話, 定員, 時間, 支払い) */
  var CHOFU = [
    ['ポピンズルーム調布', '病児・病後児', '調布市', '調布市西つつじケ丘2-1-31', '03-5384-2181', '4', '月〜金 8:30〜17:30(土日・祝日・年末年始は休み)', '利用日に施設で'],
    ['エンゼルケアルーム', '病児・病後児', '調布市', '調布市布田6-25-2', '042-480-6160', '4', '休止中', '-']
  ];
  /* 年末年始の休み(区・市のページから)。[始まり, 終わり] */
  var CLOSE = {
    'ハグルーム': ['2026-12-29', '2027-01-04'], '病児保育こがも': ['2026-12-29', '2027-01-11'], '病児保育室ソレイユ': ['2026-12-29', '2027-01-04'],
    '病児保育室アップル': ['2026-12-28', '2027-01-04'], '下北沢ひよこ園': ['2026-12-29', '2027-01-03'], 'シェ・モア(山口小児科内科 病児保育室)': ['2026-12-28', '2027-01-05'],
    'ニコのおうち(ニコこどもクリニック 病児保育室)': ['2026-12-29', '2027-01-04'], 'ナオミ保育園 病後児保育室バンビ': ['2026-12-29', '2027-01-03'],
    '病児・病後児保育室かんがるーむ': ['2026-12-29', '2027-01-03'], 'ポピンズルーム千歳烏山': ['2026-12-29', '2027-01-05'],
    '子育てステーション烏山 病後児保育室にこりんるーむ': ['2026-12-28', '2027-01-04'], 'ポピンズルーム調布': ['2026-12-26', '2027-01-03']
  };
  /* 祝日(2027年) */
  var HOLI = {'2027-01-01':1, '2027-01-11':1, '2027-02-11':1, '2027-02-23':1, '2027-03-22':1, '2027-04-29':1, '2027-05-03':1, '2027-05-04':1, '2027-05-05':1, '2027-07-19':1, '2027-08-11':1, '2027-09-20':1, '2027-09-23':1, '2027-10-11':1, '2027-11-03':1, '2027-11-23':1};
  /* 休み明けの特別な受付日(市のページ: 1月4日の分は1月3日10時から) */
  var NETDAY = {'ポピンズルーム調布|2027-01-04':'2027-01-03'};
  var WD = ['日', '月', '火', '水', '木', '金', '土'];

  function pad(n){ return ('0' + n).slice(-2); }
  function ymd(d){ return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function addD(d, n){ var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; }
  function md(d){ return (d.getMonth() + 1) + '/' + d.getDate() + '(' + WD[d.getDay()] + ')'; }
  function hm(m){ if(m === null || m === undefined) return ''; var h = Math.floor(m / 60) % 24; return h + ':' + pad(m % 60); }
  function now(){ try{ var q = location.search.match(/[?&]bjnow=([0-9T:-]+)/); if(q){ var p = q[1].split(/[-T:]/); return new Date(+p[0], +p[1] - 1, +p[2], +(p[3] || 0), +(p[4] || 0)); } }catch(e){} return new Date(); }

  /* その日に開いているか。理由も返す */
  function openOn(name, d){
    var b = BK[name]; if(!b) return {ok:false, why:'資料にない施設'};
    if(b.stop) return {ok:false, why:'休止中'};
    var s = ymd(d), c = CLOSE[name];
    if(c && s >= c[0] && s <= c[1]) return {ok:false, why:'年末年始の休み(' + (+c[1].slice(5, 7)) + '/' + (+c[1].slice(8)) + 'まで)'};
    if(HOLI[s]) return {ok:false, why:'祝日'};
    var w = d.getDay();
    if(w === 0) return {ok:false, why:'日曜'};
    if(w === 6){
      var wk = Math.ceil(d.getDate() / 7);
      if(b.sat === 'all' || (b.sat && b.sat.indexOf(wk) >= 0)) return {ok:true, sat:true};
      return {ok:false, why:'この土曜(第' + wk + '週)は休み'};
    }
    return {ok:true};
  }
  function afterRest(name, d){
    /* 前の日が休み(日曜・祝日・年末年始)なら「休み明け」 */
    var p = addD(d, -1), o = openOn(name, p);
    return !o.ok && !/土曜/.test(o.why || '');
  }
  /* 前の開所日(4日前まで。それより前なら null = 施設に確認) */
  function prevOpen(name, d){ for(var i = 1; i <= 4; i++){ var p = addD(d, -i); if(openOn(name, p).ok) return p; } return null; }

  /* ある日 T の段取り。N = いま */
  function plan(names, T, N, distOf){
    var nowM = N.getHours() * 60 + N.getMinutes(), today = ymd(N), tS = ymd(T);
    var out = {closed:[], prev:[], net:[], call:[], warn:[]};
    names.forEach(function(nm){
      var b = BK[nm]; if(!b) return;
      var o = openOn(nm, T), dist = distOf(nm);
      if(!o.ok){ out.closed.push({nm:nm, why:o.why}); return; }
      var x = {nm:nm, b:b, dist:dist, sat:!!o.sat, rest:afterRest(nm, T)};
      /* 前の日の電話予約: 前の日がふつうの開所日(月〜金)のときだけ時刻を出す。ほかは施設の注意書きを出す */
      if(b.tp && (!b.tpDays || b.tpDays.indexOf(T.getDay()) >= 0)){
        var pd = b.tpOpen ? prevOpen(nm, T) : addD(T, -1), pw = pd ? pd.getDay() : 0;
        if(pd && pw >= 1 && pw <= 5 && !HOLI[ymd(pd)] && openOn(nm, pd).ok){
          var ps = ymd(pd), st = ps < today ? 'past' : ps > today ? 'later' : (nowM < b.tp[0] ? 'later' : nowM < b.tp[1] ? 'now' : 'past');
          out.prev.push({x:x, day:pd, from:b.tp[0], to:b.tp[1], st:st});
        } else x.prevNote = true;
      }
      if(b.net){
        var sd = NETDAY[nm + '|' + tS] ? (function(v){ var q = v.split('-'); return new Date(+q[0], +q[1] - 1, +q[2]); })(NETDAY[nm + '|' + tS]) : b.net[0] === 'prev' ? prevOpen(nm, T) : addD(T, b.net[0]);
        var startAt = sd ? new Date(sd.getFullYear(), sd.getMonth(), sd.getDate(), Math.floor(b.net[1] / 60), b.net[1] % 60) : null;
        var endAt = b.net[2] === null ? null : new Date(T.getFullYear(), T.getMonth(), T.getDate(), Math.floor(b.net[2] / 60), b.net[2] % 60);
        var ns = !startAt ? 'later' : N < startAt ? 'later' : (endAt && N >= endAt) ? 'past' : 'now';
        out.net.push({x:x, sd:sd, from:b.net[1], to:b.net[2], st:ns});
      }
      if(b.td && !b.tdNoNet && (!o.sat || b.tdSat !== false)){
        var endAt2 = new Date(T.getFullYear(), T.getMonth(), T.getDate(), Math.floor((b.td[1] || b.td[0] + 120) / 60), (b.td[1] || b.td[0] + 120) % 60);
        var from = b.td[0]; if(o.sat && nm.indexOf('バンビ') >= 0) from = 570;
        out.call.push({x:x, from:from, to:b.td[1], past:N >= endAt2 && tS <= today, satUnknown:o.sat && b.tdSat === null});
      }
    });
    function byD(a, b){ return (a.x.dist === null ? 1e9 : a.x.dist) - (b.x.dist === null ? 1e9 : b.x.dist); }
    out.prev.sort(byD); out.net.sort(byD);
    out.call.sort(function(a, b){ return a.from - b.from || byD(a, b); });
    return out;
  }

  /* ===== 一覧のカードに足す行(features.js から呼ぶ) ===== */
  function lines(nm){
    var b = BK[nm]; if(!b) return [];
    if(b.stop) return ['⛔ <b>' + esc(b.stop) + '</b>'];
    var L = ['📲 予約: <b>' + esc(b.how) + '</b>'];
    if(b.net){
      var f = b.net[0] === 'prev' ? '前の開室日' : b.net[0] === -2 ? '前々日' : '前日';
      L.push('🌐 ネット: ' + f + ' ' + hm(b.net[1]) + '〜' + (b.net[2] === null ? '(締切は施設に確認)' : '当日 ' + hm(b.net[2])));
    }
    if(b.tp) L.push('☎️ 前日の電話: ' + hm(b.tp[0]) + '〜' + hm(b.tp[1]));
    if(b.td) L.push('☎️ 当日の電話: <b>' + hm(b.td[0]) + '</b>から' + (b.td[1] ? '(〜' + hm(b.td[1]) + ')' : '') + (b.tdNoNet ? '・ネットができない人だけ' : '') + (b.tdFree ? '・空きがあるときだけ' : ''));
    if(b.cancel) L.push('↩️ キャンセル: ' + esc(b.cancel));
    if(b.note) L.push('ℹ️ ' + esc(b.note));
    if(b.mon) L.push('ℹ️ ' + esc(b.mon));
    if(b.warn) L.push('⚠️ ' + esc(b.warn));
    return L;
  }
  function srcHtml(){ return SRC.map(function(s){ return '<a href="' + s[1] + '" target="_blank" rel="noopener">' + esc(s[0]) + '</a>'; }).join(' / '); }

  /* ===== 段取りの画面 ===== */
  var K = 'hoikatsu-simple-byoji-v1', GK = 'hoikatsu-simple-byoji-geo-v1', R_KEY = 'hoikatsu-improved-route-v1', LN_KEY = 'hoikatsu-improved-mail-v1';
  function g(k, d){ try{ var s = localStorage.getItem(k); return s === null ? d : JSON.parse(s); }catch(e){ return d; } }
  function p(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
  var st = g(K, {}) || {};
  var geo = g(GK, {}) || {}, org = st.org || null, orgSt = '', busy = false, addrText = st.addr || ((g(R_KEY, {}) || {}).home || ''), day = null, mailMsg = '';
  function prem(){ return window.HK_PREMIUM !== false; }
  var CR = '<span aria-hidden="true">👑</span>';
  function rows(){
    var az = window.AZUKE && AZUKE.byoji ? AZUKE.byoji.rows : [];
    return az.concat(CHOFU).filter(function(r){ return BK[r[0]] && !BK[r[0]].stop; });
  }
  function addrOf(nm){ var r = rows().filter(function(x){ return x[0] === nm; })[0]; return r ? r[3] : ''; }
  function telOf(nm){ var r = rows().filter(function(x){ return x[0] === nm; })[0]; return r ? r[4] : ''; }
  function chosen(){
    var all = rows().map(function(r){ return r[0]; });
    if(!st.sel) return all.filter(function(n){ return !BK[n].city; });
    return all.filter(function(n){ return st.sel.indexOf(n) >= 0; });
  }
  function hav(a, b){ var R = 6371, r = Math.PI / 180, dl = (b[0] - a[0]) * r, dn = (b[1] - a[1]) * r, x = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dn / 2) * Math.sin(dn / 2); return 2 * R * Math.asin(Math.sqrt(x)); }
  function distOf(nm){ var c = geo[addrOf(nm)]; return (org && c) ? hav(org.p, c) : null; }
  function dFmt(d){ return d === null ? '' : (d < 1 ? '約' + Math.max(1, Math.round(d * 10)) * 100 + 'm' : '約' + d.toFixed(1) + 'km'); }
  function norm(t){
    t = t.trim().replace(/[０-９]/g, function(c){ return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); }).replace(/[−－‐―ー](?=\d)/g, '-').replace(/\s+/g, '');
    if(!/[区市]/.test(t)) t = '世田谷区' + t;
    if(t.indexOf('東京都') !== 0) t = '東京都' + t;
    return t;
  }
  function q(a){ return '東京都' + (/^調布市/.test(a) ? '' : '世田谷区') + a.split(/\s+/)[0]; }
  function gsi(s){
    return fetch('https://msearch.gsi.go.jp/address-search/AddressSearch?q=' + encodeURIComponent(s)).then(function(r){ if(!r.ok) throw new Error('x'); return r.json(); }).then(function(a){
      var f = a && a[0]; if(!f || !f.geometry || !f.geometry.coordinates) return null; var c = f.geometry.coordinates; return [c[1], c[0]];
    });
  }
  function geoAll(done){
    var list = rows().map(function(r){ return r[3]; }).filter(function(a){ return geo[a] === undefined; });
    var i = 0, fin = 0, errs = 0, stop = false, total = list.length;
    if(!total){ done(true); return; }
    function next(){
      if(stop) return;
      if(i >= total){ if(fin >= total){ p(GK, geo); done(true); } return; }
      var a = list[i++];
      gsi(q(a)).then(function(c){ geo[a] = c || 0; }, function(){ errs++; if(errs >= 4 && !stop){ stop = true; p(GK, geo); done(false); } })
        .then(function(){ fin++; if(!stop){ setSt('施設の場所を調べています…(' + fin + '/' + total + ')'); next(); } });
    }
    for(var k = 0; k < 4; k++) next();
  }
  function setSt(t){ orgSt = t; var e = document.getElementById('bjSt'); if(e) e.textContent = t; }
  function useOrg(label, pt){
    org = {label:label, p:pt}; st.org = org; st.addr = addrText; p(K, st); setSt('施設の場所を調べています…');
    geoAll(function(ok){ busy = false; orgSt = ok ? '「' + label + '」から近い順です。' : '場所を調べられませんでした。電波のよいところで、もう一度どうぞ。'; render(); });
  }

  var css = document.createElement('style');
  css.textContent = ''
    + '#bjView{position:fixed;inset:0;z-index:9001;background:var(--bg,#eef7fb);overflow-y:auto;-webkit-overflow-scrolling:touch}#bjView[hidden]{display:none}'
    + '.bj-top{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:8px;padding:10px 12px;background:var(--surface,#fff);border-bottom:1px solid var(--line,#d6e6ee)}'
    + '.bj-top button{min-height:40px;padding:6px 12px;border-radius:12px;font-weight:700}.bj-top b{font-size:16px}'
    + '.bj-in{max-width:640px;margin:0 auto;padding:12px 12px 40px}'
    + '.bj-card{background:var(--surface,#fff);border:1px solid var(--line,#d6e6ee);border-radius:16px;padding:14px;margin:0 0 12px}'
    + '.bj-card h3{margin:0 0 8px;font-size:16.5px;line-height:1.45;color:var(--fg,#1f3340)}'
    + '.bj-hero{background:linear-gradient(135deg,#fdeef0,#e3f0fb);border:1.5px solid #f1c9d0;color:#3a1f27}.bj-hero b{display:block;font-size:18px;line-height:1.45}.bj-hero small{display:block;margin-top:4px;font-size:13px;line-height:1.6}'
    + '.bj-days{display:flex;gap:6px;flex-wrap:wrap}.bj-days button{flex:1;min-height:42px;padding:0 8px;font-size:14px;border-radius:14px;white-space:nowrap}.bj-days input{flex:1;min-height:42px;min-width:0}'
    + '.bj-near{display:flex;gap:6px;margin-top:8px}.bj-near input{flex:1;min-width:0;min-height:44px}.bj-near button{min-height:44px;padding:0 12px;font-size:14px;white-space:nowrap;border-radius:14px}'
    + '.bj-hint{font-size:12px;color:var(--muted,#5a7080);line-height:1.6;margin:6px 0 0}.bj-st{font-size:13px;margin:6px 0 0;font-weight:700;color:var(--accent,#0f8a7a)}'
    + '.bj-pick{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.bj-pick label{display:flex;align-items:center;gap:5px;padding:4px 10px;border-radius:99px;border:1.5px solid var(--line,#d6e6ee);font-size:12.5px;line-height:1.3;background:var(--field,#f5fafc)}.bj-pick input{width:18px;height:18px;margin:0}'
    + '.bj-pick label.on{border-color:#7cc5b3;background:#e8f6f1;font-weight:700}'
    + '.bj-step{font-size:13px;font-weight:800;color:#8a3a4a;margin:0 0 4px}'
    + '.bj-r{display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-top:1px solid var(--line,#d6e6ee)}.bj-r:first-of-type{border-top:0}'
    + '.bj-n{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-weight:800;background:#0f8a7a;color:#fff;font-size:15px}'
    + '.bj-t{flex:none;min-width:52px;font-weight:800;font-size:17px;color:#0f6b5c;line-height:1.2}.bj-t small{display:block;font-size:11px;font-weight:700;color:var(--muted,#5a7080)}'
    + '.bj-b{flex:1;min-width:0}.bj-b .nm{font-weight:800;font-size:15px;line-height:1.4}.bj-b .sub{display:block;font-size:12.5px;color:var(--muted,#5a7080);line-height:1.55}'
    + '.bj-b a.tel{display:inline-block;margin-top:4px;padding:4px 12px;border-radius:12px;border:1.5px solid #bfe3d8;background:#f1faf7;font-weight:700;font-size:14px;text-decoration:none}'
    + '.bj-pill{display:inline-block;margin:3px 4px 0 0;padding:1px 8px;border-radius:99px;font-size:11.5px;font-weight:800}'
    + '.bj-now{background:#dff4ee;color:#0f6b5c}.bj-later{background:#e9eef8;color:#2f4a7a}.bj-past{background:#eee;color:#666}.bj-warn{background:#fff1c9;color:#6a4a00}'
    + '.bj-off{font-size:13px;line-height:1.7;color:var(--muted,#5a7080)}'
    + '.bj-lock{position:relative}.bj-blur{filter:blur(4px);user-select:none;-webkit-user-select:none;pointer-events:none}'
    + '.bj-lk{text-align:center;margin-top:8px}.bj-lk b{display:block;font-size:14.5px;color:#6b4a00;line-height:1.5}.bj-lk small{display:block;font-size:12.5px;color:var(--muted,#5a7080)}.bj-lk button{width:100%;margin-top:8px}'
    + '.bj-note{font-size:13px;line-height:1.6;padding:9px 11px;border-radius:10px;background:var(--note,#fff1c9);color:var(--note-fg,#6a4a00);margin:8px 0 0}'
    + '.bj-mail button{width:100%;margin-top:6px}.bj-mail p{font-size:13px;line-height:1.6;margin:6px 0 0}'
    + '.bj-src{font-size:12px;color:var(--muted,#5a7080);line-height:1.6;margin:10px 0 0}.bj-src a{color:inherit}';
  document.head.appendChild(css);

  var view = document.createElement('div'); view.id = 'bjView'; view.hidden = true; view.setAttribute('role', 'dialog'); view.setAttribute('aria-label', '病児保育の段取り');
  document.body.appendChild(view);

  function defDay(N){ return N.getHours() < 10 ? new Date(N.getFullYear(), N.getMonth(), N.getDate()) : addD(N, 1); }
  function nextOpenDay(names, from){ for(var i = 0; i < 30; i++){ var d = addD(from, i); if(names.some(function(n){ return openOn(n, d).ok; })) return d; } return null; }
  function rel(d, N){ var a = ymd(d), t = ymd(N); return a === t ? '今日' : a === ymd(addD(N, 1)) ? '明日' : a === ymd(addD(N, -1)) ? '昨日' : md(d); }
  function pill(s){ return s === 'now' ? '<span class="bj-pill bj-now">いま受付中</span>' : s === 'later' ? '<span class="bj-pill bj-later">まだ</span>' : '<span class="bj-pill bj-past">受付は終わり</span>'; }
  function telBtn(nm){ var t = telOf(nm); return t ? '<a class="tel" href="tel:' + t.replace(/[^0-9]/g, '') + '">📞 ' + esc(t) + '</a>' : ''; }
  function short(nm){ return nm.replace(/\(.+\)$/, ''); }
  function kindOf(nm){ var r = rows().filter(function(x){ return x[0] === nm; })[0]; return r ? r[1] : ''; }
  function dl(x){ return (kindOf(x.nm) === '病後児のみ' ? ' ・ 病後児だけ' : '') + (x.dist === null ? '' : ' ・ ' + dFmt(x.dist)); }
  var dumN = {};
  function dummy(sec){ dumN[sec] = (dumN[sec] || 0) + 1; if(dumN[sec] > 2) return ''; return '<div class="bj-r bj-blur" aria-hidden="true"><span class="bj-t">0:00</span><div class="bj-b"><span class="nm">○○○○病児保育室</span><span class="sub">○○○○ ・ 約0.0km</span><a class="tel">📞 03-0000-0000</a></div></div>'; }

  function render(){
    var N = now(), P = prem(), names = chosen();
    if(!day) day = defDay(N);
    var T = day, pl = plan(names, T, N, distOf); dumN = {};
    var free1 = null; /* 無料は1施設だけ: 電話の順番の1番目(なければネット・前日の1番目) */
    if(!P){ var f = pl.call[0] || pl.net[0] || pl.prev[0]; free1 = f ? f.x.nm : null; }
    function ok(nm){ return P || nm === free1; }
    var h = '<div class="bj-top"><button type="button" data-bj="close">‹ もどる</button><b>病児保育の段取り</b></div><div class="bj-in">';
    h += '<section class="bj-card bj-hero"><b>熱が出たら、何時にどこへ連絡するか</b><small>病児保育は、予約の受付が始まる時刻と方法が、施設ごとにちがいます。使う日を選ぶと、ネット予約と、朝に電話する順番を出します。空き状況は施設が公開していないため、予約できるかは申し込むまでわかりません。</small></section>';

    /* 日にち */
    var t0 = new Date(N.getFullYear(), N.getMonth(), N.getDate()), t1 = addD(N, 1);
    h += '<section class="bj-card"><h3>📅 使う日</h3><div class="bj-days">'
      + '<button type="button" data-bj="d0" class="' + (ymd(T) === ymd(t0) ? 'primary' : '') + '">今日 ' + md(t0) + '</button>'
      + '<button type="button" data-bj="d1" class="' + (ymd(T) === ymd(t1) ? 'primary' : '') + '">明日 ' + md(t1) + '</button>'
      + '<input type="date" id="bjDate" aria-label="日にちを選ぶ" value="' + ymd(T) + '"></div>'
      + '<p class="bj-hint">いまの時刻: ' + md(N) + ' ' + hm(N.getHours() * 60 + N.getMinutes()) + '</p></section>';

    /* 施設を選ぶ・近い順 */
    var all = rows();
    h += '<section class="bj-card"><h3>🏥 使うかもしれない施設</h3><p class="bj-hint" style="margin:0">区(市)に登録していて、通える施設を選んでください。選んだ施設だけで段取りを出します。</p><div class="bj-pick">'
      + all.map(function(r){ var on = names.indexOf(r[0]) >= 0; return '<label class="' + (on ? 'on' : '') + '"><input type="checkbox" data-pick="' + esc(r[0]) + '"' + (on ? ' checked' : '') + '>' + esc(short(r[0])) + (BK[r[0]].city ? '(調布市)' : '') + '</label>'; }).join('')
      + '</div><div class="bj-near"><input id="bjAddr" type="search" placeholder="家の住所(例: 桜新町1-1-1)" value="' + esc(addrText) + '" autocomplete="street-address"><button type="button" class="primary" data-bj="go">近い順</button>' + (org ? '<button type="button" data-bj="off">解除</button>' : '') + '</div>'
      + '<p class="bj-st" id="bjSt" role="status">' + esc(orgSt || (org ? '「' + org.label + '」から近い順です。' : '')) + '</p>'
      + '<p class="bj-hint">同じ時刻の施設は、家から近い順に並べます。住所は、場所を調べるために国土地理院の地図検索に送られます。距離は直線の目安です。</p></section>';

    if(!names.length){ h += '<section class="bj-card"><p>施設を1つ以上選んでください。</p></section>'; }
    else if(!pl.prev.length && !pl.net.length && !pl.call.length){
      var nx = nextOpenDay(names, addD(T, 1));
      h += '<section class="bj-card"><h3>' + rel(T, N) + ' ' + md(T) + 'は、選んだ施設はどこも休みです</h3>'
        + '<div class="bj-off">' + pl.closed.map(function(c){ return '・' + esc(short(c.nm)) + ': ' + esc(c.why); }).join('<br>') + '</div>'
        + (nx ? '<button type="button" class="primary" data-bj="next" data-d="' + ymd(nx) + '" style="width:100%;margin-top:10px">次に開いている日(' + md(nx) + ')の段取りを見る</button>' : '') + '</section>';
    } else {
      var lockedSome = false;
      h += '<section class="bj-card"><h3>' + rel(T, N) + ' ' + md(T) + ' に預けるとき</h3>';
      if(T.getDay() === 1 || pl.call.some(function(c){ return c.x.rest; })) h += '<div class="bj-note" style="margin:0 0 8px">休み明けの日は、先に指定の病院を受診してから入室する施設があります。各施設の注意を見てください。</div>';
      /* 1. 前の日の電話 */
      if(pl.prev.length){
        h += '<p class="bj-step">1. 前の日(' + md(pl.prev[0].day) + ')のうちに、電話で予約</p>';
        if(pl.prev.every(function(e){ return e.st === 'past'; })){
          var pv = pl.prev.filter(function(e){ return ok(e.x.nm); });
          h += '<p class="bj-off" style="margin:0 0 4px">' + (pv.length ? '前の日の電話予約は、受付が終わりました(' + pv.map(function(e){ return esc(short(e.x.nm)) + ' 〜' + hm(e.to); }).join('、') + ')。当日の朝の電話で申し込めます。' : '前の日の電話予約は、受付が終わりました。') + '</p>';
          if(pv.length < pl.prev.length) lockedSome = true;
        } else pl.prev.forEach(function(e){ var sec = 'p';
          if(!ok(e.x.nm)){ lockedSome = true; h += dummy(sec); return; }
          h += '<div class="bj-r"><span class="bj-t">' + hm(e.from) + '</span><div class="bj-b"><span class="nm">' + esc(short(e.x.nm)) + '</span><span class="sub">' + md(e.day) + ' ' + hm(e.from) + '〜' + hm(e.to) + dl(e.x) + '</span>' + pill(e.st) + '<div>' + telBtn(e.x.nm) + '</div></div></div>';
        });
      }
      /* 2. ネット */
      if(pl.net.length){
        h += '<p class="bj-step" style="margin-top:12px">' + (pl.prev.length ? '2' : '1') + '. ネットで予約(空きがなければキャンセル待ち)</p>';
        pl.net.forEach(function(e){ var sec = 'n';
          if(!ok(e.x.nm)){ lockedSome = true; h += dummy(sec); return; }
          h += '<div class="bj-r"><span class="bj-t">' + (e.to === null ? '' : hm(e.to) + '<small>まで</small>') + '</span><div class="bj-b"><span class="nm">' + esc(short(e.x.nm)) + '</span><span class="sub">' + (e.sd ? esc(rel(e.sd, N)) + ' ' : '前の開室日 ') + hm(e.from) + 'から' + (e.to === null ? '(締切は施設に確認)' : ' ' + md(T) + ' ' + hm(e.to) + 'まで') + dl(e.x) + '</span>' + (e.sd ? pill(e.st) : '')
            + (e.x.b.tdNoNet ? '<span class="sub">ネットができない人は、当日' + hm(e.x.b.td[0]) + 'から電話できます。</span>' : '')
            + (e.x.b.city ? '<span class="sub">調布市の病児保育予約システムから申し込みます。電話予約はできません。</span>' : '') + '</div></div>';
        });
      }
      /* 3. 当日の朝の電話 */
      if(pl.call.length){
        var k = 0;
        h += '<p class="bj-step" style="margin-top:12px">' + (1 + (pl.prev.length ? 1 : 0) + (pl.net.length ? 1 : 0)) + '. ' + md(T) + 'の朝、この順に電話</p>';
        pl.call.forEach(function(c){ var sec = 'c';
          if(!ok(c.x.nm)){ lockedSome = true; h += dummy(sec); return; }
          k++;
          h += '<div class="bj-r"><span class="bj-n">' + k + '</span><div class="bj-b"><span class="nm">' + hm(c.from) + ' ' + esc(short(c.x.nm)) + '</span><span class="sub">' + hm(c.from) + (c.to ? '〜' + hm(c.to) : 'から') + (c.x.b.tdFree ? '・空きがあるときだけ' : '') + dl(c.x) + '</span>'
            + (c.past ? '<span class="bj-pill bj-past">受付は終わり</span>' : '') + (c.satUnknown ? '<span class="bj-pill bj-warn">土曜の当日予約は施設に確認</span>' : '')
            + (c.x.rest && c.x.b.mon ? '<span class="sub">⚠️ ' + esc(c.x.b.mon) + '</span>' : '') + '<div>' + telBtn(c.x.nm) + '</div></div></div>';
        });
        h += '<p class="bj-hint">受付の始まる時刻は、電話がこみあいます。つながらなければ、次の施設へ。ネットや前の日に予約が取れた施設には、電話しなくて大丈夫です。</p>';
      }
      if(!P && lockedSome) h += '<div class="bj-lk"><b>' + CR + ' 2施設目からの段取りは、有料プランで見られます</b><small>施設ごとの受付時刻と予約のしかたは、「預け先を探す」の一覧で無料で見られます</small><button type="button" class="primary" data-bj="paid">有料プランを見る</button></div>';
      if(pl.closed.length) h += '<p class="bj-off" style="margin-top:10px">この日は休み: ' + pl.closed.map(function(c){ return esc(short(c.nm)) + '(' + esc(c.why) + ')'; }).join('、') + '</p>';
      var warns = names.filter(function(n){ return BK[n].warn && pl.closed.every(function(c){ return c.nm !== n; }); });
      if(warns.length) h += '<div class="bj-note">⚠️ ' + warns.map(function(n){ return esc(short(n)) + ': ' + esc(BK[n].warn); }).join('<br>') + '</div>';
      if(pl.prev.length === 0 && names.some(function(n){ return BK[n].tp; }) && T.getDay() === 1) h += '<p class="bj-hint">月曜の分の電話予約は、施設ごとに受け付ける日がちがいます(例: かんがるーむは土曜10:00〜12:00)。一覧の各施設の欄を見てください。</p>';
      h += '</section>';

      /* 前夜のメール */
      h += mailBox(T, N, pl, P);
    }
    h += '<p class="bj-src">出典: ' + srcHtml() + '。確認日 ' + CHECKED + '。受付時刻や休みは変わることがあります。年末年始などの休みは、区・市のページのお知らせで確かめてください。</p></div>';
    view.innerHTML = h;
  }

  /* メールの本文(前夜に送る) */
  function mailText(T, N, pl){
    var L = [md(T) + 'に病児保育を使うときの段取りです。'];
    if(pl.net.length){ L.push('', '■ ネットで予約(空きがなければキャンセル待ち)'); pl.net.forEach(function(e){ L.push('・' + short(e.x.nm) + ': ' + (e.to === null ? '締切は施設に確認' : '当日' + hm(e.to) + 'まで')); }); }
    if(pl.call.length){ L.push('', '■ ' + md(T) + 'の朝、この順に電話'); pl.call.forEach(function(c, i){ L.push((i + 1) + '. ' + hm(c.from) + ' ' + short(c.x.nm) + ' ' + telOf(c.x.nm) + (c.x.b.tdFree ? '(空きがあるときだけ)' : '')); }); }
    if(pl.closed.length){ L.push('', 'この日は休み: ' + pl.closed.map(function(c){ return short(c.nm); }).join('、')); }
    L.push('', '空き状況は施設が公開していないため、予約できるかは申し込むまでわかりません。');
    return L.join('\n').slice(0, 1500);
  }
  function mailBox(T, N, pl, P){
    var isTomorrow = ymd(T) === ymd(addD(N, 1));
    var h = '<section class="bj-card bj-mail"><h3>🔔 前の晩にメールで知らせる ' + (P ? '' : CR) + '</h3>';
    if(!P) return h + '<p>使う日の前の晩20時に、この段取り(ネットの締切と、朝に電話する順番)をメールで送ります。有料プランの機能です。</p><button type="button" class="primary" data-bj="paid">有料プランを見る</button></section>';
    if(!isTomorrow) return h + '<p>「明日」を選ぶと、今夜20時に、この段取りをメールで受け取れます。</p></section>';
    var X = window.HKX, tok = X && X.tok && X.tok(), ln = g(LN_KEY, null), sent = st.mail && st.mail.d === ymd(T);
    if(!tok || !ln) return h + '<p>先に「設定」の「メールで通知を受け取る」で、メールアドレスを登録してください。登録すると、ここから申し込めます。</p><button type="button" data-bj="setmail">メール通知の登録へ</button></section>';
    var late = N.getHours() >= 20;
    h += '<p>' + (late ? 'いまは20時を過ぎているので、押すとすぐ送ります。' : '今夜20時に、' + esc(ln.email || '登録したアドレス') + ' へ送ります。') + '</p>';
    h += sent ? '<p><b>✅ ' + md(T) + 'の分を申し込み済みです。</b>施設を選び直したときは、もう一度押すと、新しい段取りで送ります。</p><button type="button" data-bj="mail">選び直した段取りで送る</button>' : '<button type="button" class="primary" data-bj="mail">' + (late ? 'いまメールで送る' : '今夜20時にメールで送る') + '</button>';
    return h + '<p class="bj-src" role="status" id="bjMm">' + esc(mailMsg) + '</p></section>';
  }

  function open(){ var N = now(); day = defDay(N); mailMsg = ''; render(); view.hidden = false; view.scrollTop = 0; document.documentElement.style.overflow = 'hidden'; }
  function close(){ view.hidden = true; document.documentElement.style.overflow = ''; }
  function toPaid(){ close(); var s = [].slice.call(document.querySelectorAll('nav button,nav a')).filter(function(x){ return /設定/.test(x.textContent); })[0]; if(s) s.click(); setTimeout(function(){ var q2 = document.querySelector('.ux-subnav [data-target="tabPaid"]'); if(q2) q2.click(); }, 80); }
  function toMail(){ close(); var s = [].slice.call(document.querySelectorAll('nav button,nav a')).filter(function(x){ return /設定/.test(x.textContent); })[0]; if(s) s.click(); setTimeout(function(){ var d = document.getElementById('spLineD'); if(d){ d.open = true; d.scrollIntoView({block:'start'}); } }, 200); }

  view.addEventListener('input', function(e){ if(e.target.id === 'bjAddr') addrText = e.target.value; });
  view.addEventListener('change', function(e){
    var t = e.target;
    if(t.id === 'bjDate' && t.value){ var a = t.value.split('-'); day = new Date(+a[0], +a[1] - 1, +a[2]); render(); return; }
    var nm = t.getAttribute && t.getAttribute('data-pick');
    if(nm){ var cur = chosen(); if(t.checked){ if(cur.indexOf(nm) < 0) cur.push(nm); } else cur = cur.filter(function(x){ return x !== nm; }); st.sel = cur; p(K, st); render(); }
  });
  view.addEventListener('keydown', function(e){ if(e.target.id === 'bjAddr' && e.key === 'Enter'){ e.preventDefault(); var b = view.querySelector('[data-bj="go"]'); if(b) b.click(); } });
  view.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-bj]'); if(!b) return;
    var a = b.getAttribute('data-bj'), N = now();
    if(a === 'close'){ close(); return; }
    if(a === 'd0'){ day = new Date(N.getFullYear(), N.getMonth(), N.getDate()); render(); return; }
    if(a === 'd1'){ day = addD(N, 1); render(); return; }
    if(a === 'next'){ var s = b.getAttribute('data-d').split('-'); day = new Date(+s[0], +s[1] - 1, +s[2]); render(); return; }
    if(a === 'paid'){ toPaid(); return; }
    if(a === 'setmail'){ toMail(); return; }
    if(a === 'off'){ org = null; orgSt = ''; delete st.org; p(K, st); render(); return; }
    if(a === 'go'){
      if(busy) return;
      var t = addrText.trim(); if(!t){ setSt('住所を入れてください。'); return; }
      busy = true; setSt('住所を調べています…');
      gsi(norm(t)).then(function(pt){ if(!pt){ busy = false; setSt('この住所が見つかりませんでした。町名と番地(例: 桜新町1-1-1)で入れてみてください。'); return; } useOrg(t, pt); })
        .catch(function(){ busy = false; setSt('通信できませんでした。電波のよいところで、もう一度どうぞ。'); });
      return;
    }
    if(a === 'mail'){
      var X = window.HKX, tok = X && X.tok && X.tok(); if(!tok || !X.api) return;
      var pl = plan(chosen(), day, N, distOf), d = ymd(day);
      b.disabled = true; mailMsg = '送っています…'; var m = document.getElementById('bjMm'); if(m) m.textContent = mailMsg;
      fetch(X.api + '/mail/byoji', {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({token:tok, d:d, text:mailText(day, N, pl)})})
        .then(function(r){ return r.json(); })
        .then(function(j){
          if(j.ok){ st.mail = {d:d}; p(K, st); mailMsg = j.sent ? '✅ メールを送りました。届かないときは、迷惑メールのフォルダも見てください。' : '✅ 申し込みました。今夜20時ごろに届きます。'; }
          else mailMsg = {off:'メール通知が登録されていません。「設定」から登録してください。', inactive:'有料期間が終わっているため、送れません。', many:'今日はこれ以上送れません。', date:'明日の分だけ申し込めます。'}[j.error] || '送れませんでした。あとで、もう一度試してください。';
          render();
        })
        .catch(function(){ mailMsg = '通信できませんでした。電波のよいところで、もう一度どうぞ。'; render(); });
      return;
    }
  });
  window.addEventListener('popstate', function(){ if(!view.hidden) close(); });

  window.HKBYOJI = {lines:lines, chofu:CHOFU, open:open, close:close, src:srcHtml, plan:plan, openOn:openOn, BK:BK};
  try{ if(/[?&]byoji=1/.test(location.search)) setTimeout(open, 950); }catch(e){}
})();
