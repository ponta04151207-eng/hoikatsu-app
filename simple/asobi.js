/* 見やすい版: 子どもの遊び場さがし(サンプル)。世田谷区の児童館とおでかけひろば(どちらも屋内・無料)を、家から近い順に出す。
   ぜんぶ無料で見られる(保活が終わったあとも開いてもらう入り口)。
   データは区の公式ページから(下の SRC)。開館日・時間は変わるので、施設ごとに区のページへのリンクをつける。
   児童館の「この日は開いている?」は、区のページにある共通の決まり(下の jOpen)から出す目安。
   児童館の行: [地域, 名前, 住所, 電話, 交通, 乳幼児のひろば(短く), 区のページ, 印]  印: t = 祝日の振替の火曜も開く / o = 奥沢(休みがちがう)
   ひろばの行: [地域, 名前, 住所, 電話, 区のページ, 印]  印: n = 開設予定 */
(function(){
  'use strict';
  if(!window.HK) return;
  var esc = HK.esc || function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var U = 'https://www.city.setagaya.lg.jp/';
  var JIDO = [
    ['世田谷','プレスポ池尻児童館','池尻2-3-11','03-3422-0411','池尻大橋駅から歩いて7分','0〜1歳ごろ 火・1〜2歳ごろ 水(10:30〜11:30)。行事のない日も親子で遊べます','03061/8959.html',''],
    ['世田谷','若林児童館','若林5-18-13','03-3412-6413','若林駅(世田谷線)から歩いて8分','0〜1歳 火・1〜2歳 水(10:30〜11:30)、乳幼児 金(10:30〜12:00)','03062/8960.html','t'],
    ['世田谷','弦巻児童館','弦巻1-26-11 2階','03-3426-9626','世田谷駅・桜新町駅から歩いて15分','0〜1歳の部屋はいつでも使えます。0歳〜 火・1〜2歳 水(10:30〜11:30)','03063/8964.html',''],
    ['世田谷','野沢児童館','野沢1-8-14','03-3418-5578','バス「野沢銀座」から歩いて5分','0歳 火・1〜2歳 水・乳幼児 金(10:30〜11:30)','03064/8961.html',''],
    ['世田谷','上町児童館','世田谷2-30-16','03-3429-8275','上町駅(世田谷線)から歩いて4分','0〜1歳 水・1〜2歳 火(10:30〜11:30)、乳幼児 金(10:00〜12:00)','03065/8962.html',''],
    ['世田谷','桜丘児童館','桜丘5-14-1 桜丘区民センター1階','03-3439-0641','千歳船橋駅から歩いて7分','0〜1歳 火・1〜2歳 水(10:30〜11:30)、乳幼児 金(10:00〜11:30)','03066/8963.html',''],
    ['北沢','プレスポ代田児童館','代田6-34-13','03-3469-6095','新代田駅から歩いて1分','歩きはじめ〜 火・0歳〜歩きはじめ 水(10:30〜11:30)','03067/8967.html',''],
    ['北沢','松沢児童館','赤堤4-37-14','03-3328-9266','下高井戸駅から歩いて3分','0歳 火・1歳〜 木・乳幼児 金(10:30〜11:30)','03068/8966.html',''],
    ['北沢','代田南児童館','代田1-13-14','03-3419-7192','若林駅から歩いて11分','1〜2歳 火・0〜1歳 水・未就学児 金(10:30〜11:30)','03069/8965.html','t'],
    ['玉川','等々力児童館','等々力3-25-16','03-3703-3506','等々力駅から歩いて7分','0歳 火・1〜2歳 水・0歳〜就学前 金(10:30〜11:30が基本)','03070/8975.html',''],
    ['玉川','プレスポ玉川台児童館','玉川台1-6-15','03-3709-4163','用賀駅から歩いて5分','0歳 水・1〜2歳 金(10:30〜11:30)、乳幼児 土(10:30〜12:00)','03071/8973.html',''],
    ['玉川','森の児童館','上野毛4-29-18','03-3704-4917','上野毛駅から歩いて15分','0歳 火・1〜4歳 金(10:30〜11:30)','03072/8969.html',''],
    ['玉川','深沢児童館','深沢4-33-11 深沢区民センター2階','03-3705-4123','バス「深沢不動前」から歩いて3分','0歳〜 火・0歳 水・1〜3歳 木(10:30〜11:30)','03073/8970.html','t'],
    ['玉川','上用賀児童館','上用賀4-14-3-101','03-3426-2196','用賀駅から歩いて16分','1歳〜 火・0〜1歳 水(10:30〜11:30)、第3日曜も(0〜2歳くらい)','03074/8971.html',''],
    ['玉川','新町児童館','新町2-23-4 1階','03-3426-3314','桜新町駅から歩いて5分','1〜2歳 火・0〜1歳 水・0歳〜就学前 金(長い休みの間はお休み)','03075/8972.html',''],
    ['玉川','奥沢子育て児童ひろば','奥沢4-8-14','03-3720-6331','奥沢駅から歩いて8分','未就学児の親子のひろば。いまは仮の建物で開いています','03070/8974.html','o'],
    ['砧','船橋児童館','船橋5-17-28','03-3303-1876','千歳船橋駅から歩いて15分','0歳 火・1歳〜 水(10:30〜11:30)、月1回 土曜も','03076/8979.html',''],
    ['砧','プレスポ喜多見児童館','喜多見2-10-40','03-3417-9151','バス「喜多見住宅」から歩いて2分','0〜1歳 水・1〜3歳 木','03077/8976.html',''],
    ['砧','成城さくら児童館','成城3-18-23','03-3417-9411','成城学園前駅から歩いて15分','0・1歳 火(10:30〜11:30)・1歳〜 金(10:30〜12:00)','03078/18696.html',''],
    ['砧','山野児童館','砧4-1-7','03-3417-8217','祖師ヶ谷大蔵駅から歩いて15分','0〜2歳ごろ 月3回ほどの火曜(10:30〜11:30)','03079/15755.html','t'],
    ['砧','祖師谷児童館','祖師谷4-28-6-101','03-3789-5633','祖師ヶ谷大蔵駅から歩いて15分','1・2歳 火・0歳 水・乳幼児 金(10:30〜11:30)','03080/8981.html',''],
    ['砧','鎌田児童館','鎌田3-35-1 鎌田区民センター2階','03-3709-6911','バス「鎌田」から歩いて5分','0・1歳 火・1歳〜 水(10:30〜11:30)','03081/8980.html',''],
    ['烏山','烏山児童館','南烏山4-26-3','03-3309-3003','千歳烏山駅から歩いて8分','0歳 火(10:30〜11:30)、1歳〜 水・土(月4回)','03082/8983.html','t'],
    ['烏山','上北沢児童館','上北沢3-8-9','03-3290-3700','上北沢駅から歩いて3分','0歳〜 火・歩きはじめ〜2歳 木(10:30〜11:30)、0歳〜 金・日(10:00〜11:30)','03083/8984.html',''],
    ['烏山','上祖師谷ぱる児童館','上祖師谷4-5-6','03-3789-3131','バス「祖師谷国際交流会館」から歩いて1分','0歳 火・1歳ごろ 水(10:30〜11:30)','03084/8982.html',''],
    ['烏山','プレスポ粕谷児童館','粕谷4-13-6 粕谷区民センター','03-3305-7171','千歳烏山駅から歩いて10分','0歳 水・1歳〜 火(10:30〜11:30)、1歳〜 金(9:30〜11:30)','03085/8985.html','']
  ];
  var HIRO = [
    ['世田谷','おでかけひろば どんぐり','若林5-27-18 世田谷保育園内','03-3414-2005','03005/1224.html',''],
    ['世田谷','子育てステーション世田谷','下馬2-37-15 昭和女子大学S-B棟1階','03-6450-9577','02413/1296.html',''],
    ['世田谷','おでかけひろばULALA','桜3-13-4','03-6876-7129','02413/1225.html',''],
    ['世田谷','生活クラブ子育て広場ぶらんこ','宮坂3-13-13 生活クラブ館2階','03-5426-5214','02413/1226.html',''],
    ['世田谷','おでかけひろば ぶれす','宮坂3-15-15 子ども・子育て総合センター1階','03-5799-4265','02413/11231.html',''],
    ['世田谷','おでかけひろば 三宿','三宿2-18-6','070-5079-2186','02413/1227.html',''],
    ['世田谷','Hotto Cafe つきの木ひろば','上馬4-1-3 東急上馬ビル2階','03-5432-9533','02413/1228.html',''],
    ['世田谷','のざわテットーひろば','野沢3-14-22','03-3418-9950','02413/1229.html',''],
    ['世田谷','ひょっこりひろば','下馬3-10-7 マコハウス1階','03-6413-8220','02413/1231.html',''],
    ['世田谷','おでかけひろばOhana','世田谷2-12-5','03-6432-6832','02413/19793.html',''],
    ['世田谷','おでかけひろば上馬','上馬5-18-12','080-7321-1812','02413/28700.html',''],
    ['北沢','守山保育園おでかけひろば まもりん','代田6-21-5 守山保育園内','03-3460-5255','03086/1232.html',''],
    ['北沢','子育てステーション梅丘','松原6-41-7','03-6379-0957','02413/1298.html',''],
    ['北沢','おでかけひろば cobaco','代田1-17-3','03-6876-8584','02413/1233.html',''],
    ['北沢','おでかけひろば＠あみーご','松原4-17-15','03-3328-4411','02413/1234.html',''],
    ['北沢','おでかけひろば ぼっこ','北沢2-22-1 2階','080-5555-1052','02413/1235.html',''],
    ['北沢','そらまめハウス','代田4-38-52 羽根木公園プレーパーク内','070-1559-2321','02413/1236.html',''],
    ['北沢','おでかけひろば 一空(いっくう)','代沢4-44-8','03-6676-3014','02413/1237.html',''],
    ['玉川','おでかけひろば はぁと','等々力4-19-18 等々力中央保育園内','03-3705-2220','03036/1238.html',''],
    ['玉川','おでかけひろば ひまわり','玉川4-16-6 区立玉川保育園内','03-5717-6927','02243/1239.html',''],
    ['玉川','子育てステーション桜新町','桜新町2-8-1 世田谷目黒農協本店ビル1階','03-5426-2203','02413/1299.html',''],
    ['玉川','ふかさわおでかけひろばワークスペースプラス','深沢4-2-21 1階','03-6879-0804','02413/1240.html',''],
    ['玉川','おでかけひろば まーぶる','瀬田2-25-10','03-6338-2823','02413/1241.html',''],
    ['玉川','ぐるりんの森','上用賀1-13-10','080-7151-3464','02413/1242.html',''],
    ['玉川','玉堤一丁目おでかけひろば','玉堤1-8-5','03-3704-5583','02413/1243.html',''],
    ['玉川','かみのげおでかけひろば','上野毛1-27-5 清水ビル2階','03-6809-7478','02413/1244.html',''],
    ['玉川','おでかけひろば すぷーん','深沢2-15-3','03-6876-7721','02413/1245.html',''],
    ['玉川','おでかけひろば おりーぶ','奥沢2-30-19','03-6421-4085','02413/1246.html',''],
    ['玉川','おでかけひろばCIRCUS','駒沢5-2-7','03-3702-5380','02413/1247.html',''],
    ['玉川','おでかけひろば 一本の樹','深沢5-3-11','070-9163-6656','02413/28296.html',''],
    ['玉川','おでかけひろば みかんのわ','玉川1-2-3','03-3700-0680','02413/28297.html',''],
    ['玉川','おでかけひろば ほっこり','中町5-20-17','070-6447-1539','02413/31277.html',''],
    ['砧','おでかけひろば にじ','船橋6-25-1 希望丘複合施設内','03-3303-8515','03042/1248.html',''],
    ['砧','子育てステーション成城','成城6-5-34 成城コルティ3階','03-5490-7269','02413/1295.html',''],
    ['砧','おでかけひろば cotton','祖師谷1-12-10','03-6411-9043','02413/1249.html',''],
    ['砧','きぬたまの家(うち)','鎌田1-19-1 101号室','03-6447-9931','02413/1250.html',''],
    ['砧','おでかけひろば FUKU＊fuku','喜多見9-14-15','03-5761-9748','02413/1251.html',''],
    ['砧','おでかけひろば クスクス','喜多見4-33-26','03-6770-8394','02413/1252.html',''],
    ['砧','すこやか広場','船橋1-30-9 子どもの生活研究所内','03-3426-2323','02413/1253.html',''],
    ['砧','みずき広場','祖師谷6-33-5 世田谷つくしんぼ保育園内','03-5384-5800','02413/1254.html',''],
    ['砧','けやき広場','成城8-27-17 成城つくしんぼ保育園内','03-5490-2100','02413/1255.html',''],
    ['砧','おでかけひろば ゆるり','大蔵5-10-22','070-4713-0205','02413/10725.html',''],
    ['砧','うさぎの縁がわ','砧3-33-6','03-3416-3930','02413/10726.html',''],
    ['砧','おでかけひろば プレイス','大蔵1-8-18 エスト大蔵101','03-6411-0832','02413/19617.html',''],
    ['烏山','子育てステーション烏山','南烏山5-17-5','03-5384-7612','02413/1297.html',''],
    ['烏山','生活クラブ子育て広場ぶらんこ烏山','南烏山4-23-15','03-3307-2611','02413/1256.html',''],
    ['烏山','おでかけひろば ぶりっじ＠roka','南烏山2-30-11 UR芦花公園団地11号棟1階','03-3309-8115','02413/1257.html',''],
    ['烏山','おひさまひろば','上祖師谷3-20-17 祖師谷保育園内','03-3326-1131','02413/1258.html',''],
    ['烏山','ぽっぽちゃんひろば','上北沢3-1-19 福音寮3階','03-3302-5600','02413/1259.html',''],
    ['烏山','ぐみの木ひろば','上北沢1-32-10 上北沢こぐま保育園内','03-5357-8531','02413/1260.html',''],
    ['烏山','おでかけひろば まるから','北烏山8-22-18','080-6220-0505','02413/20861.html',''],
    ['烏山','おでかけひろば SUNきゅう','給田3-26-7 アイビー世田谷レジデンス1階集会室','','02413/37352.html','n']
  ];
  var SRC = [
    ['世田谷区「世田谷区の児童館について」(2025年3月7日更新)と各児童館のページ', U + '02247/1269.html'],
    ['世田谷区「親子のつどいの場『おでかけひろば』」(2026年12月22日更新)', U + '02413/1221.html']
  ];
  var CHECKED = '2027年1月1日';
  /* 祝日(2027年)。児童館は5月5日だけ開く */
  var HOL = {'2027-01-01':1,'2027-01-11':1,'2027-02-11':1,'2027-02-23':1,'2027-03-21':1,'2027-03-22':1,'2027-04-29':1,'2027-05-03':1,'2027-05-04':1,'2027-05-05':1,'2027-07-19':1,'2027-08-11':1,'2027-09-20':1,'2027-09-23':1,'2027-10-11':1,'2027-11-03':1,'2027-11-23':1};
  var K = 'hoikatsu-simple-asobi-v1', GK = 'hoikatsu-simple-asobi-geo-v1', R_KEY = 'hoikatsu-improved-route-v1';
  function g(k, d){ try{ var s = localStorage.getItem(k); return s === null ? d : JSON.parse(s); }catch(e){ return d; } }
  function p(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
  var st = g(K, {}) || {}; if(!st.kind) st.kind = 'all';
  var geo = g(GK, {}) || {}, org = null, orgSt = '', busy = false, shown = 10, dayOff = 0;
  var addrText = ((g(R_KEY, {}) || {}).home || '');

  /* 日付 */
  function today(){
    try{ var m = /[?&]asday=(\d{4})-(\d\d)-(\d\d)/.exec(location.search); if(m) return new Date(+m[1], +m[2] - 1, +m[3]); }catch(e){}
    var n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  }
  function addD(d, n){ return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function ymd(d){ return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  var WD = ['日','月','火','水','木','金','土'];
  function md(d){ return (d.getMonth() + 1) + '/' + d.getDate() + '(' + WD[d.getDay()] + ')'; }
  function hol(d){ return !!HOL[ymd(d)]; }
  function nenmatsu(d){ var m = d.getMonth() + 1, x = d.getDate(); return (m === 12 && x >= 29) || (m === 1 && x <= 3); }
  function nthSun(d){ return d.getDay() === 0 ? Math.ceil(d.getDate() / 7) : 0; }
  /* 児童館がその日に開いているか(区のページの共通の決まりからの目安)。{o:開いている, w:理由} */
  function jOpen(r, d){
    if(nenmatsu(d)) return {o:false, w:'年末年始のお休み'};
    if(r[7] === 'o'){
      if(d.getDay() === 0) return {o:false, w:'日曜はお休み'};
      if(hol(d)) return {o:false, w:'祝日はお休み'};
      if(d.getDay() === 6 && Math.ceil(d.getDate() / 7) !== 2) return {o:false, w:'土曜はお休み(第2土曜は開く)'};
      return {o:true};
    }
    if(d.getDay() === 1) return {o:false, w:'月曜はお休み'};
    var n = nthSun(d); if(n === 2 || n === 4) return {o:false, w:'第' + n + '日曜はお休み'};
    if(hol(d) && ymd(d).slice(5) !== '05-05') return {o:false, w:'祝日はお休み'};
    if(d.getDay() === 2 && r[7] !== 't'){
      var mo = addD(d, -1), su = addD(d, -2), sn = nthSun(su);
      if(hol(mo) || (hol(su) && (sn === 2 || sn === 4))) return {o:false, w:'祝日の振替のお休み'};
    }
    return {o:true};
  }

  /* 場所 */
  function gAddr(a){ var m = /^[^\d]*\d+(?:-\d+){0,2}/.exec(a.replace(/^世田谷区/, '')); return m ? m[0] : a; }
  function hav(a, b){ var R = 6371, r = Math.PI / 180, dl = (b[0] - a[0]) * r, dn = (b[1] - a[1]) * r, x = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dn / 2) * Math.sin(dn / 2); return 2 * R * Math.asin(Math.sqrt(x)); }
  function dist(x){ var c = geo[gAddr(x.a)]; return (org && c) ? hav(org.p, c) : null; }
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
  function all(){
    return JIDO.map(function(r){ return {k:'j', r:r, a:r[2]}; }).concat(HIRO.map(function(r){ return {k:'h', r:r, a:r[2]}; }));
  }
  function geoAll(done){
    var seen = {}, list = all().map(function(x){ return gAddr(x.a); }).filter(function(a){ if(seen[a] || geo[a] !== undefined) return false; seen[a] = 1; return true; });
    var i = 0, fin = 0, errs = 0, stop = false, total = list.length;
    if(!total){ done(true); return; }
    function next(){
      if(stop) return;
      if(i >= total){ if(fin >= total){ p(GK, geo); done(true); } return; }
      var a = list[i++];
      gsi('東京都世田谷区' + a).then(function(c){ geo[a] = c || 0; }, function(){ errs++; if(errs >= 4 && !stop){ stop = true; p(GK, geo); done(false); } })
        .then(function(){ fin++; if(!stop){ setSt('場所を調べています…(' + fin + '/' + total + ')'); next(); } });
    }
    for(var k = 0; k < 5; k++) next();
  }
  function setSt(t){ orgSt = t; var e = document.getElementById('abSt'); if(e) e.textContent = t; }
  function useOrg(label, pt){
    org = {label:label, p:pt}; setSt('場所を調べています…');
    geoAll(function(ok){ busy = false; orgSt = ok ? '「' + label + '」から近い順に並べています。' : '場所を調べられませんでした。電波のよいところで、もう一度どうぞ。'; shown = 10; render(); });
  }

  var css = document.createElement('style');
  css.textContent = ''
    + '#abView{position:fixed;inset:0;z-index:9001;background:var(--bg,#eef7fb);overflow-y:auto;-webkit-overflow-scrolling:touch}'
    + '#abView[hidden]{display:none}'
    + '.ab-top{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:8px;padding:10px 12px;background:var(--surface,#fff);border-bottom:1px solid var(--line,#d6e6ee)}'
    + '.ab-top button{min-height:40px;padding:6px 12px;border-radius:12px;font-weight:700}.ab-top b{font-size:16px}'
    + '.ab-in{max-width:640px;margin:0 auto;padding:12px 12px 40px}'
    + '.ab-card{background:var(--surface,#fff);border:1px solid var(--line,#d6e6ee);border-radius:16px;padding:14px;margin:0 0 12px;box-shadow:var(--shadow,none)}'
    + '.ab-card h3{margin:0 0 8px;font-size:16.5px;line-height:1.45;color:var(--fg,#1f3340)}'
    + '.ab-hero{background:linear-gradient(135deg,#fff3dc,#e6f6ef);border:1.5px solid #f0dcb0;color:#3a2a08}'
    + '.ab-hero b{display:block;font-size:18px;line-height:1.45}.ab-hero small{display:block;margin-top:4px;font-size:13px;color:#5b4a22}'
    + '.ab-key{margin:10px 0 0;padding:10px 12px;border-radius:12px;background:#fff;font-size:14px;line-height:1.7;color:#1f3340}.ab-key ul{margin:0;padding-left:1.2em}.ab-key li{margin:0 0 4px}'
    + '.ab-near input{flex:1;min-width:0;min-height:44px}.ab-near .r{display:flex;gap:6px;margin-top:6px}.ab-near button{min-height:42px;padding:0 12px;font-size:14px;white-space:nowrap;border-radius:14px}'
    + '.ab-hint{font-size:12px;color:var(--muted,#5a7080);line-height:1.6;margin:6px 0 0}'
    + '.ab-st{font-size:13px;line-height:1.6;margin:6px 0 0;font-weight:700;color:var(--accent,#0f8a7a)}'
    + '.ab-seg{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 0}.ab-seg button{flex:1;min-height:40px;padding:4px 8px;border-radius:12px;font-size:13.5px;font-weight:700;background:var(--field,#f5fafc);border:1.5px solid var(--line,#d6e6ee);color:var(--fg,#1f3340)}'
    + '.ab-seg button[aria-pressed="true"]{background:var(--accent,#0f8a7a);border-color:var(--accent,#0f8a7a);color:#fff}'
    + '.ab-days{display:flex;gap:6px;overflow-x:auto;margin:8px 0 0;padding-bottom:2px}.ab-days button{flex:none;min-height:40px;padding:4px 10px;border-radius:12px;font-size:13px;font-weight:700;background:var(--field,#f5fafc);border:1.5px solid var(--line,#d6e6ee);color:var(--fg,#1f3340)}'
    + '.ab-days button[aria-pressed="true"]{background:#f3a530;border-color:#f3a530;color:#fff}'
    + '.ab-sel{display:flex;gap:8px;align-items:center;margin:10px 0 0;font-size:14px}.ab-sel select{flex:1;min-height:42px}'
    + '.ab-sw{display:flex;gap:8px;align-items:center;margin:10px 0 0;font-size:13.5px;line-height:1.5}.ab-sw input{flex:none;width:22px;height:22px}'
    + '.ab-g{padding:12px 0;border-top:1px solid var(--line,#d6e6ee)}.ab-g:first-of-type{border-top:0}'
    + '.ab-g .nm{font-weight:800;font-size:15.5px;line-height:1.45}.ab-g .sub{display:block;font-size:12.5px;color:var(--muted,#5a7080);line-height:1.55}'
    + '.ab-g .dist{display:block;font-size:13px;font-weight:700;margin-top:2px}'
    + '.ab-tag{display:inline-block;margin:4px 4px 0 0;padding:1px 8px;border-radius:99px;font-size:11.5px;font-weight:800;background:var(--accent-soft,#dff4ee);color:var(--accent,#0f8a7a)}'
    + '.ab-tag.h{background:#fff0d6;color:#7a4c00}'
    + '.ab-open{display:block;margin:6px 0 0;padding:6px 10px;border-radius:10px;font-size:13px;font-weight:700;line-height:1.5}'
    + '.ab-open.y{background:#e3f6e8;color:#1d6b35}.ab-open.n{background:#f1f1f1;color:#6a6a6a}.ab-open.q{background:#fff6df;color:#6a4a00}'
    + '.ab-baby{display:block;margin:6px 0 0;font-size:13px;line-height:1.55}'
    + '.ab-act{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap}.ab-act a{flex:1 1 0;min-width:0;white-space:nowrap;text-align:center;margin:0;padding:7px 4px;border-radius:12px;font-size:12.5px}'
    + '.ab-more{width:100%;margin-top:8px}'
    + '.ab-src{font-size:12px;color:var(--muted,#5a7080);line-height:1.6;margin:10px 0 0}.ab-src a{color:inherit}';
  document.head.appendChild(css);

  function list(){
    var d = addD(today(), dayOff), out = [];
    all().forEach(function(x){
      if(st.kind === 'j' && x.k !== 'j') return;
      if(st.kind === 'h' && x.k !== 'h') return;
      if(st.reg && x.r[0] !== st.reg) return;
      if(x.k === 'j') x.op = jOpen(x.r, d);
      if(st.openOnly && x.k === 'j' && !x.op.o) return;
      x.d = dist(x); out.push(x);
    });
    if(org) out.sort(function(a, b){ return (a.d === null ? 1e9 : a.d) - (b.d === null ? 1e9 : b.d); });
    return out;
  }
  function tel(t){ return t ? '<a class="btnlike" href="tel:' + t.replace(/[^0-9]/g, '') + '">📞 ' + esc(t) + '</a>' : ''; }
  function row(x){
    var r = x.r, d = addD(today(), dayOff), dl = dayOff === 0 ? 'きょう' : dayOff === 1 ? 'あした' : md(d);
    var h = '<div class="ab-g"><span class="nm">' + esc(r[1]) + '</span>';
    h += '<span class="sub">' + esc(r[0]) + '地域 ・ ' + esc(r[2]) + '</span>';
    if(org) h += '<span class="dist">📏 ' + (x.d === null ? '位置を調べられませんでした' : esc(dFmt(x.d))) + '</span>';
    if(x.k === 'j'){
      h += '<span class="sub">🚉 ' + esc(r[4]) + '</span>';
      h += '<span class="ab-tag">🏠 児童館</span><span class="ab-tag">' + (r[7] === 'o' ? '未就学児' : '0歳〜18歳') + '</span><span class="ab-tag">無料</span>';
      h += x.op.o ? '<span class="ab-open y">✅ ' + dl + 'は開館の目安 ・ 9:30〜18:00</span>' : '<span class="ab-open n">💤 ' + dl + 'は休館の目安(' + esc(x.op.w) + ')</span>';
      h += '<span class="ab-baby">👶 ' + esc(r[5]) + '</span>';
    } else {
      h += '<span class="ab-tag h">🧸 おでかけひろば</span><span class="ab-tag h">主に0〜3歳</span><span class="ab-tag h">無料</span>';
      h += r[5] === 'n' ? '<span class="ab-open q">🆕 2027年1月に開く予定です(区のページより)</span>' : '<span class="ab-open q">🕘 開く日と時間はひろばごとにちがいます。区のページで確かめてください</span>';
    }
    h += '<div class="ab-act"><a class="btnlike" href="' + U + r[x.k === 'j' ? 6 : 4] + '" target="_blank" rel="noopener">📄 区のページ</a>'
      + '<a class="btnlike" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('世田谷区' + gAddr(r[2]) + ' ' + r[1]) + '" target="_blank" rel="noopener">🗺️ 地図</a>' + tel(r[3]) + '</div>';
    return h + '</div>';
  }
  var view = document.createElement('div'); view.id = 'abView'; view.hidden = true; view.setAttribute('role', 'dialog'); view.setAttribute('aria-label', '子どもの遊び場さがし');
  document.body.appendChild(view);

  function render(){
    var L = list(), t0 = today();
    var h = '<div class="ab-top"><button type="button" data-ab="close">‹ もどる</button><b>子どもの遊び場さがし</b></div><div class="ab-in">';
    h += '<section class="ab-card ab-hero"><b>雨の日も、寒い日も。親子で行ける屋内の遊び場</b><small>世田谷区の児童館 ' + JIDO.length + '館・おでかけひろば ' + HIRO.length + 'か所(すべて無料)</small>'
      + '<div class="ab-key"><ul>'
      + '<li><b style="display:inline">児童館</b>: 0歳から18歳まで。乳幼児は保護者と一緒に。曜日ごとに赤ちゃん向けの「ひろば」があります。</li>'
      + '<li><b style="display:inline">おでかけひろば</b>: 主に0〜3歳の親子が、ゆっくり過ごせる場所。授乳やおむつ替えもでき、子育ての相談もできます。</li>'
      + '</ul></div></section>';

    h += '<section class="ab-card ab-near"><h3>📍 家から近い順に並べる</h3>'
      + '<div style="display:flex;gap:6px"><input id="abAddr" type="search" placeholder="住所(例: 桜新町1-1-1)" value="' + esc(addrText) + '" autocomplete="street-address"><button type="button" class="primary" data-ab="go">近い順</button></div>'
      + '<div class="r"><button type="button" data-ab="gps" style="flex:1">📍 いまいる場所から</button>' + (org ? '<button type="button" data-ab="off">解除</button>' : '') + '</div>'
      + '<p class="ab-st" id="abSt" role="status">' + esc(orgSt) + '</p>'
      + '<p class="ab-hint">入力した住所は、場所を調べるために、国土地理院の地図検索に送られます。保存はしません。距離は直線の目安です。</p>'
      + '<div class="ab-seg" role="group" aria-label="種類">'
      + [['all','すべて'],['j','🏠 児童館'],['h','🧸 おでかけひろば']].map(function(a){ return '<button type="button" data-ab="kind" data-v="' + a[0] + '" aria-pressed="' + (st.kind === a[0]) + '">' + a[1] + '</button>'; }).join('') + '</div>'
      + '<div class="ab-sel"><label for="abReg">地域</label><select id="abReg"><option value="">すべての地域</option>'
      + ['世田谷', '北沢', '玉川', '砧', '烏山'].map(function(a){ return '<option value="' + a + '"' + (a === st.reg ? ' selected' : '') + '>' + a + '</option>'; }).join('') + '</select></div>'
      + '</section>';

    if(st.kind !== 'h'){
      h += '<section class="ab-card"><h3>📅 児童館が開いている日</h3><div class="ab-days" role="group" aria-label="日にち">';
      for(var i = 0; i < 7; i++){ var d = addD(t0, i); h += '<button type="button" data-ab="day" data-v="' + i + '" aria-pressed="' + (i === dayOff) + '">' + (i === 0 ? 'きょう ' : i === 1 ? 'あした ' : '') + md(d) + '</button>'; }
      h += '</div><label class="ab-sw"><input type="checkbox" id="abOpen"' + (st.openOnly ? ' checked' : '') + '><span>この日に開いている児童館だけ出す</span></label>'
        + '<p class="ab-hint">区のページにある共通の休館日(月曜・第2と第4日曜・祝日・年末年始)から出した目安です。行事や工事で変わることがあります。</p></section>';
    }

    h += '<section class="ab-card"><h3>🧸 遊び場の一覧</h3>'
      + '<p class="ab-src" style="margin:0 0 6px">' + (org ? '' : '住所を入れると、近い順に並びます。いまは地域ごとの順です。') + '</p>';
    if(!L.length) h += '<p>この条件の遊び場は、ありませんでした。</p>';
    else {
      h += '<p style="margin:0 0 4px;font-size:13.5px"><b>' + L.length + 'か所</b>あります</p>' + L.slice(0, shown).map(row).join('');
      if(L.length > shown) h += '<button type="button" class="ab-more" data-ab="more">もっと見る(のこり' + (L.length - shown) + 'か所)</button>';
    }
    h += '</section>';

    h += '<p class="ab-src">出典: ' + SRC.map(function(s){ return '<a href="' + s[1] + '" target="_blank" rel="noopener">' + esc(s[0]) + '</a>'; }).join(' / ') + '。確認日 ' + CHECKED + '。開館日・時間・ひろばの曜日は変わることがあります。出かける前に、区のページか電話で確かめてください。</p>';
    h += '</div>';
    view.innerHTML = h;
  }

  function open(){ shown = 10; render(); view.hidden = false; view.scrollTop = 0; document.documentElement.style.overflow = 'hidden'; }
  function close(){ view.hidden = true; document.documentElement.style.overflow = ''; }
  window.HKASOBI = {open: open, close: close};
  window.addEventListener('popstate', function(){ if(!view.hidden) close(); });
  view.addEventListener('input', function(e){ if(e.target.id === 'abAddr') addrText = e.target.value; });
  view.addEventListener('change', function(e){
    var t = e.target;
    if(t.id === 'abReg'){ st.reg = t.value; p(K, st); shown = 10; render(); }
    else if(t.id === 'abOpen'){ st.openOnly = t.checked; p(K, st); shown = 10; render(); }
  });
  view.addEventListener('keydown', function(e){ if(e.target.id === 'abAddr' && e.key === 'Enter'){ e.preventDefault(); var b = view.querySelector('[data-ab="go"]'); if(b) b.click(); } });
  view.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-ab]'); if(!b) return;
    var a = b.getAttribute('data-ab');
    if(a === 'close'){ close(); return; }
    if(a === 'more'){ shown += 20; render(); return; }
    if(a === 'off'){ org = null; orgSt = ''; render(); return; }
    if(a === 'kind'){ st.kind = b.getAttribute('data-v'); p(K, st); shown = 10; render(); return; }
    if(a === 'day'){ dayOff = +b.getAttribute('data-v'); shown = 10; render(); return; }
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
    }
  });

  /* 入口: トップの「そのほか」(認証保育所を探すのすぐ下)。クラスに rm-ninsho も付けて、ほかの画面の「預け先を探す」探しにまざらないようにする */
  function entry(){
    var r = document.querySelector('#uxHome .ux-roadmap');
    if(r && !document.getElementById('abRm')){
      var b = document.createElement('button'); b.type = 'button'; b.id = 'abRm'; b.className = 'rm-azuke rm-ninsho rm-asobi';
      b.innerHTML = '<b aria-hidden="true">＋</b><em class="rm-ill" aria-hidden="true" style="font-style:normal;font-size:26px;display:grid;place-items:center">🧸</em><span><strong>子どもの遊び場さがし</strong><small>児童館・おでかけひろばを、近い順に</small></span><span class="sp-pill">無料</span><i aria-hidden="true">›</i>';
      b.addEventListener('click', function(e){ e.preventDefault(); e.stopPropagation(); open(); });
      var ns = document.getElementById('nsRm');
      if(ns) ns.after(b); else r.appendChild(b);
    } else if(r){
      var me = document.getElementById('abRm'), ns2 = document.getElementById('nsRm');
      if(me && ns2 && ns2.nextSibling !== me) ns2.after(me);
    }
  }
  var tm; new MutationObserver(function(){ clearTimeout(tm); tm = setTimeout(entry, 160); }).observe(document.body, {childList:true, subtree:true});
  entry(); setTimeout(entry, 900);
  try{ if(/[?&]asobi=1/.test(location.search)) setTimeout(open, 1000); }catch(e){}
})();
