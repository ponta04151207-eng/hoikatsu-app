/* 園の特徴。区の資料で確認できたことだけを、自分たちの言葉で書く。キー = 地域|園の名前
   tags: カードにいつも見せる短い言葉(3つまで) / policy: 方針 / text: 特徴 / facts: 事実 / src: 出典 / on: 確認した日 */
(function(){
  var G={
    '北沢|豪徳寺':{
      tags:['🧗 体を動かす','🎨 工作','🍽 ランチルーム'],
      policy:'体を使うこと、思いやり、自分で考えることを大切にしています。',
      text:'園庭はコンパクトですが、ボルダリングやのぼり棒で遊べます。箱やタイヤを組み合わせて、家や船を作る遊びもします。',
      facts:['🚉 梅ヶ丘駅・豪徳寺駅から歩いて5分','🕖 延長保育は夜7時15分まで','🩺 看護師が2人。医療的ケアが必要な子の枠は1人'],
      src:[['世田谷区の園ページ','https://www.city.setagaya.lg.jp/03011/8643.html'],['区の冊子','https://www.city.setagaya.lg.jp/documents/1415/setagayakunohoikushisetsu3.pdf']],
      on:'2026年12月24日'
    }
  };
  function e(s){ return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  window.HKGARDEN=function(f){
    var d=G[f[0]+'|'+f[1]]; if(!d) return '';
    return '<details class="gd"><summary><span class="gd-h"><b>🌱 どんな園？</b><i></i></span><span class="gd-t">'+d.tags.map(function(t){return '<em>'+e(t)+'</em>';}).join('')+'</span></summary>'
      +'<div class="gd-b"><div class="gd-l">大切にしていること</div><div>'+e(d.policy)+'</div><div class="gd-l">園の特徴</div><div>'+e(d.text)+'</div><ul>'+d.facts.map(function(t){return '<li>'+e(t)+'</li>';}).join('')+'</ul>'
      +'<div class="gd-s">出典: '+d.src.map(function(s){return '<a href="'+e(s[1])+'" target="_blank" rel="noopener">'+e(s[0])+'</a>';}).join('・')+'<br>'+e(d.on)+'に確認。変わることがあるので、見学で確かめてください。</div></div></details>';
  };
})();
