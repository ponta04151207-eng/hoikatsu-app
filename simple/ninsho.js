/* 見やすい版: 認証保育所の候補(併願先)。園の名前・距離などは無料で全部。保育料と補助を引いた目安は有料(無料は最初の1園だけ)。
   認可に入れなかったときの預け先として、世田谷区内の東京都認証保育所を、家から近い順に出す。
   園のデータは区の資料「世田谷区の保育施設」(令和8年9月発行)の認証保育所のページから(下の SRC)。
   保育料は資料にある年齢の列だけ(多くは一番下と一番上の年齢)。資料にない年齢は、近い下の年齢の金額で目安を出す。
   補助の上限は区のページ(2026年11月25日更新)から。
   行の形: [地域, 名前, 住所, 位置を調べる住所, 電話, 定員, [何歳児から, 何歳児まで], 開所時間, 駅から,
           入園金, 標準の1日の時間, [[年齢から,年齢まで,月額],...], 一番長い契約, [[年齢から,年齢まで,月額],...]] */
(function(){
  'use strict';
  if(!window.HK) return;
  var esc = HK.esc || function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var ROWS = [["世田谷","ポポラー東京三軒茶屋園","太子堂3-37-1-D201","太子堂3-37-1","03-5431-7070",30,[0,5],"7:00〜20:00","三軒茶屋駅(田園都市線)から歩いて15分",11000,8,[[0,0,44860],[5,5,30040]],"13時間",[[0,0,62750],[5,5,49600]]],["世田谷","ねいろ保育園","弦巻4-7-15","弦巻4-7-15","03-5477-4747",19,[0,2],"7:30〜20:30","桜新町駅から歩いて8分",30000,8,[[0,1,65000],[2,2,65000]],"11時間",[[0,1,75000],[2,2,75000]]],["世田谷","ニチイキッズ三軒茶屋保育園","三軒茶屋1-2-21 アミックビル1・2階","三軒茶屋1-2-21","03-5779-9280",20,[0,2],"7:30〜20:30(月〜土)","三軒茶屋駅から歩いて9分",20000,8,[[0,0,60800],[2,2,54400]],"13時間",[[0,0,74800],[2,2,66000]]],["世田谷","ポピンズナーサリースクール三軒茶屋","野沢1-35-8 世田谷ティーズヒルA施設棟2階","野沢1-35-8","03-5481-2136",40,[0,5],"7:30〜20:30","三軒茶屋駅から歩いて9分",60000,8,[[0,0,72000],[5,5,69000]],"週6日13時間",[[0,0,106000],[5,5,103000]]],["世田谷","まなびの森保育園 駒沢プチ・クレイシュ","上馬4-2-5 上馬セントラル2階","上馬4-2-5","03-3410-4442",40,[0,5],"7:00〜20:00","駒沢大学駅から歩いて3分",17000,8,[[0,0,55000],[5,5,44000]],"週6日13時間",[[0,0,83700],[5,5,72700]]],["世田谷","リトルパルズ・アカデミー","三軒茶屋2-32-10 アダージョ三軒茶屋1階","三軒茶屋2-32-10","03-5432-9380",30,[0,2],"7:30〜20:30","三軒茶屋駅から歩いて7分",25000,8,[[0,0,65000],[1,2,61000]],"週6日10時間",[[0,0,90000],[1,2,84000]]],["世田谷","三茶こっこ保育園","太子堂1-12-40 グレート王寿ビル2階","太子堂1-12-40","03-5787-6250",29,[0,2],"7:30〜20:30","三軒茶屋駅から歩いて6分",30000,8,[[0,0,71200],[1,2,68700]],"13時間",[[0,0,125600],[1,2,120500]]],["世田谷","保育園夢未来桜新町園","弦巻3-9-9","弦巻3-9-9","03-6432-6345",40,[0,5],"7:30〜20:30","桜新町駅から歩いて6分",20000,8,[[0,0,68000],[1,2,63000],[3,5,55000]],"13時間",[[0,0,99000],[1,2,94000],[3,5,86000]]],["北沢","こもれび保育園東松原園","羽根木1-31-21 ドクターズプラザ羽根木1階","羽根木1-31-21","03-3328-0707",26,[0,2],"7:30〜20:30","東松原駅(井の頭線)から歩いて5分",0,8,[[0,0,70000],[1,2,70000]],"10時間",[[0,0,70000],[1,2,70000]]],["北沢","アスクバイリンガル保育園 明大前","松原1-50-15 ル・ポー松原2階","松原1-50-15","03-3324-4593",40,[0,5],"7:30〜20:30(月〜土)・8:00〜18:00(日・祝)","明大前駅から歩いて5分",30000,8,[[0,0,80000],[3,5,77000]],"10時間",[[0,0,80000],[3,5,77000]]],["北沢","ポピンズナーサリースクール経堂","赤堤3-32-5 メゾン香葉1階","赤堤3-32-5","03-5329-2177",32,[0,5],"7:30〜20:30","経堂駅から歩いて10分",60000,8,[[0,0,72000],[2,2,72000]],"13時間",[[0,0,106000],[2,2,106000]]],["玉川","ピノキオ幼児舎 上野毛園","上野毛1-9-14 メゾン田園1階","上野毛1-9-14","03-5758-7480",24,[0,5],"7:00〜21:00","上野毛駅から歩いて3分",10000,8,[[0,0,56000],[5,5,53000]],"週6日14時間",[[0,0,79000],[5,5,75000]]],["玉川","マミーズエンジェル奥沢保育園","奥沢3-44-2 1階","奥沢3-44-2","03-5754-8787",32,[0,5],"7:30〜22:00","奥沢駅から歩いて3分",21000,8,[[0,0,66800],[5,5,55700]],"13時間",[[0,0,71200],[5,5,59300]]],["玉川","こもれび保育園上野毛園","上野毛1-26-6 上野毛駅ビル2階","上野毛1-26-6","03-3701-8808",40,[0,5],"7:30〜20:30","上野毛駅の北口すぐ",0,8,[[0,2,70000],[3,5,55000]],"10時間",[[0,2,70000],[3,5,55000]]],["玉川","ベビールーム等々力","等々力1-19-9","等々力1-19-9","03-3702-4455",27,[0,5],"7:00〜20:00(月〜土)","等々力駅から歩いて8分",10000,8,[[0,0,64000],[2,5,48000]],"11時間",[[0,0,79000],[2,5,63000]]],["玉川","ナーサリールームベリーベアー用賀","用賀2-27-1 大東京ビル3階","用賀2-27-1","03-6382-7300",33,[0,5],"7:30〜21:30","用賀駅から歩いて5分",20000,8,[[0,0,64500],[5,5,59500]],"10時間",[[0,0,82500],[5,5,77500]]],["玉川","まなびの森保育園 用賀プチ・クレイシュ","用賀4-3-11 ハッピービルド2階","用賀4-3-11","03-3709-1222",30,[0,5],"7:00〜20:00","用賀駅から歩いて2分",17000,8,[[0,0,57000],[5,5,47000]],"週6日13時間",[[0,0,86000],[5,5,75000]]],["玉川","はじまりはじまりえんniko","玉川1-15-6-103 二子玉川ライズプラザモール","玉川1-15-6","03-5717-3369",37,[0,2],"7:30〜20:30(月〜土)","二子玉川駅から歩いて5分",50000,8,[[0,0,72500],[1,2,70800]],"13時間",[[0,0,92300],[1,2,89400]]],["玉川","ポピンズナーサリースクール二子玉川","玉川3-17-1 玉川高島屋SC西館1・2階","玉川3-17-1","03-5797-2100",40,[0,5],"7:30〜20:30","二子玉川駅から歩いて5分",60000,8,[[0,0,72000],[4,5,69000]],"週6日13時間",[[0,0,106000],[4,5,103000]]],["玉川","ポピンズナーサリースクール桜新町","桜新町2-8-1 世田谷目黒農協ビル4階","桜新町2-8-1","03-5426-2201",21,[0,5],"7:30〜20:30","桜新町駅から歩いて1分",60000,8,[[0,0,72000],[3,5,69000]],"週6日13時間",[[0,0,106000],[3,5,103000]]],["玉川","小学館アカデミーふたこたまがわ保育園","玉川3-34-2 リオ・ヴェルデ2階","玉川3-34-2","03-5797-5671",33,[0,2],"7:30〜22:00(月〜土)","二子玉川駅から歩いて7分",21000,8,[[0,0,77000],[1,1,75000]],"週6日13時間",[[0,0,109800],[1,1,107800]]],["玉川","ナーサリーさくらキッズ","新町3-21-3","新町3-21-3","03-3428-6474",30,[0,2],"7:00〜20:00","桜新町駅から歩いて2分",50000,8,[[0,0,73500],[1,1,70350],[2,2,52500]],"10時間",[[0,0,76650],[1,1,72450],[2,2,57750]]],["玉川","こもれび保育園用賀園","瀬田4-28-12 パラッシオ用賀1階","瀬田4-28-12","03-3700-0404",30,[0,3],"7:30〜20:30","用賀駅から歩いて10分",0,8,[[0,2,70000],[3,3,55000]],"週6日10時間",[[0,2,70000],[3,3,55000]]],["砧","木下の保育園 祖師谷","祖師谷1-5-20","祖師谷1-5-20","03-3789-7135",30,[0,2],"7:00〜20:00","祖師ヶ谷大蔵駅から歩いて3分",25000,8,[[0,0,63000],[2,2,63000]],"13時間",[[0,0,91000],[2,2,91000]]],["砧","木下の保育園 成城","成城6-5-34 成城コルティ3階","成城6-5-34","03-5490-7369",30,[0,2],"7:00〜20:00","成城学園前駅から歩いて1分",25000,8,[[0,0,63000],[2,2,63000]],"13時間",[[0,0,91000],[2,2,91000]]],["砧","エクレール保育園","船橋1-11-2","船橋1-11-2","03-3425-8287",40,[0,5],"7:15〜20:15","千歳船橋駅から歩いて2分",20000,8,[[0,0,70000],[5,5,70000]],"13時間",[[0,0,95000],[5,5,95000]]],["砧","世田谷喜多見雲母保育園","喜多見9-1-2 喜多見ル・ジュール103","喜多見9-1-2","03-5761-9101",30,[0,5],"7:00〜21:00","喜多見駅から歩いて1分",26000,9,[[0,2,62000],[3,5,57000]],"14時間",[[0,2,86000],[3,5,81000]]],["砧","砧南らる保育園","鎌田3-13-20 区立砧南中学校内","鎌田3-13-20","03-3417-1591",30,[0,2],"7:15〜20:30","二子玉川駅からバス10分(砧南中学校前で降りて歩いて1分)",0,8,[[0,0,62000],[2,2,60000]],"13時間",[[0,0,85000],[2,2,83000]]],["砧","世田谷祖師ヶ谷大蔵雲母保育園","砧8-6-25 ヒグチ栄ビル1・2階","砧8-6-25","03-3415-2602",60,[0,5],"7:30〜21:00","祖師ヶ谷大蔵駅から歩いて3分",26000,9,[[0,2,54000],[3,5,49000]],"13.5時間",[[0,2,95000],[3,5,90000]]],["烏山","ポピンズナーサリースクール千歳烏山","南烏山6-12-12 コーシャハイム千歳烏山12号棟2階","南烏山6-12-12","03-5315-3071",40,[0,5],"7:30〜21:00(月〜土)","千歳烏山駅から歩いて5分",60000,6,[[0,0,58100],[5,5,53000]],"13時間",[[0,0,102900],[5,5,95700]]]];
  var SRC = [
    ['世田谷区「世田谷区の保育施設」(令和8年9月発行)認証保育所のページ', 'https://www.city.setagaya.lg.jp/documents/1415/setagayakunohoikushisetsu10.pdf'],
    ['世田谷区「認証保育所等の保育料の補助」(2026年11月25日更新)', 'https://www.city.setagaya.lg.jp/01044/1509.html']
  ];
  var CHECKED = '2026年12月30日';
  /* 区の補助の上限(月額)。認定 = 保育の必要性の認定 */
  var CAP = {yes:[80000, 77000], no:[52000, 40000]};
  var K = 'hoikatsu-simple-ninsho-v1', GK = 'hoikatsu-simple-ninsho-geo-v1', R_KEY = 'hoikatsu-improved-route-v1';
  function g(k, d){ try{ var s = localStorage.getItem(k); return s === null ? d : JSON.parse(s); }catch(e){ return d; } }
  function p(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
  var st = g(K, {}) || {}; if(st.nin === undefined) st.nin = true;
  var geo = g(GK, {}) || {}, org = null, orgSt = '', busy = false, shown = 10;
  var addrText = ((g(R_KEY, {}) || {}).home || '');
  function prem(){ return window.HK_PREMIUM !== false; }
  function cls(){ var c = HK.cls ? +HK.cls() : 1; return isNaN(c) ? 1 : c; }
  var CR = '<span aria-hidden="true">👑</span>';
  function yen(n){ return n.toLocaleString('ja-JP') + '円'; }
  function ageL(a, b){ return a === b ? a + '歳児' : a + '〜' + b + '歳児'; }
  /* その年齢の月額。資料にない年齢は、その下でいちばん近い年齢の金額(多くは高め)で目安にする */
  function fee(list, c){
    var hit = null, low = null;
    list.forEach(function(x){ if(c >= x[0] && c <= x[1]) hit = x; if(x[0] <= c && (!low || x[0] > low[0])) low = x; });
    if(hit) return {v:hit[2], exact:true};
    if(low) return {v:low[2], exact:false};
    return {v:list[0][2], exact:false};
  }
  function cap(c){ return CAP[st.nin ? 'yes' : 'no'][c >= 3 ? 1 : 0]; }
  function after(v, c){ return Math.max(0, v - cap(c)); }

  function hav(a, b){ var R = 6371, r = Math.PI / 180, dl = (b[0] - a[0]) * r, dn = (b[1] - a[1]) * r, x = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dn / 2) * Math.sin(dn / 2); return 2 * R * Math.asin(Math.sqrt(x)); }
  function dist(r){ var c = geo[r[3]]; return (org && c) ? hav(org.p, c) : null; }
  function dFmt(d){ var t = d < 0.1 ? '100m以内' : d < 1 ? '約' + Math.round(d * 10) * 100 + 'm' : '約' + d.toFixed(1) + 'km'; return '直線で' + t + '(歩いて約' + Math.max(1, Math.round(d * 1.25 * 1000 / 80)) + '分の目安)'; }
  function norm(t){
    t = t.trim().replace(/[０-９]/g, function(c){ return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); }).replace(/[−－‐―ー](?=\d)/g, '-').replace(/\s+/g, '');
    if(!/[区市]/.test(t)) t = '世田谷区' + t;
    if(t.indexOf('東京都') !== 0) t = '東京都' + t;
    return t;
  }
  function gsi(q){
    return fetch('https://msearch.gsi.go.jp/address-search/AddressSearch?q=' + encodeURIComponent(q)).then(function(r){ if(!r.ok) throw new Error('x'); return r.json(); }).then(function(a){
      var f = a && a[0]; if(!f || !f.geometry || !f.geometry.coordinates) return null; var c = f.geometry.coordinates; return [c[1], c[0]];
    });
  }
  /* 園の場所を調べる(1回だけ。結果はこのスマホに残す) */
  function geoAll(done){
    var list = ROWS.map(function(r){ return r[3]; }).filter(function(a){ return geo[a] === undefined; });
    var i = 0, fin = 0, errs = 0, stop = false, total = list.length;
    if(!total){ done(true); return; }
    function next(){
      if(stop) return;
      if(i >= total){ if(fin >= total){ p(GK, geo); done(true); } return; }
      var a = list[i++];
      gsi('東京都世田谷区' + a).then(function(c){ geo[a] = c || 0; }, function(){ errs++; if(errs >= 4 && !stop){ stop = true; p(GK, geo); done(false); } })
        .then(function(){ fin++; if(!stop){ setSt('園の場所を調べています…(' + fin + '/' + total + ')'); next(); } });
    }
    for(var k = 0; k < 5; k++) next();
  }
  function setSt(t){ orgSt = t; var e = document.getElementById('nsSt'); if(e) e.textContent = t; }
  function useOrg(label, pt){
    org = {label:label, p:pt}; setSt('園の場所を調べています…');
    geoAll(function(ok){ busy = false; orgSt = ok ? '「' + label + '」から近い順に並べています。' : '園の場所を調べられませんでした。電波のよいところで、もう一度どうぞ。'; shown = 10; render(); });
  }

  var css = document.createElement('style');
  css.textContent = ''
    + '#nsView{position:fixed;inset:0;z-index:9001;background:var(--bg,#eef7fb);overflow-y:auto;-webkit-overflow-scrolling:touch}'
    + '#nsView[hidden]{display:none}'
    + '.ns-top{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:8px;padding:10px 12px;background:var(--surface,#fff);border-bottom:1px solid var(--line,#d6e6ee)}'
    + '.ns-top button{min-height:40px;padding:6px 12px;border-radius:12px;font-weight:700}.ns-top b{font-size:16px}'
    + '.ns-in{max-width:640px;margin:0 auto;padding:12px 12px 40px}'
    + '.ns-card{background:var(--surface,#fff);border:1px solid var(--line,#d6e6ee);border-radius:16px;padding:14px;margin:0 0 12px;box-shadow:var(--shadow,none)}'
    + '.ns-card h3{margin:0 0 8px;font-size:16.5px;line-height:1.45;color:var(--fg,#1f3340)}'
    + '.ns-hero{background:linear-gradient(135deg,#e6f6ef,#e3f0fb);border:1.5px solid #bfe0d4;color:#12352b}'
    + '.ns-hero b{display:block;font-size:18px;line-height:1.45}.ns-hero small{display:block;margin-top:4px;font-size:13px;color:#2f5a4c}'
    + '.ns-key{margin:10px 0 0;padding:10px 12px;border-radius:12px;background:#fff;font-size:14px;line-height:1.7;color:#1f3340}'
    + '.ns-key li{margin:0 0 4px}.ns-key ul{margin:0;padding-left:1.2em}'
    + '.ns-near input{flex:1;min-width:0;min-height:44px}.ns-near .r{display:flex;gap:6px;margin-top:6px}.ns-near button{min-height:42px;padding:0 12px;font-size:14px;white-space:nowrap;border-radius:14px}'
    + '.ns-hint{font-size:12px;color:var(--muted,#5a7080);line-height:1.6;margin:6px 0 0}'
    + '.ns-st{font-size:13px;line-height:1.6;margin:6px 0 0;font-weight:700;color:var(--accent,#0f8a7a)}'
    + '.ns-sel{display:flex;gap:8px;align-items:center;margin:10px 0 0;font-size:14px}.ns-sel select{flex:1;min-height:42px}'
    + '.ns-sw{display:flex;gap:8px;align-items:flex-start;margin:10px 0 0;font-size:13.5px;line-height:1.55}.ns-sw input{flex:none;width:22px;height:22px;margin-top:1px}'
    + '.ns-g{padding:12px 0;border-top:1px solid var(--line,#d6e6ee)}.ns-g:first-of-type{border-top:0}'
    + '.ns-g .nm{font-weight:800;font-size:15.5px;line-height:1.45}.ns-g .sub{display:block;font-size:12.5px;color:var(--muted,#5a7080);line-height:1.55}'
    + '.ns-g .dist{display:block;font-size:13px;font-weight:700;margin-top:2px}'
    + '.ns-tag{display:inline-block;margin:4px 4px 0 0;padding:1px 8px;border-radius:99px;font-size:11.5px;font-weight:800;background:var(--accent-soft,#dff4ee);color:var(--accent,#0f8a7a)}'
    + '.ns-fee{display:grid;grid-template-columns:1fr auto;gap:2px 10px;margin:8px 0 0;padding:9px 11px;border-radius:12px;background:var(--field,#f5fafc);font-size:13.5px;line-height:1.5}'
    + '.ns-fee b{text-align:right}.ns-fee .net{color:#1d7a3a}.ns-fee .net b{font-size:15.5px}.ns-fee small{grid-column:1/-1;font-size:11.5px;color:var(--muted,#5a7080)}'
    + '.ns-act{display:flex;gap:8px;margin-top:8px}.ns-act a{flex:1;text-align:center;margin:0;padding:7px 10px;border-radius:12px;font-size:13.5px}'
    + '.ns-lock{position:relative;margin-top:4px}.ns-blur{filter:blur(4px);user-select:none;-webkit-user-select:none;pointer-events:none}'
    + '.ns-pin{position:absolute;z-index:1;left:50%;top:30%;transform:translate(-50%,-50%);padding:6px 14px;border-radius:999px;background:rgba(255,255,255,.94);border:1.5px solid #f0d9ae;font-size:13.5px;font-weight:800;color:#6b4a00;white-space:nowrap}'
    + '.ns-lk{text-align:center;margin-top:8px}.ns-lk b{display:block;font-size:14.5px;color:#6b4a00;line-height:1.5}.ns-lk small{display:block;font-size:12.5px;color:var(--muted,#5a7080)}.ns-lk button{width:100%;margin-top:8px}'
    + '.ns-more{width:100%;margin-top:8px}'
    + '.ns-flock{position:relative;cursor:pointer}.ns-flock .ns-pin{top:50%}'
    + '.ns-src{font-size:12px;color:var(--muted,#5a7080);line-height:1.6;margin:10px 0 0}.ns-src a{color:inherit}'
    + '.ns-note{font-size:13px;line-height:1.6;padding:9px 11px;border-radius:10px;background:var(--note,#fff1c9);color:var(--note-fg,#6a4a00);margin:0 0 10px}'
    + '.ns-steps{margin:0;padding-left:1.3em;font-size:14px;line-height:1.7}.ns-steps li{margin:0 0 6px}';
  document.head.appendChild(css);

  function list(){
    var c = cls(), out = [];
    ROWS.forEach(function(r){
      if(c < r[6][0] || c > r[6][1]) return;
      if(st.reg && r[0] !== st.reg) return;
      out.push({r:r, d:dist(r)});
    });
    if(org) out.sort(function(a, b){ return (a.d === null ? 1e9 : a.d) - (b.d === null ? 1e9 : b.d); });
    return out;
  }
  function row(x, full){
    var r = x.r, c = cls(), s = fee(r[11], c), l = fee(r[13], c);
    var h = '<div class="ns-g"><span class="nm">' + esc(r[1]) + '</span>'
      + '<span class="sub">' + esc(r[0]) + '地域 ・ ' + esc(r[2]) + '</span>'
      + (org ? '<span class="dist">📏 ' + (x.d === null ? '位置を調べられませんでした' : esc(dFmt(x.d))) + '</span>' : '')
      + '<span class="sub">🚉 ' + esc(r[8]) + '</span>'
      + '<span class="sub">🕖 ' + esc(r[7]) + '</span>'
      + '<span class="ns-tag">' + ageL(r[6][0], r[6][1]) + '</span><span class="ns-tag">定員 ' + r[5] + '人</span><span class="ns-tag">入園金 ' + (r[9] ? yen(r[9]) : 'なし') + '</span>';
    if(full === 'lock'){
      h += '<div class="ns-flock" data-ns="paid" role="button" tabindex="0"><div class="ns-fee ns-blur" aria-hidden="true"><span>' + c + '歳児・1日8時間・週5日</span><b>00,000円/月</b><span>区の補助の上限を引くと</span><b>0円/月</b><span>いちばん長い契約</span><b>00,000円/月</b><span>区の補助の上限を引くと</span><b>0,000円/月</b></div><span class="ns-pin">🔒 保育料は有料プラン</span></div>';
    } else if(full){
      h += '<div class="ns-fee"><span>' + c + '歳児・1日' + r[10] + '時間・週5日</span><b>' + yen(s.v) + '/月</b>'
        + '<span class="net">区の補助の上限を引くと</span><b class="net">' + yen(after(s.v, c)) + '/月</b>'
        + '<span>いちばん長い契約(' + esc(r[12]) + ')</span><b>' + yen(l.v) + '/月</b>'
        + '<span class="net">区の補助の上限を引くと</span><b class="net">' + yen(after(l.v, c)) + '/月</b>'
        + '<small>' + (s.exact ? '' : '資料に' + c + '歳児の金額がないため、近い年齢の金額で出しています。') + '補助は上限' + yen(cap(c)) + '(' + (st.nin ? '保育の必要性の認定あり' : '認定なし') + ')で計算した目安です。入園金・食事・教材費などは別です。</small></div>';
    }
    if(full){
      h += '<div class="ns-act"><a class="btnlike" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('世田谷区' + r[2] + ' ' + r[1]) + '" target="_blank" rel="noopener">🗺️ 地図</a><a class="btnlike" href="tel:' + r[4].replace(/[^0-9]/g, '') + '">📞 ' + esc(r[4]) + '</a></div>';
    }
    return h + '</div>';
  }
  var view = document.createElement('div'); view.id = 'nsView'; view.hidden = true; view.setAttribute('role', 'dialog'); view.setAttribute('aria-label', '認証保育所を探す');
  document.body.appendChild(view);

  function render(){
    var P = prem(), c = cls(), L = list();
    var h = '<div class="ns-top"><button type="button" data-ns="close">‹ もどる</button><b>認証保育所を探す</b></div><div class="ns-in">';
    h += '<section class="ns-card ns-hero"><b>認可に入れなかったときの、もうひとつの預け先</b><small>東京都の認証保育所・世田谷区内の' + ROWS.length + '園</small>'
      + '<div class="ns-key"><ul>'
      + '<li>東京都が認めた保育施設です。1日13時間以上開いています。</li>'
      + '<li>区の選考ではなく、<b style="display:inline">園と直接</b>申し込み・契約します。空きは園に問い合わせます。</li>'
      + '<li>保育料は園ごとに決まっていますが、<b style="display:inline">区の補助</b>で、0〜2歳児は月80,000円まで戻ります(保育の必要性の認定がある場合)。</li>'
      + '</ul></div></section>';

    /* 近い順 */
    h += '<section class="ns-card ns-near"><h3>📍 家から近い順に並べる</h3>'
      + '<div style="display:flex;gap:6px"><input id="nsAddr" type="search" placeholder="住所(例: 桜新町1-1-1)" value="' + esc(addrText) + '" autocomplete="street-address"><button type="button" class="primary" data-ns="go">近い順</button></div>'
      + '<div class="r"><button type="button" data-ns="gps" style="flex:1">📍 いまいる場所から</button>' + (org ? '<button type="button" data-ns="off">解除</button>' : '') + '</div>'
      + '<p class="ns-st" id="nsSt" role="status">' + esc(orgSt) + '</p>'
      + '<p class="ns-hint">入力した住所は、場所を調べるために、国土地理院の地図検索に送られます。保存はしません。距離は直線の目安です。</p>'
      + '<div class="ns-sel"><label for="nsReg">地域</label><select id="nsReg"><option value="">すべての地域</option>'
      + ['世田谷', '北沢', '玉川', '砧', '烏山'].map(function(a){ return '<option value="' + a + '"' + (a === st.reg ? ' selected' : '') + '>' + a + '</option>'; }).join('') + '</select></div>'
      + '<label class="ns-sw"><input type="checkbox" id="nsNin"' + (st.nin ? ' checked' : '') + '><span>保育の必要性の認定を受けている(受ける予定)<br><small style="color:var(--muted,#5a7080)">補助の上限が変わります。認可保育園に申し込んだ人も、補助には区への申請が別に必要です。</small></span></label>'
      + '</section>';

    /* 園の一覧 */
    h += '<section class="ns-card"><h3>🏫 ' + c + '歳児クラスを預けられる園</h3>'
      + '<p class="ns-src" style="margin:0 0 6px">クラスは「園を探す」で選んだものと同じです。' + (org ? '' : '住所を入れると、近い順に並びます。いまは区の資料の順です。') + '</p>';
    if(!L.length) h += '<p>この条件の園は、ありませんでした。</p>';
    else if(P){
      h += '<p style="margin:0 0 4px;font-size:13.5px"><b>' + L.length + '園</b>あります</p>' + L.slice(0, shown).map(function(x){ return row(x, true); }).join('');
      if(L.length > shown) h += '<button type="button" class="ns-more" data-ns="more">もっと見る(のこり' + (L.length - shown) + '園)</button>';
    } else {
      h += '<p style="margin:0 0 4px;font-size:13.5px"><b>' + L.length + '園</b>あります</p>'
        + L.slice(0, shown).map(function(x, i){ return row(x, i === 0 ? true : 'lock'); }).join('');
      if(L.length > shown) h += '<button type="button" class="ns-more" data-ns="more">もっと見る(のこり' + (L.length - shown) + '園)</button>';
      if(L.length > 1) h += '<div class="ns-lk"><b>' + CR + ' 2園目からの保育料と、補助を引いた目安は、有料プランで見られます</b><small>園の名前・場所・時間・電話は、無料ですべて見られます</small><button type="button" class="primary" data-ns="paid">有料プランを見る</button></div>';
    }
    h += '</section>';

    /* 補助と申し込みの流れ */
    h += '<section class="ns-card"><h3>💴 区の補助(保育料の負担を軽くする)</h3>'
      + '<div class="ns-fee" style="margin:0"><span>0〜2歳児・認定あり</span><b>上限 80,000円/月</b><span>0〜2歳児・認定なし</span><b>上限 52,000円/月</b><span>3〜5歳児・認定あり</span><b>上限 77,000円/月</b><span>3〜5歳児・認定なし</span><b>上限 40,000円/月</b>'
      + '<small>保育料より多くは出ません。3〜5歳児は、食事の材料費に最大3,000円が足されることがあります。</small></div>'
      + '<ul class="ns-steps" style="margin-top:10px">'
      + '<li>月48時間以上の契約で、毎月1日に世田谷区に住んでいることなどが条件です。認可保育園や幼稚園に通っていると対象外です。</li>'
      + '<li>保育料はいったん園に払い、区の審査のあと、3か月ごとに口座に振り込まれます。</li>'
      + '<li>申請の書類や番号は、園から配られます。申請が遅れると、補助が減ったり出なかったりします。</li>'
      + '<li>問い合わせ: 幼保補助金事務センター <a href="tel:0364534990">03-6453-4990</a>(平日8:30〜17:00)</li>'
      + '</ul></section>';
    h += '<section class="ns-card"><h3>✅ 認可と並行して進めるとき</h3><ol class="ns-steps">'
      + '<li>近い園に電話して、来年4月からの空きと見学の日を聞きます。</li>'
      + '<li>見学して、入園金・食事代・延長料金などをたずねます。</li>'
      + '<li>契約の時期と、認可で内定したときの取り消しの決まりを、契約の前に確かめます。</li>'
      + '<li>認可の二次選考の申込みは、そのまま続けられます。</li>'
      + '</ol></section>';

    h += '<p class="ns-src">出典: ' + SRC.map(function(s){ return '<a href="' + s[1] + '" target="_blank" rel="noopener">' + esc(s[0]) + '</a>'; }).join(' / ') + '。確認日 ' + CHECKED + '。保育料・定員・時間は変わることがあります。申し込む前に、園と区で確かめてください。</p>';
    h += '</div>';
    view.innerHTML = h;
  }

  function open(){ shown = 10; render(); view.hidden = false; view.scrollTop = 0; document.documentElement.style.overflow = 'hidden'; }
  function close(){ view.hidden = true; document.documentElement.style.overflow = ''; }
  window.HKNINSHO = {open: open, close: close};
  window.addEventListener('popstate', function(){ if(!view.hidden) close(); });
  view.addEventListener('input', function(e){ if(e.target.id === 'nsAddr') addrText = e.target.value; });
  view.addEventListener('change', function(e){
    var t = e.target;
    if(t.id === 'nsReg'){ st.reg = t.value; p(K, st); shown = 10; render(); }
    else if(t.id === 'nsNin'){ st.nin = t.checked; p(K, st); render(); }
  });
  view.addEventListener('keydown', function(e){ if(e.target.classList && e.target.classList.contains('ns-flock') && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); e.target.click(); return; } if(e.target.id === 'nsAddr' && e.key === 'Enter'){ e.preventDefault(); var b = view.querySelector('[data-ns="go"]'); if(b) b.click(); } });
  view.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-ns]'); if(!b) return;
    var a = b.getAttribute('data-ns');
    if(a === 'close'){ close(); return; }
    if(a === 'more'){ shown += 20; render(); return; }
    if(a === 'off'){ org = null; orgSt = ''; render(); return; }
    if(a === 'go'){
      if(busy) return;
      var t = addrText.trim(); if(!t){ setSt('住所を入れてください。'); return; }
      busy = true; setSt('住所を調べています…');
      gsi(norm(t)).then(function(pt){ if(!pt){ busy = false; setSt('この住所が見つかりませんでした。町名と番地(例: 桜新町1-1-1)で入れてみてください。'); return; } useOrg(t, pt); })
        .catch(function(){ busy = false; setSt('通信できませんでした。電波のよいところで、もう一度どうぞ。'); });
      return;
    }
    if(a === 'gps'){
      if(busy) return;
      if(!navigator.geolocation){ setSt('このスマホでは、現在地を使えません。住所を入れてください。'); return; }
      busy = true; setSt('現在地を調べています…(許可の画面が出たら「許可」を押してください)');
      navigator.geolocation.getCurrentPosition(function(pos){ useOrg('いまいる場所', [pos.coords.latitude, pos.coords.longitude]); }, function(){ busy = false; setSt('現在地を取れませんでした。住所を入れてください。'); }, {timeout: 12000, maximumAge: 60000});
      return;
    }
    if(a === 'paid'){ close(); var s = [].slice.call(document.querySelectorAll('nav button,nav a')).filter(function(x){ return /設定/.test(x.textContent); })[0]; if(s) s.click(); setTimeout(function(){ var q = document.querySelector('.ux-subnav [data-target="tabPaid"]'); if(q) q.click(); }, 80); }
  });

  /* 入口: トップの「そのほか」(二次募集ガイドのすぐ下) */
  function entry(){
    var r = document.querySelector('#uxHome .ux-roadmap');
    if(r && !document.getElementById('nsRm')){
      var b = document.createElement('button'); b.type = 'button'; b.id = 'nsRm'; b.className = 'rm-azuke rm-ninsho';
      b.innerHTML = '<b aria-hidden="true">＋</b><em class="rm-ill" aria-hidden="true" style="font-style:normal;font-size:26px;display:grid;place-items:center">🏠</em><span><strong>認証保育所を探す</strong><small>認可に入れなかったときの預け先を、近い順に</small></span><span class="sp-pill">👑 一部有料</span><i aria-hidden="true">›</i>';
      b.addEventListener('click', function(e){ e.preventDefault(); e.stopPropagation(); open(); });
      var nj = document.getElementById('njRm'), sc = r.querySelector('.rm-sched');
      if(nj) nj.after(b); else if(sc) sc.after(b); else r.appendChild(b);
    }
  }
  var tm; new MutationObserver(function(){ clearTimeout(tm); tm = setTimeout(entry, 160); }).observe(document.body, {childList:true, subtree:true});
  entry(); setTimeout(entry, 800);
  try{ if(/[?&]ninsho=1/.test(location.search)) setTimeout(open, 950); }catch(e){}
})();
