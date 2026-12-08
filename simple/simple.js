/* 見やすい版（お試し）: 元のアプリは変えずに、表示だけ短くする */
(function(){
  'use strict';
  var FOLD_SEL='.hint,.ux-note,.ux-honest,p.src,.dnote,.ux-cancel-n,.ux-dlnote p,.ux-product-limit,.ux-benefits-lead';
  var SKIP='.ux-terms,.codecard,.cancelnote,[role=status],[data-pm],#fCount,.azst,.bmsg,.sp-more summary';
  function fold(root){
    (root||document).querySelectorAll(FOLD_SEL).forEach(function(el){
      if(el.dataset.spf) return;
      if(el.closest(SKIP)) return;
      var t=(el.textContent||'').trim();
      if(t.length<42) return;
      if(!el.offsetParent||el.offsetHeight<8) return;
      if(el.querySelector('input,select,textarea,button')) return;
      el.dataset.spf='1';
      el.classList.add('sp-fold');
      var b=document.createElement('button'); b.type='button'; b.className='sp-tg'; b.textContent='くわしく ▸';
      b.addEventListener('click',function(e){e.stopPropagation();var o=el.classList.toggle('sp-open');b.textContent=o?'とじる ▴':'くわしく ▸';});
      el.after(b);
    });
  }
  function wrap(nodes,title,sub,id){
    nodes=nodes.filter(Boolean); if(!nodes.length||document.getElementById(id)) return;
    var d=document.createElement('details'); d.className='sp-more'; d.id=id;
    d.innerHTML='<summary><span>'+title+(sub?'<small>'+sub+'</small>':'')+'</span></summary><div class="sp-body"></div>';
    nodes[0].before(d); var body=d.querySelector('.sp-body'); nodes.forEach(function(n){body.appendChild(n);});
  }
  function home(){
    var h=document.getElementById('uxHome'); if(!h) return;
    wrap([h.querySelector('.ux-dlnote')],'📅 申込みの時期について','一次・二次・年度途中の申込み','spDl');
    wrap([h.querySelector('.ux-featured'),h.querySelector(':scope>.ux-benefits')],'👑 有料プランでできること','空き更新アラート・比較・希望順位・書類・共有','spPlan');
  }
  function roadmap(){
    var r=document.querySelector('#uxHome .ux-roadmap'); if(!r||r.dataset.spf) return; r.dataset.spf='1'; r.classList.add('sp-rm');
    var h=r.querySelector('h2'); if(h) h.textContent='この順番で進めます';
    var first=true, sub=false;
    [].slice.call(r.querySelectorAll(':scope>button')).forEach(function(b){
      var sp=b.querySelector(':scope>span'), ar=b.querySelector(':scope>i'); if(!sp) return;
      var pd=sp.querySelector('.rm-paid');
      if(pd){
        var t=pd.textContent.trim(), lab=/2園から/.test(t)?'2園から有料':'有料';
        if(/第10希望/.test(t)){ var d=document.createElement('small'); d.textContent='第10希望まで・入りやすさの目安も'; pd.before(d); }
        var pill=document.createElement('span'); pill.className='sp-pill'; pill.textContent='👑 '+lab; pd.remove();
        if(ar) ar.before(pill); else b.appendChild(pill);
      }
      if(b.classList.contains('rm-azuke')){
        if(!sub){ sub=true; var p=document.createElement('p'); p.className='sp-rmsub'; p.textContent='そのほか'; b.before(p); }
      }else if(first){ first=false; b.classList.add('sp-first'); var st=document.createElement('em'); st.className='sp-start'; st.style.fontStyle='normal'; st.textContent='まずはここから'; sp.prepend(st); }
    });
  }
  function find(){
    wrap([document.querySelector('#secFind .ux-fguide')],'📊 倍率の見かた・見るときの注意','','spGuide');
  }
  function paid(){
    var v=document.getElementById('viewPaid');
    if(v && !document.getElementById('spPaidMore')){
      var g=[].slice.call(v.querySelectorAll('.ux-benefits>.ux-benefit-group'));
      wrap(g,'👑 有料プランでできること（くわしく）','比較・希望順位・書類・共有','spPaidMore');
    }
    document.querySelectorAll('.ux-secure').forEach(function(s){
      if(s.dataset.spf) return; s.dataset.spf='1';
      var d=document.createElement('details'); d.className='sp-more';
      d.innerHTML='<summary><span>🔒 カード番号は、Stripeの専用ページで入力します<small>このアプリには届きません（くわしく）</small></span></summary><div class="sp-body"></div>';
      s.before(d); var t=s.querySelector('.ux-secure-t'); if(t) t.remove(); d.querySelector('.sp-body').appendChild(s);
    });
  }
  var busy=false;
  function run(){ if(busy) return; busy=true; try{ home(); roadmap(); find(); paid(); fold(); }catch(e){} busy=false; }
  var tm; new MutationObserver(function(){ clearTimeout(tm); tm=setTimeout(run,120); }).observe(document.body,{childList:true,subtree:true});
  run(); setTimeout(run,600);
  var bd=document.createElement('div'); bd.className='sp-badge'; bd.textContent='見やすい版（お試し）'; document.body.appendChild(bd);
})();

/* ===== 追加: 使いやすさの改善(2026-12-08) ===== */
(function(){
  'use strict';
  var LINE_ID = ''; /* LINE公式アカウントのID(例: '@123abcde')。空のあいだは「準備中」と出ます */
  var MAIL = 'ponta04151207@gmail.com';
  var APP = 'https://ponta04151207-eng.github.io/hoikatsu-app/improved/hoikatsu.html';
  function g(k,d){ try{ var s=localStorage.getItem(k); return s===null?d:JSON.parse(s); }catch(e){ return d; } }
  function p(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
  function esc(t){ return String(t==null?'':t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  function ymd(d){ return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); }
  function days(s){ var t=new Date(); t.setHours(0,0,0,0); var d=new Date(s+'T00:00:00'); return Math.round((d-t)/86400000); }
  function md(s){ var d=new Date(s+'T00:00:00'); return (d.getMonth()+1)+'月'+d.getDate()+'日'; }
  function go(n){ var b=document.querySelectorAll('#uxHome .ux-roadmap>button')[n]; if(b) b.click(); }
  function tabSet(){ var b=[].slice.call(document.querySelectorAll('nav button,nav a')).filter(function(x){return /設定/.test(x.textContent);})[0]; if(b) b.click(); }

  /* 以前のアプリへのリンクを消す */
  function noOld(){ document.querySelectorAll('.ux-footer').forEach(function(f){ f.remove(); }); }

  /* 通園ルート */
  var R_KEY='hoikatsu-improved-route-v1';
  window.HKROUTE=function(f){
    var r=g(R_KEY,{}), a=window.HKNEAR&&HKNEAR.addr?HKNEAR.addr(f):'', dest=encodeURIComponent('世田谷区'+a+' '+f[1]);
    function l(lb,o){ return '<a class="btnlike sp-rt" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&origin='+encodeURIComponent(o)+'&destination='+dest+'&travelmode=transit">'+lb+'</a>'; }
    if(!r.home&&!r.work) return '<div class="sp-route"><b>🚃 通園の時間</b><p>自宅と勤務先を設定すると、園までの時間を地図アプリで調べられます。</p><button type="button" class="sp-rset">自宅・勤務先を設定する</button></div>';
    return '<div class="sp-route"><b>🚃 通園の時間を調べる</b><div class="sp-rts">'+(r.home?l('🏠 自宅から',r.home):'')+(r.work?l('🏢 勤務先から',r.work):'')+'</div></div>';
  };
  document.addEventListener('click',function(e){ if(e.target.closest&&e.target.closest('.sp-rset')){ tabSet(); setTimeout(function(){ var x=document.getElementById('spRoute'); if(x){ x.open=true; x.scrollIntoView({block:'start'}); } },300); } });

  /* 申込み準備(点数)の入力を、途中から続けられるようにする */
  var SC_KEY='hoikatsu-improved-score-v1', scDone=false;
  function score(){
    var v=document.getElementById('viewIndex'); if(!v) return;
    var els=[].slice.call(v.querySelectorAll('select[id],input[id]')).filter(function(x){return x.type!=='button';});
    if(!els.length) return;
    if(!scDone){ scDone=true; var sv=g(SC_KEY,null);
      if(sv&&sv.v) els.forEach(function(x){ if(!(x.id in sv.v)) return; var val=sv.v[x.id]; if(x.type==='checkbox'||x.type==='radio') x.checked=!!val; else x.value=val; x.dispatchEvent(new Event('change',{bubbles:true})); x.dispatchEvent(new Event('input',{bubbles:true})); });
      v.addEventListener('change',function(){ var o={}; v.querySelectorAll('select[id],input[id]').forEach(function(x){ o[x.id]=(x.type==='checkbox'||x.type==='radio')?x.checked:x.value; }); p(SC_KEY,{v:o,t:Date.now()}); });
    }
  }

  /* ホーム: いまやること */
  function today(){
    var h=document.getElementById('uxHome'), rm=h&&h.querySelector('.ux-roadmap'); if(!rm) return;
    var box=document.getElementById('spToday'); if(!box){ box=document.createElement('section'); box.id='spToday'; box.className='sp-today'; var hero=h.querySelector('.ux-hero'); (hero||rm).after(box); }
    var vis=(window.HK&&HK.getVisits)?HK.getVisits().filter(function(v){return !v.ex;}):[];
    var X=window.HKX, ev=X?X.events():[], dl=ev.filter(function(e){ return e.kind==='締切'&&days(e.date)>=0; }).sort(function(a,b){return a.date<b.date?-1:1;})[0];
    var vSoon=vis.filter(function(v){ return v.date&&days(v.date)>=0&&days(v.date)<=7; }).sort(function(a,b){return a.date<b.date?-1:1;})[0];
    var wish=g('hoikatsu-improved-wish-v1',null), wn=wish&&wish.list?wish.list.length:(Array.isArray(wish)?wish.length:0);
    var t,s,btn,n;
    if(vSoon){ var d=days(vSoon.date); t=(d===0?'今日':d===1?'明日':md(vSoon.date))+'は「'+vSoon.name+'」の見学です'; s='聞きたいことを、見学メモに入れておきましょう。'; btn='見学メモを開く'; n=2; }
    else if(dl&&days(dl.date)<=14){ t='あと'+days(dl.date)+'日で締切です'; s=dl.title+'('+md(dl.date)+')。書類がそろっているか、確認しましょう。'; btn='書類を確認する'; n=4; }
    else if(!g(SC_KEY,null)){ t='まずは、点数を確認しましょう'; s='家庭の状況を選ぶだけ。約2〜3分です。'; btn='点数を確認する'; n=0; }
    else if(!vis.length){ t='通える園を探しましょう'; s='名前や住所で探して、気になる園を候補に入れます。'; btn='園を探す'; n=1; }
    else if(vis.length>=2&&!wn){ t='希望の順番を決めましょう'; s='候補が'+vis.length+'園あります。第1希望から並べてみましょう。'; btn='希望園を並べる'; n=3; }
    else if(dl){ t='次の締切は'+md(dl.date)+'です'; s=dl.title+'まで、あと'+days(dl.date)+'日。'; btn='書類を確認する'; n=4; }
    else { t='候補園の見学を進めましょう'; s='見学したら、メモに残しておくと比べやすくなります。'; btn='見学メモを開く'; n=2; }
    var html='<span class="sp-tk">いま、やること</span><b>'+esc(t)+'</b><p>'+esc(s)+'</p><button type="button" class="primary" data-spgo="'+n+'">'+esc(btn)+' →</button>';
    if(box.dataset.h!==html){ box.dataset.h=html; box.innerHTML=html; }
  }
  document.addEventListener('click',function(e){ var b=e.target.closest&&e.target.closest('[data-spgo]'); if(b) go(+b.getAttribute('data-spgo')); });

  /* 有料ページ: 買った人には、プランの一覧をたたむ */
  function paidOwned(){
    var pl=document.querySelector('#viewPaid .plans'); if(!pl) return;
    var cc=document.querySelector('#viewPaid .codecard');
    var t=pl.previousElementSibling&&pl.previousElementSibling.classList.contains('sp-plt')?pl.previousElementSibling:null;
    if(!cc){ if(t) t.remove(); pl.classList.remove('sp-hide'); return; }
    if(!t){ t=document.createElement('button'); t.type='button'; t.className='sp-plt'; t.textContent='プランを見る・変える ▾'; pl.before(t); pl.classList.add('sp-hide');
      t.addEventListener('click',function(){ var h=pl.classList.toggle('sp-hide'); t.textContent=h?'プランを見る・変える ▾':'プランをとじる ▴'; }); }
  }

  /* 設定: LINE通知・通園・お問い合わせ・使い方 */
  function sendItems(){
    var X=window.HKX; if(!X) return [];
    var out=[];
    X.events().forEach(function(e){ if(e.kind==='締切'&&days(e.date)>=0) out.push({d:e.date,t:e.title,k:'deadline'}); });
    X.custom().forEach(function(c){ if(c.date&&days(c.date)>=0) out.push({d:c.date,t:c.title,k:'deadline'}); });
    if(window.HK&&HK.getVisits) HK.getVisits().forEach(function(v){ if(!v.ex&&v.date&&days(v.date)>=0) out.push({d:v.date,t:v.name,k:'visit'}); });
    return out.slice(0,80);
  }
  function api(path,body){ var X=window.HKX; return fetch(X.api+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}).then(function(r){ return r.json(); }); }
  var LN_KEY='hoikatsu-improved-line-v1';
  function lineSync(){
    var X=window.HKX, tok=X&&X.tok(); if(!tok||!g(LN_KEY,null)) return;
    var items=sendItems(), sig=JSON.stringify(items); var ln=g(LN_KEY,{});
    if(ln.sig===sig&&Date.now()-(ln.t||0)<86400000) return;
    api('/line/sync',{token:tok,items:items}).then(function(j){ if(j.linked){ p(LN_KEY,{sig:sig,t:Date.now()}); } else localStorage.removeItem(LN_KEY); }).catch(function(){});
  }
  function lineRender(){
    var b=document.getElementById('spLine'); if(!b) return;
    var X=window.HKX, tok=X&&X.tok(), m='<p class="sp-lm" role="status"></p>';
    var what='<ul class="sp-lw"><li>締切の7日前・前日・当日</li><li>見学の前日</li><li>区の空き数を更新した日(毎月1日・15日)</li></ul>';
    if(!LINE_ID){ b.innerHTML=what+'<p class="sp-ln">LINEの通知は、準備中です。もうすぐ使えるようになります。</p>'; return; }
    if(!tok){ b.innerHTML=what+'<p class="sp-ln">👑 有料プランを購入すると、使えます。</p>'; return; }
    if(g(LN_KEY,null)){ b.innerHTML='<p class="sp-ok">✅ LINEとつながっています</p>'+what+'<button type="button" data-ln="off">通知をやめる</button>'+m; return; }
    b.innerHTML=what+'<ol class="sp-ls"><li><a class="btnlike" href="https://line.me/R/ti/p/'+encodeURIComponent(LINE_ID)+'" target="_blank" rel="noopener">① LINEで友だち追加する</a></li><li><button type="button" class="primary" data-ln="link">② LINEとつなぐ</button></li></ol><p class="sp-ln">②を押すと、LINEが開きます。そのまま送信すると、つながります。</p><button type="button" data-ln="check">つないだあと、ここを押して確認</button>'+m;
  }
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('[data-ln]'); if(!b) return;
    var k=b.getAttribute('data-ln'), X=window.HKX, tok=X.tok(), box=document.getElementById('spLine'), msg=box.querySelector('.sp-lm');
    function say(t){ if(msg) msg.textContent=t; }
    if(k==='link'){ say('番号を作っています…');
      var w=window.open('about:blank','_blank');
      api('/line/link',{token:tok}).then(function(j){ if(!j.code) throw new Error(j.error||'x');
        var u='https://line.me/R/oaMessage/'+encodeURIComponent(LINE_ID)+'/?'+encodeURIComponent('連携 '+j.code);
        if(w) w.location.href=u; else location.href=u; say('LINEで「連携 '+j.code+'」を送ってください。(30分有効)'); })
      .catch(function(err){ if(w) w.close(); say(String(err.message)==='inactive'?'有料期間が終わっているため、つなげません。':'つなげませんでした。あとで、もう一度試してください。'); });
    } else if(k==='check'){ say('確認しています…');
      api('/line/status',{token:tok}).then(function(j){ if(j.linked){ p(LN_KEY,{t:0}); lineRender(); lineSync(); } else say('まだ、つながっていません。LINEで番号を送ったか、確かめてください。'); }).catch(function(){ say('確認できませんでした。'); });
    } else if(k==='off'){ if(!confirm('LINEの通知をやめますか?')) return;
      api('/line/unlink',{token:tok}).then(function(){ localStorage.removeItem(LN_KEY); lineRender(); }).catch(function(){ say('やめられませんでした。LINEで「停止」と送っても、やめられます。'); });
    }
  });
  function settings(){
    var v=document.getElementById('viewSet'); if(!v||document.getElementById('spSet')) return;
    var w=document.createElement('div'); w.id='spSet';
    var r=g(R_KEY,{});
    w.innerHTML='<details class="sp-more" id="spLineD"><summary><span>📱 LINEで通知を受け取る<small>締切・見学・空き数の更新を、LINEでお知らせ(有料)</small></span></summary><div class="sp-body" id="spLine"></div></details>'
      +'<details class="sp-more" id="spRoute"><summary><span>🚃 自宅・勤務先(通園の時間)<small>園のカードから、通園の時間を調べられます</small></span></summary><div class="sp-body"><label class="field" for="spHome">自宅の住所・最寄り駅</label><input id="spHome" placeholder="例: 世田谷区桜新町1-1-1" value="'+esc(r.home||'')+'"><label class="field" for="spWork">勤務先の住所・最寄り駅</label><input id="spWork" placeholder="例: 渋谷駅" value="'+esc(r.work||'')+'"><button type="button" class="primary" id="spRsave">保存する</button><p class="sp-ln" id="spRm">このスマホの中だけに保存します。地図を開くときだけ、Googleマップに送られます。</p></div></details>'
      +'<details class="sp-more"><summary><span>✉️ お問い合わせ<small>使い方・お支払い・解約のこと</small></span></summary><div class="sp-body"><p class="sp-ln">メールで受け付けています。2〜3日以内にお返事します。</p><a class="btnlike" href="mailto:'+MAIL+'?subject='+encodeURIComponent('保活アプリのお問い合わせ')+'">メールで問い合わせる</a><p class="sp-ln">解約は、「課金でできること」の「解約・支払い方法の変更」から、いつでもできます。</p></div></details>'
      +'<button type="button" class="sp-guide" id="spGuideBtn">📖 はじめての使い方を、もう一度見る</button>';
    v.prepend(w);
    document.getElementById('spRsave').addEventListener('click',function(){ p(R_KEY,{home:document.getElementById('spHome').value.trim(),work:document.getElementById('spWork').value.trim()}); document.getElementById('spRm').textContent='保存しました。園のカードの「くわしく」から使えます。'; if(window.HK&&HK.renderFind) HK.renderFind(); });
    document.getElementById('spGuideBtn').addEventListener('click',function(){ intro(true); });
    lineRender();
  }

  /* はじめての人への案内(3画面) */
  var IN_KEY='hoikatsu-improved-intro-v1';
  function intro(force){
    if(!force){ if(g(IN_KEY,null)) return; var vis=(window.HK&&HK.getVisits)?HK.getVisits():[]; if(vis.length||g(SC_KEY,null)){ p(IN_KEY,1); return; } }
    if(document.getElementById('spIntro')) return;
    var S=[['🧮','まずは、点数を確認','家庭の状況を選ぶだけで、区の点数表で、予想点数を計算します。約2〜3分です。'],
           ['🔍','通える園を探して、比べる','名前や住所で園を探して、前年の倍率や空きを見られます。見学メモで、園どうしを比べられます。'],
           ['📋','書類と締切を、もれなく','家庭に必要な書類のリストと、締切までの日数がわかります。夫婦で共有もできます。']];
    var i=0, o=document.createElement('div'); o.id='spIntro'; o.className='sp-intro'; o.setAttribute('role','dialog'); o.setAttribute('aria-modal','true');
    function draw(){ var s=S[i]; o.innerHTML='<div class="sp-ibox"><div class="sp-iic">'+s[0]+'</div><b>'+s[1]+'</b><p>'+s[2]+'</p><div class="sp-idots">'+S.map(function(_,k){return '<i'+(k===i?' class="on"':'')+'></i>';}).join('')+'</div><button type="button" class="primary" data-in="next">'+(i<S.length-1?'次へ':'はじめる')+'</button><button type="button" class="sp-iskip" data-in="skip">とばす</button></div>'; }
    o.addEventListener('click',function(e){ var b=e.target.closest('[data-in]'); if(!b) return; if(b.getAttribute('data-in')==='next'&&i<S.length-1){ i++; draw(); return; } o.remove(); p(IN_KEY,1); if(!force) go(0); });
    draw(); document.body.appendChild(o);
  }

  var busy=false;
  function run(){ if(busy) return; busy=true; try{ noOld(); today(); score(); paidOwned(); settings(); }catch(e){} busy=false; }
  var tm; new MutationObserver(function(){ clearTimeout(tm); tm=setTimeout(run,150); }).observe(document.body,{childList:true,subtree:true});
  run(); setTimeout(function(){ run(); if(window.HK&&HK.renderFind) HK.renderFind(); lineSync(); intro(false); },700);
})();
