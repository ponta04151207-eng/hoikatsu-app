/* 園の名前検索: 読みがな・「保育園」つき・漢字の打ちまちがいでも見つける */
(function(){
  var D='豪徳寺 ごうとくじ|池尻 いけじり|三宿 みしゅく|太子堂 たいしどう|三軒茶屋 さんげんぢゃや|三茶 さんちゃ|世田谷 せたがや|東弦巻 ひがしつるまき|西弦巻 にしつるまき|弦巻 つるまき|南桜丘 みなみさくらがおか|桜丘 さくらがおか|桜新町 さくらしんまち|桜上水 さくらじょうすい|桜 さくら|下馬 しもうま|上馬 かみうま|駒沢公園 こまざわこうえん|駒沢 こまざわ|駒繋 こまつなぎ|鳩 はと|経堂 きょうどう|烏山北 からすやまきた|北烏山 きたからすやま|南烏山 みなみからすやま|烏山 からすやま|杉の子 すぎのこ|遊愛 ゆうあい|昭和女子大学附属昭和 しょうわじょしだいがくふぞくしょうわ|昭和 しょうわ|四丁目 よんちょうめ|二丁目 にちょうめ|若林 わかばやし|若葉 わかば|若竹 わかたけ|祖師谷 そしがや|千歳船橋 ちとせふなばし|千歳台 ちとせだい|千歳 ちとせ|船橋東 ふなばしひがし|船橋 ふなばし|杜 もり|上町 かみまち|天使の詩 てんしのうた|詩 うた|用賀 ようが|野沢 のざわ|松陰神社駅前 しょういんじんじゃえきまえ|松陰神社 しょういんじんじゃ|多聞 たもん|幼稚園 ようちえん|青葉学園 あおばがくえん|日本大学 にほんだいがく|日本女子体育大学附属 にほんじょしたいいくだいがくふぞく|認定 にんてい|守山 もりやま|松原北 まつばらきた|松原 まつばら|松沢 まつざわ|赤堤 あかつつみ|春明 しゅんめい|早苗 さなえ|河田 かわだ|梅丘 うめがおか|至誠 しせい|東北沢 ひがしきたざわ|下北沢 しもきたざわ|上北沢 かみきたざわ|北沢 きたざわ|代沢 だいざわ|代田 だいた|羽根木 はねぎ|仁慈保幼園 じんじほようえん|葵 あおい|京王 けいおう|風の丘 かぜのおか|円光院 えんこういん|学び処 まなびどころ|小さな森 ちいさなもり|小さな ちいさな|小鳥の森 ことりのもり|南奥沢 みなみおくさわ|奥沢 おくさわ|中町 なかまち|玉川田園調布 たまがわでんえんちょうふ|玉川台 たまがわだい|東玉川 ひがしたまがわ|玉川 たまがわ|玉堤 たまづつみ|上用賀 かみようが|等々力中央 とどろきちゅうおう|等々力 とどろき|新町 しんまち|空の鳥 そらのとり|青い空 あおいそら|青空 あおぞら|尾山台 おやまだい|深沢坂上 ふかさわさかうえ|深沢 ふかさわ|身延山 みのぶさん|森の家 もりのいえ|上野毛 かみのげ|野毛 のげ|馬事公苑 ばじこうえん|善隣 ぜんりん|瀬田 せた|希望丘 きぼうがおか|小梅 こうめ|喜多見 きたみ|南大蔵 みなみおおくら|大蔵 おおくら|砧 きぬた|宇奈根 うなね|成育 せいいく|成城 せいじょう|岡本 おかもと|野の花 ののはな|太陽の子 たいようのこ|生活 せいかつ|鎌田 かまた|高木 たかぎ|芦花公園 ろかこうえん|芦花 ろか|上祖師谷 かみそしがや|南八幡山 みなみはちまんやま|八幡山 はちまんやま|給田 きゅうでん|粕谷 かすや|西之谷 にしのや|第二 だいに|翼の鐘 つばさのかね|翼 つばさ|幼児舎 ようじしゃ|分園 ぶんえん|本園 ほんえん|森 もり|家 いえ|屋敷 やしき|芦花の丘 ろかのおか|丘 おか|木 き|花 はな|国 くに|風 かぜ|棟 とう|園 えん|高 こう|徳 とく|豪 ごう|寺 じ|北 きた|南 みなみ|東 ひがし|西 にし'
    .split('|').map(function(x){ return x.split(' '); }).sort(function(a,b){ return b[0].length-a[0].length; });
  var M={}, L=0; D.forEach(function(d){ M[d[0]]=d[1]; L=Math.max(L,d[0].length); });
  function nrm(t){ return String(t||'').normalize('NFKC').replace(/[\s　・()（）'’]/g,'').replace(/[ヶケが](?=丘)/g,'').replace(/[\u30a1-\u30f6]/g,function(c){ return String.fromCharCode(c.charCodeAt(0)-0x60); }).toLowerCase(); }
  function core(t){ var n=nrm(t), c=n.replace(/^(世田谷)?区立/,'').replace(/保育園|保育所|ほいくえん|ほいくしょ/g,''); return c||n; }
  function kana(n){ var o='',i=0; while(i<n.length){ var hit=0; for(var k=Math.min(L,n.length-i);k>0;k--){ var w=n.substr(i,k); if(M[w]){ o+=M[w]; i+=k; hit=1; break; } } if(!hit) o+=n[i++]; } return o; }
  /* にごる音・小さい字のちがいは、同じとみなす */
  function soft(s){ return s.normalize('NFD').replace(/[\u3099\u309a]/g,'').replace(/[ぁぃぅぇぉっゃゅょゎ]/g,function(c){ return String.fromCharCode(c.charCodeAt(0)+1); }); }
  var C={};
  function idx(f){ var a=window.HKNEAR&&HKNEAR.addr?(HKNEAR.addr(f)||''):'', key=f[0]+'|'+f[1]+'|'+a; if(C[key]) return C[key];
    var n=core(f[1]), ad=nrm(a); return C[key]={n:n,k:kana(n),s:soft(kana(n)),raw:nrm(f[1]),a:ad,ak:soft(kana(ad)),town:a.normalize('NFKC').replace(/\d.*/,'')}; }
  /* 0 = 見つからない。大きいほど、名前がぴったり */
  function one(x,q){ var c=core(q), s=soft(kana(c)); if(!c) return 0;
    if(x.n===c||x.s===s) return 5; if(x.n.indexOf(c)===0||x.s.indexOf(s)===0) return 4;
    if(x.n.indexOf(c)>=0||x.raw.indexOf(nrm(q))>=0||x.s.indexOf(s)>=0) return 3;
    if(x.a.indexOf(c)>=0||x.ak.indexOf(s)>=0) return 2; return 0; }
  function score(f,q){ var x=idx(f), all=one(x,q); if(all) return all; var p=q.split(/[\s　]+/).filter(Boolean); if(p.length<2) return 0;
    var m=9; p.forEach(function(w){ m=Math.min(m,one(x,w)); }); return m; }
  /* q が t のどこかに、何文字ちがいで入っているか */
  function near(q,t){ var p=[],i,j; for(j=0;j<=t.length;j++) p[j]=0; for(i=1;i<=q.length;i++){ var r=[i]; for(j=1;j<=t.length;j++) r[j]=Math.min(p[j]+1,r[j-1]+1,p[j-1]+(q[i-1]===t[j-1]?0:1)); p=r; } return Math.min.apply(null,p)/q.length; }
  function guess(rows,q){ var c=core(q), s=soft(kana(c)); if(c.length<2) return []; var seen={}, o=[];
    rows.forEach(function(f){ var x=idx(f); [f[1],x.town].forEach(function(nm){ if(!nm||seen[nm]||nm.charAt(0)==='★') return; seen[nm]=1; var n=core(nm), k=soft(kana(n));
      var d=Math.min(near(c,n), near(s,k)+0.02)+Math.abs(k.length-s.length)*0.012; if(d<=0.55) o.push([d,nm]); }); });
    return o.sort(function(a,b){ return a[0]-b[0]; }).filter(function(x){ return x[0]<=o[0][0]+0.15; }).slice(0,3).map(function(x){ return x[1]; }); }
  window.HKSEARCH={score:score,guess:guess,kana:function(n){ return kana(core(n)); }};
})();
