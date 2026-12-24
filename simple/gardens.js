/* 園の特徴。区の資料で確認できたことだけを、自分たちの言葉で書く。キー = 地域|園の名前
   tags: カードにいつも見せる短い言葉(3つまで) / policy: 方針 [絵,言葉] / text: 特徴 [絵,言葉] / main: 大きく見せる4つ / info: 基本の情報 / page: 園のページ / src: 出典 / on: 確認した日 */
(function(){
  var G={
    '北沢|豪徳寺':{
      tags:['🧗 体を動かす','🎨 工作','🍽 ランチルーム'],
      policy:[['💪','体を使うこと'],['🤝','思いやり'],['💡','自分で考えること']],
      text:[['🧗','ボルダリングやのぼり棒で遊べる'],['📦','箱やタイヤを組み合わせて、家や船を作る'],['🌼','園庭はコンパクト。季節の草花がある'],['🖼️','子どもの絵をかざるギャラリーがある']],
      main:[['🕖','開園','7:15〜18:15'],['🌙','延長','19:15まで'],['👶','クラス','1〜5歳児'],['🚉','駅から','歩いて5分']],
info:[['定員','127人（1歳児は18人）'],['お休み','日曜・祝日・年末年始'],['近い駅','梅ヶ丘駅・豪徳寺駅'],['建物','4階建ての1・2階'],['園庭など','約396㎡'],['保育士','経験は平均15年'],['看護師','2人'],['医療的ケア','必要な子の枠が1人分'],['ほかに','一時保育・子育て相談']],
      page:'https://www.city.setagaya.lg.jp/03011/8643.html',
      src:[['世田谷区の園ページ','https://www.city.setagaya.lg.jp/03011/8643.html'],['区の冊子','https://www.city.setagaya.lg.jp/documents/1415/setagayakunohoikushisetsu3.pdf']],
      on:'2026年12月25日'
    }
  };
  function e(s){ return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function rows(a){ return '<ul>'+a.map(function(t){return '<li><i>'+e(t[0])+'</i><span>'+e(t[1])+'</span></li>';}).join('')+'</ul>'; }
  window.HKGARDEN=function(f){
    var d=G[f[0]+'|'+f[1]]; if(!d) return '';
    return '<details class="gd"><summary><b class="gd-h">🌱 どんな園？</b><span class="gd-t">'+d.tags.map(function(t){return '<em>'+e(t)+'</em>';}).join('')+'</span><span class="gd-btn"></span></summary>'
      +'<div class="gd-b"><section class="gd-p"><h4>大切にしていること</h4>'+rows(d.policy)+'</section>'
      +'<section class="gd-f"><h4>園の特徴</h4>'+rows(d.text)+'</section>'
      +'<section class="gd-i"><h4>基本の情報</h4><div class="gd-m">'+d.main.map(function(t){return '<div><i>'+e(t[0])+'</i><small>'+e(t[1])+'</small><b>'+e(t[2])+'</b></div>';}).join('')+'</div><dl>'+d.info.map(function(t){return '<dt>'+e(t[0])+'</dt><dd>'+e(t[1])+'</dd>';}).join('')+'</dl></section>'
      +'<a class="gd-a" href="'+e(d.page)+'" target="_blank" rel="noopener">園のページを開く›</a>'
      +'<div class="gd-s">出典: '+d.src.map(function(s){return '<a href="'+e(s[1])+'" target="_blank" rel="noopener">'+e(s[0])+'</a>';}).join('・')+'<br>'+e(d.on)+'に確認。変わることがあるので、見学で確かめてください。</div></div></details>';
  };
})();
