/* 園の特徴。区の資料で確認できたことだけを、自分たちの言葉で書く。キー = 地域|園の名前
   tags: カードにいつも見せる短い言葉(3つまで) / policy: 方針 / text: 特徴 / info: 基本の情報 / page: 園のページ / src: 出典 / on: 確認した日 */
(function(){
  var G={
    '北沢|豪徳寺':{
      tags:['🧗 体を動かす','🎨 工作','🍽 ランチルーム'],
      policy:'体を使うこと、思いやり、自分で考えることを大切にしています。',
      text:'園庭はコンパクトですが、ボルダリングやのぼり棒で遊べます。箱やタイヤを組み合わせて、家や船を作る遊びもします。',
info:[['クラス','1歳児〜5歳児（0歳児はなし）'],['定員','127人（1歳児は18人）'],['開園時間','朝7時15分〜夕方6時15分'],['延長保育','夜7時15分まで'],['お休み','日曜・祝日・年末年始'],['駅から','梅ヶ丘駅・豪徳寺駅から歩いて5分'],['建物','4階建ての1・2階'],['園庭など','約396㎡'],['保育士','経験は平均15年'],['看護師','2人'],['医療的ケア','必要な子の枠が1人分'],['ほかに','一時保育・子育て相談']],
      page:'https://www.city.setagaya.lg.jp/03011/8643.html',
      src:[['世田谷区の園ページ','https://www.city.setagaya.lg.jp/03011/8643.html'],['区の冊子','https://www.city.setagaya.lg.jp/documents/1415/setagayakunohoikushisetsu3.pdf']],
      on:'2026年12月25日'
    }
  };
  function e(s){ return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  window.HKGARDEN=function(f){
    var d=G[f[0]+'|'+f[1]]; if(!d) return '';
    return '<details class="gd"><summary><b class="gd-h">🌱 どんな園？</b><span class="gd-t">'+d.tags.map(function(t){return '<em>'+e(t)+'</em>';}).join('')+'</span><span class="gd-btn"></span></summary>'
      +'<div class="gd-b"><div class="gd-l">大切にしていること</div><div>'+e(d.policy)+'</div><div class="gd-l">園の特徴</div><div>'+e(d.text)+'</div>'
      +'<div class="gd-l">基本の情報</div><dl>'+d.info.map(function(t){return '<dt>'+e(t[0])+'</dt><dd>'+e(t[1])+'</dd>';}).join('')+'</dl>'
      +'<a class="gd-a" href="'+e(d.page)+'" target="_blank" rel="noopener">園のページを開く›</a>'
      +'<div class="gd-s">出典: '+d.src.map(function(s){return '<a href="'+e(s[1])+'" target="_blank" rel="noopener">'+e(s[0])+'</a>';}).join('・')+'<br>'+e(d.on)+'に確認。変わることがあるので、見学で確かめてください。</div></div></details>';
  };
})();
