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
      if(el.scrollHeight<=el.clientHeight+3){ el.classList.remove('sp-fold'); return; } /* 2行に収まる文は、たたまない */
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
})();

/* ===== 追加: 使いやすさの改善(2026-12-08) ===== */
(function(){
  'use strict';
  var MAIL = 'info@harikea.com';
  var APP = 'https://ponta04151207-eng.github.io/hoikatsu-app/simple/hoikatsu.html';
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
      if(sv&&sv.v) els.forEach(function(x){ if(!(x.id in sv.v)) return; var val=sv.v[x.id]; if(x.id==='round'&&val==='first'&&x.value==='second') return; if(x.type==='checkbox'||x.type==='radio') x.checked=!!val; else x.value=val; x.dispatchEvent(new Event('change',{bubbles:true})); x.dispatchEvent(new Event('input',{bubbles:true})); });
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
    if(!cc){ if(t) t.remove(); pl.classList.remove('sp-hide'); return; } /* 解約ずみ・期間切れの人は、購入コードの欄の「もう一度契約する」から申し込む */
    if(!t){ t=document.createElement('button'); t.type='button'; t.className='sp-plt'; t.textContent='プランを見る・変える ▾'; pl.before(t); pl.classList.add('sp-hide');
      t.addEventListener('click',function(){ var h=pl.classList.toggle('sp-hide'); t.textContent=h?'プランを見る・変える ▾':'プランをとじる ▴'; }); }
  }

  /* 設定: メール通知・通園・お問い合わせ・使い方 */
  function sendItems(){
    var X=window.HKX; if(!X) return [];
    var out=[];
    var ln=g(LN_KEY,{})||{}, v2=!!(ln.eve||ln.morn);
    X.events().forEach(function(e){ if(days(e.date)<0) return; if(e.kind==='締切') out.push({d:e.date,t:e.title,k:'deadline'}); else if(v2&&e.kind==='区') out.push({d:e.date,t:e.title,k:'ward'}); });
    X.custom().forEach(function(c){ if(c.date&&days(c.date)>=0) out.push({d:c.date,t:c.title,k:v2?'own':'deadline'}); });
    if(window.HK&&HK.getVisits) HK.getVisits().forEach(function(v){ if(!v.ex&&v.date&&days(v.date)>=0) out.push({d:v.date,t:v.name,k:'visit'}); });
    if(v2&&ln.fam&&window.HKFAM&&HKFAM.mailItems) out=out.concat(HKFAM.mailItems(60));
    return out.slice(0,150);
  }
  function api(path,body){ var X=window.HKX; return fetch(X.api+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}).then(function(r){ return r.json(); }); }
  var LN_KEY='hoikatsu-improved-mail-v1';
  function lineSync(){
    var X=window.HKX, tok=X&&X.tok(); if(!tok||!g(LN_KEY,null)) return;
    var items=sendItems(), sig=JSON.stringify(items); var ln=g(LN_KEY,{});
    if(ln.sig===sig&&Date.now()-(ln.t||0)<86400000) return;
    api('/mail/sync',{token:tok,items:items}).then(function(j){ if(j.on){ ln.sig=sig; ln.t=Date.now(); p(LN_KEY,ln); } else localStorage.removeItem(LN_KEY); }).catch(function(){});
  }
  window.HKmail={sync:function(){ var o=g(LN_KEY,null); if(o){ o.sig=''; o.t=0; p(LN_KEY,o); } lineSync(); lineRender(); }, api:api, key:LN_KEY};
  var MS_KEY='hoikatsu-improved-mailstep-v1';
  var mStep=0, mAddr='';
  (function(){ var o=g(MS_KEY,null); if(o&&o.t&&Date.now()-o.t<1800000){ mStep=o.s||0; mAddr=o.a||''; } })();
  function mSave(){ if(mStep) p(MS_KEY,{s:mStep,a:mAddr,t:Date.now()}); else localStorage.removeItem(MS_KEY); }
  var FLOW='<ol class="sp-flow"><li><b>メールアドレスを入れて</b>「確認の番号を送る」を押す</li><li>届いたメール<span>【保活アプリ】確認の番号</span>を開いて、<b>6けたの番号</b>を見る</li><li>この画面に戻って、<b>番号を入れて「登録する」</b>を押す</li></ol>';
  function lineRender(){
    var b=document.getElementById('spLine'); if(!b) return;
    var X=window.HKX, tok=X&&X.tok(), m='<p class="sp-lm" role="status"></p>';
    var l0=g(LN_KEY,null), v2=!!(l0&&(l0.eve||l0.morn));
    var what=v2?'<ul class="sp-lw">'+(l0.eve?'<li>前の日の夜8時: 明日の予定(締切・区の予定・見学'+(l0.fam?'・家族カレンダー':'')+')</li>':'')+(l0.morn?'<li>当日の朝7時: 今日の予定</li>':'')+'<li>お昼: 締切の7日前と、区の空き数を更新した日(毎月1日・15日)</li></ul><p class="sp-ln">予定がない日は届きません。時間や内容は、家族カレンダーの「家族・共有」で変えられます。</p>'
      :'<ul class="sp-lw"><li>締切の7日前・前日・当日</li><li>見学の前日</li><li>区の空き数を更新した日(毎月1日・15日)</li></ul><p class="sp-ln">お昼ごろに、お知らせがある日だけ届きます。</p><p class="sp-ln">📆 家族カレンダーの「家族・共有」で、前の日の夜8時・当日の朝7時のお知らせと、夫婦2人目のアドレスも選べます(有料)。</p>';
    if(!tok){ b.innerHTML=what+'<p class="sp-ln">👑 有料プランを購入すると、使えます。</p>'; return; }
    var ln=g(LN_KEY,null);
    if(ln){ b.innerHTML='<p class="sp-ok">✅ メールで通知を受け取っています</p><p class="sp-ln">送り先: '+esc(ln.email||'')+(ln.email2?'、'+esc(ln.email2):'')+'</p>'+(ln.eve||ln.morn?'<p class="sp-ln">📆 家族カレンダーのお知らせ: '+[ln.eve?'前の日の夜8時':'',ln.morn?'当日の朝7時':''].filter(Boolean).join('と')+'</p>':'')+what+'<button type="button" data-ln="off">通知をやめる</button><button type="button" data-ln="re">送り先を変える</button>'+m; return; }
    if(mStep===1){ b.innerHTML='<div class="sp-step"><span>2 / 3</span> <b>'+esc(mAddr)+'</b> に、確認のメールを送りました。メールの件名は「【保活アプリ】確認の番号: ○○○○○○」です。その<b>6けたの番号</b>を、下に入れてください。</div><p class="sp-ln">このあとアプリを閉じても、30分以内なら、ここから続けられます。</p><label class="field" for="spMc">確認の番号</label><input id="spMc" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="例: 123456"><button type="button" class="primary" data-ln="verify">登録する</button><button type="button" data-ln="back">アドレスを入れ直す</button><p class="sp-ln">届かないときは、迷惑メールのフォルダも見てください。</p>'+m; return; }
    b.innerHTML=what+'<p class="sp-fh">登録のしかた(約1分)</p>'+FLOW+'<label class="field" for="spMa">メールアドレス</label><input id="spMa" type="email" inputmode="email" autocomplete="email" placeholder="例: hoikatsu@example.com" value="'+esc(mAddr)+'"><button type="button" class="primary" data-ln="start">確認の番号を送る</button><p class="sp-ln">アドレスは、通知を送るためだけに使います。いつでも止められます。</p>'+m;
  }
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('[data-ln]'); if(!b) return;
    var k=b.getAttribute('data-ln'), X=window.HKX, tok=X.tok(), box=document.getElementById('spLine'), msg=box.querySelector('.sp-lm');
    function say(t){ if(msg) msg.textContent=t; }
    var ERR={address:'メールアドレスの形が、正しくないようです。',wait:'1分ほど待ってから、もう一度押してください。',inactive:'有料期間が終わっているため、登録できません。',send:'メールを送れませんでした。アドレスを確かめてください。',code:'番号が違います。メールの番号を、もう一度確かめてください。',expired:'番号の期限が切れました。もう一度、番号を送ってください。'};
    if(k==='start'){ mAddr=(document.getElementById('spMa').value||'').trim(); if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mAddr)){ say(ERR.address); return; } say('送っています…'); b.disabled=true;
      api('/mail/start',{token:tok,email:mAddr}).then(function(j){ if(!j.ok){ var er=new Error(j.error); er.detail=j.detail||''; throw er; } mStep=1; mSave(); lineRender(); var c=document.getElementById('spMc'); if(c) c.focus(); })
      .catch(function(err){ b.disabled=false; say((ERR[err.message]||'送れませんでした。あとで、もう一度試してください。')+(err.detail?' ('+String(err.detail).slice(0,120)+')':'')); });
    } else if(k==='verify'){ var c=(document.getElementById('spMc').value||'').trim(); say('確認しています…');
      api('/mail/verify',{token:tok,code:c}).then(function(j){ if(!j.ok) throw new Error(j.error); p(LN_KEY,{email:j.email,t:0}); mStep=0; mSave(); lineRender(); lineSync(); var m2=document.querySelector('#spLine .sp-lm'); if(m2) m2.textContent='✅ 登録できました。「登録しました」のメールも届きます。'; })
      .catch(function(err){ say(ERR[err.message]||'確認できませんでした。'); if(err.message==='expired'){ mStep=0; mSave(); setTimeout(lineRender,1500); } });
    } else if(k==='back'){ mStep=0; mSave(); lineRender();
    } else if(k==='off'||k==='re'){ if(k==='off'&&!confirm('メールの通知をやめますか?')) return;
      api('/mail/stop',{token:tok}).then(function(){ localStorage.removeItem(LN_KEY); mStep=0; lineRender(); if(k==='off'){ var m2=document.querySelector('#spLine .sp-lm'); if(m2) m2.textContent='通知をやめました。'; } }).catch(function(){ say('できませんでした。メールの「通知を止める」のリンクからも、止められます。'); });
    }
  });
  /* ほかの端末やメールのリンクで止めたときに、表示を合わせる */
  function mailCheck(){ var X=window.HKX, tok=X&&X.tok(); if(!tok||!g(LN_KEY,null)) return;
    api('/mail/status',{token:tok}).then(function(j){ if(j.on===false){ localStorage.removeItem(LN_KEY); lineRender(); } else if(j.email){ var o=g(LN_KEY,{}); if(o.email!==j.email||(o.email2||'')!==(j.email2||'')||!!o.eve!==!!j.eve||!!o.morn!==!!j.morn||!!o.fam!==!!j.fam){ o.email=j.email; o.email2=j.email2||''; o.eve=!!j.eve; o.morn=!!j.morn; o.fam=!!j.fam; p(LN_KEY,o); lineRender(); } } }).catch(function(){}); }
  function settings(){
    var v=document.getElementById('viewSet'); if(!v||document.getElementById('spSet')) return;
    var w=document.createElement('div'); w.id='spSet';
    var r=g(R_KEY,{});
    w.innerHTML='<details class="sp-more" id="spLineD"><summary><span>✉️ メールで通知を受け取る<small>締切・見学・空き数の更新を、メールでお知らせ(有料)</small></span></summary><div class="sp-body" id="spLine"></div></details>'
      +'<details class="sp-more" id="spRoute"><summary><span>🚃 自宅・勤務先(通園の時間)<small>園のカードから、通園の時間を調べられます</small></span></summary><div class="sp-body"><label class="field" for="spHome">自宅の住所・最寄り駅</label><input id="spHome" placeholder="例: 世田谷区桜新町1-1-1" value="'+esc(r.home||'')+'"><label class="field" for="spWork">勤務先の住所・最寄り駅</label><input id="spWork" placeholder="例: 渋谷駅" value="'+esc(r.work||'')+'"><button type="button" class="primary" id="spRsave">保存する</button><p class="sp-ln" id="spRm">このスマホの中だけに保存します。地図を開くときだけ、Googleマップに送られます。</p></div></details>'
      +'<details class="sp-more"><summary><span>✉️ お問い合わせ<small>使い方・お支払い・解約のこと</small></span></summary><div class="sp-body"><p class="sp-ln">メールで受け付けています。2〜3日以内にお返事します。</p><a class="btnlike" href="mailto:'+MAIL+'?subject='+encodeURIComponent('保活アプリのお問い合わせ')+'">メールで問い合わせる</a><p class="sp-ln">解約は、「課金でできること」の「解約・支払い方法の変更」から、いつでもできます。</p></div></details>'
      +'<button type="button" class="sp-guide" id="spGuideBtn">📖 はじめての使い方を、もう一度見る</button>';
    v.prepend(w);
    document.getElementById('spRsave').addEventListener('click',function(){ p(R_KEY,{home:document.getElementById('spHome').value.trim(),work:document.getElementById('spWork').value.trim()}); document.getElementById('spRm').textContent='保存しました。園のカードの「くわしく」から使えます。'; if(window.HK&&HK.renderFind) HK.renderFind(); });
    document.getElementById('spGuideBtn').addEventListener('click',function(){ p(HT_KEY,{}); intro(true); });
    lineRender();
  }

  /* はじめての案内の2枚目: 園どうしを比べた見本(架空の園と数字) */
  function cmpSample(){
    var G=['ひまわり','さくら','あおば'];
    var R=[['総合評価',['<span class="gb a">A</span>','<span class="gb b">B</span>','<span class="gb c">C</span>']],
           ['全希望の倍率',['1.8倍','3.2倍','2.4倍']],
           ['先生の雰囲気',['<i class="g">○</i>','<i class="g">○</i>','<i class="w">△</i>']],
           ['延長保育',['<i class="g">○</i>','<i class="b">✕</i>','<i class="g">○</i>']]];
    return '<div class="sp-isamp" aria-label="比べた画面の見本"><span class="sp-isamp-tag">見本</span><table><thead><tr><th></th>'+G.map(function(n){ return '<th>'+n+'<small>保育園</small></th>'; }).join('')+'</tr></thead><tbody>'
      +R.map(function(r){ return '<tr><th scope="row">'+r[0]+'</th>'+r[1].map(function(c){ return '<td>'+c+'</td>'; }).join('')+'</tr>'; }).join('')
      +'</tbody></table><small class="sp-isamp-n">架空の園と数字です。候補・比較で、このように並べて見られます。</small></div>';
  }
  /* はじめての案内の6枚目: スケジュールのカレンダーの見本(架空の予定) */
  function calSample(){
    var W=['月','火','水','木','金','土','日'];
    var D=[[18,[[3,'書類']]],[19,[[4,'見学']]],[20,[]],[21,[[5,'歯医者']]],[22,[[1,'締切'],[3,'依頼'],['m','他2件']]],[23,[[4,'見学']]],[24,[]]];
    return '<div class="sp-isamp sp-ical" aria-label="スケジュールの見本"><span class="sp-isamp-tag">見本</span><div class="sp-icw">'+W.map(function(w){ return '<i>'+w+'</i>'; }).join('')+'</div><div class="sp-icw">'
      +D.map(function(d){ return '<div class="sp-icd"><u>'+d[0]+'</u>'+d[1].map(function(x){ return '<b class="'+(x[0]==='m'?'more':'k'+x[0])+'">'+x[1]+'</b>'; }).join('')+'</div>'; }).join('')+'</div>'
      +'<div class="sp-icl"><span class="k1">締切</span><span class="k4">見学</span><span class="k3">やること</span><span class="k5">自分の予定</span></div>'
      +'<small class="sp-isamp-n">架空の予定です。👑 有料プランで使えます。家族カレンダーは、1人分の料金で夫婦2人で使えます。</small></div>';
  }
  /* はじめての案内: メールのお知らせの見本(架空の予定) */
  function mailSample(){
    return '<div class="sp-isamp sp-imail" aria-label="お知らせメールの見本"><span class="sp-isamp-tag">見本</span><small>前の日の夜8時に届くメール</small><b>【保活アプリ】明日が締切です</b><p>明日、1月27日(水)の予定です。</p><p>⏰ 締切: 二次選考 申込締切(郵送・オンライン)<br>・9:00 【ママ】さくら保育園に電話</p><small class="sp-isamp-n">架空の予定です。予定がない日は届きません。</small></div>';
  }
  /* はじめての人への案内 */
  var IN_KEY='hoikatsu-improved-intro-v1';
  function intro(force){
    if(!force){ if(g(IN_KEY,null)) return; var vis=(window.HK&&HK.getVisits)?HK.getVisits():[]; if(vis.length||g(SC_KEY,null)){ p(IN_KEY,1); return; } }
    if(document.getElementById('spIntro')) return;
    var S=[['🧮','まずは、点数を確認','家庭の状況を選ぶだけで、区の点数表で、予想点数を計算します。約2〜3分です。さらに、前回の倍率をもとに、あなたが入りやすい園の目安がわかります。'],
           ['🔍','通える園を探して、比べる','名前や住所で園を探して、前年の倍率や空きを見られます。見学メモで、園どうしを比べられます。',cmpSample()],
           ['🍼','急なときの、預け先も','「預け先を探す」で、病児・病後児保育、一時預かり、認可外の施設を、無料で探せます。近い順にも並べられます。'],
           ['🏠','認可に入れなかったときも','「認証保育所を探す」で、東京都の認証保育所を、家から近い順に探せます。区の補助で、保育料の多くが戻ります。'],
           ['🧸','親子で行ける遊び場も','「子どもの遊び場さがし」で、児童館・おでかけひろば・公園と、よみうりランドや動物園、水遊びできる場所などを、家から近い順に探せます。無料です。'],
           ['📋','書類と締切を、もれなく','家庭に必要な書類のリストと、締切までの日数がわかります。夫婦で共有もできます。'],
           ['📅','締切と予定を、カレンダーで','「スケジュール」で、区の締切までの日数と、やることがわかります。日付を押すと予定を入れられ、上のママ・パパなどのタブで人ごとにしぼれます。「リスト」で60日分をまとめて見られ、家族の予定もここに出るので、夫婦で同じ予定を見られます。',calSample()],
           ['🔔','締切や見学の日を、メールでお知らせ','家族カレンダーには、区の締切・結果の日・二次募集の日と、見学の日が自動で入ります。前の日の夜8時と当日の朝7時に、夫婦2人のアドレスへメールでお知らせします。👑 有料プランの機能です。',mailSample()]];
    var i=0, o=document.createElement('div'); o.id='spIntro'; o.className='sp-intro'; o.setAttribute('role','dialog'); o.setAttribute('aria-modal','true');
    function draw(){ var s=S[i]; o.innerHTML='<div class="sp-ibox"><div class="sp-iic">'+s[0]+'</div><b>'+s[1]+'</b><p>'+s[2]+'</p>'+(s[3]||'')+'<div class="sp-idots">'+S.map(function(_,k){return '<i'+(k===i?' class="on"':'')+'></i>';}).join('')+'</div><button type="button" class="primary" data-in="next">'+(i<S.length-1?'次へ':'はじめる')+'</button><button type="button" class="sp-iskip" data-in="skip">とばす</button></div>'; }
    o.addEventListener('click',function(e){ var b=e.target.closest('[data-in]'); if(!b) return; if(b.getAttribute('data-in')==='next'&&i<S.length-1){ i++; draw(); if(window.HKBACK) (function(n){ HKBACK.layer(function(){ return o.isConnected&&i>=n; },function(){ i=n-1; draw(); }); })(i); return; } o.remove(); p(IN_KEY,1); setTimeout(function(){ tour(); },250); });
    draw(); document.body.appendChild(o);
  }

  /* 最終点検(2026-12-22)の直し */
  function polish(){
    var X=window.HKX, trial=X&&X.trial?X.trial():true, tok=X&&X.tok();
    /* 販売を始めたあとは、「お試し」「購入受付前」の文を出さない */
    if(!trial){
      document.querySelectorAll('.ux-trial').forEach(function(e){ e.style.setProperty('display','none','important'); });
      document.querySelectorAll('.ux-honest').forEach(function(e){ if(/購入受付前/.test(e.textContent)){ e.style.display='none'; var t=e.nextElementSibling; if(t&&t.classList.contains('sp-tg')) t.style.display='none'; } });
    }
    /* まだ買っていない人には、解約ボタンを出さない(説明の文は残す) */
    document.querySelectorAll('.ux-terms [data-portal]').forEach(function(bt){
      var n=bt.nextElementSibling, hide=!tok;
      bt.style.display=hide?'none':'';
      if(n&&n.classList.contains('ux-cancel-n')){ n.style.display=hide?'none':''; var t=n.nextElementSibling; if(t&&t.classList.contains('sp-tg')) t.style.display=hide?'none':''; }
    });
    /* 以前のアプリからの引き継ぎは、たたむ */
    var mg=document.getElementById('uxMigrate');
    if(mg&&!mg.closest('.sp-mig')){
      var h3=mg.previousElementSibling; while(h3&&h3.tagName!=='H3') h3=h3.previousElementSibling;
      if(h3){ var d=document.createElement('details'); d.className='sp-mig'; d.innerHTML='<summary>以前のアプリを使っていた方へ(記録の引き継ぎ)</summary>';
        h3.before(d); var n=h3, stop=document.getElementById('uxMigrateMsg');
        while(n){ var nx=n.nextElementSibling; d.appendChild(n); if(n===stop) break; n=nx; }
        h3.style.display='none'; }
    }
    /* 小さすぎる文字を、読める大きさにする */
    document.querySelectorAll('main *, #uxHome *, section *, .card *').forEach(function(e){
      if(e.dataset.spfz||!e.offsetParent) return;
      if(e.closest('nav,table,.cal,.calgrid,svg,.sp-badge,.sp-pill,.sp-start,.badge')) return;
      var has=false; for(var i=0;i<e.childNodes.length;i++){ var c=e.childNodes[i]; if(c.nodeType===3&&c.textContent.trim().length>3){ has=true; break; } }
      if(!has) return; e.dataset.spfz='1';
      var f=parseFloat(getComputedStyle(e).fontSize); if(f<12) e.style.setProperty('font-size','12px','important');
    });
  }
  /* ===== 使ってみて直したところ(2026-12-24) ===== */
  /* 園カード: 自分の点数での、入りやすさの目安(有料。無料は候補に入れた1園だけ) */
  window.HKEASE=function(f,prem){
    if(!window.HK||!HK.ease||!g(SC_KEY,null)) return '';
    var mine=HK.getVisits().some(function(v){ return !v.ex&&v.name===f[1]&&v.area===f[0]; });
    if(!prem&&!mine) return '';
    var e=HK.ease(f); if(!e) return '';
    return '<div class="sp-ez '+e.k+'"><span>あなたの点数だと</span><b>'+({easy:'入りやすい',mid:'ふつう',hard:'厳しい'}[e.k])+'</b><small>目安</small><em>「入りやすい」でも、必ず入れるとは限りません。</em></div>';
  };
  /* 園の「くわしく」: あなたの点数だと、この園は(有料。無料は候補に入れた1園だけ。ほかの園はぼかして見せる) */
  window.HKEZD=function(f,prem){
    if(!window.HK||!HK.ease) return '';
    var H='<div class="sp-ezd-h">あなたの点数だと、この園は</div>';
    if(!g(SC_KEY,null)) return '<div class="sp-ezd">'+H+'<p class="sp-ezd-w">点数を入れると、この園の入りやすさの目安が出ます。</p><button type="button" class="primary" data-ezd="score">🧮 点数を入れる(約2〜3分)</button></div>';
    var mine=HK.getVisits().some(function(v){ return !v.ex&&v.name===f[1]&&v.area===f[0]; });
    if(!prem&&!mine){
      /* 本当の結果は画面に入れない(ぼかしの下は、いつも同じ見本の文) */
      return '<div class="sp-ezd lock">'+H+'<div class="sp-ezd-bw"><span class="sp-ezd-pin">🔒 有料プラン</span><div class="sp-ezd-blur" aria-hidden="true"><div class="sp-ezd-v mid"><b>ふつう</b><small>目安</small></div><p class="sp-ezd-w">あなたの点数は、昨年この地域に入園した人の中で真ん中あたり。昨年の全希望は2.5倍でした。</p><div class="sp-ezd-bar"><i style="flex:3"></i><i class="me" style="flex:2"></i><i style="flex:4"></i></div></div></div>'
        +'<div class="sp-ezd-lk"><b>👑 この園の入りやすさは、有料プランで見られます</b><small>無料では、候補に入れた1園だけ見られます</small><button type="button" class="primary" data-ezd="paid">有料プランを見る</button></div></div>';
    }
    var e=HK.ease(f);
    if(!e) return '<div class="sp-ezd">'+H+'<p class="sp-ezd-w">この園は、区が公表している人数が少ないため、目安を出せません。</p></div>';
    var sc=HK.total?HK.total():null;
    var tx=function(x){ return (x<10?x.toFixed(1):String(Math.round(x)))+'倍'; }, ws=[];
    if(e.pp!==null&&e.pp!==undefined) ws.push('あなたの点数は、昨年この地域に入園した人の中で'+(e.pp>=0.6?'高め':e.pp>=0.35?'真ん中あたり':'低め')+'です。');
    if(e.r2!==null&&e.r2!==undefined) ws.push('昨年の全希望は'+tx(e.r2)+'でした。');
    var why=ws.length?ws.join(''):e.why+'。';
    return '<div class="sp-ezd">'+H+'<div class="sp-ezd-v '+e.k+'"><b>'+e.l+'</b><small>目安</small></div>'
      +'<p class="sp-ezd-w">'+(sc!==null?'予想点数 '+sc+'点。':'')+esc(why)+'</p>'
      +'<p class="sp-ezd-n">地域全体の昨年の点数の分布と、この園の昨年の倍率から出した目安です。「入りやすい」でも、必ず入れるとは限りません。</p></div>';
  };
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('[data-ezd]'); if(!b) return;
    if(b.getAttribute('data-ezd')==='score'){ go(0); window.scrollTo(0,0); return; }
    tabSet(); setTimeout(function(){ var a=document.querySelector('.ux-subnav [data-target="tabPaid"]'); if(a) a.click(); },80);
  });
  function setHtml(el,h){ if(el.dataset.h!==h){ el.dataset.h=h; el.innerHTML=h; } }
  function better(){
    var X=window.HKX, trial=X&&X.trial?X.trial():true, sc=g(SC_KEY,null);
    var vis=(window.HK&&HK.getVisits)?HK.getVisits().filter(function(v){return !v.ex;}):[];
    /* 園の名前検索を一番上へ */
    var sf=document.getElementById('secFind'), fn=sf&&sf.querySelector('.fname'), h2=sf&&sf.querySelector('h2');
    if(fn&&h2&&h2.nextElementSibling!==fn) h2.after(fn);
    /* 入りやすさの案内(一覧の上に1つだけ) */
    var fc=document.getElementById('fCount');
    if(fc){ var n=document.getElementById('spEzN'); if(!n){ n=document.createElement('button'); n.type='button'; n.id='spEzN'; n.className='sp-ezn'; fc.after(n); }
      var free=window.HK_PREMIUM===false, hd=!!sc&&!free;
      if(n.hidden!==hd) n.hidden=hd; n.dataset.k=sc?'paid':'score';
      setHtml(n,sc?'👑 全部の園に「あなたの点数での入りやすさ」を出す(有料)<small>無料では、候補に入れた1園だけ見られます ›</small>':'🧮 点数を入れると、園ごとの「入りやすさ」が出ます ›'); }
    /* 下のメニューに、候補の数 */
    var nb=document.querySelector('nav [data-go="candidates"]');
    if(nb){ var q=nb.querySelector('.sp-cnt'); if(!vis.length){ if(q) q.remove(); } else { if(!q){ q=document.createElement('span'); q.className='sp-cnt'; nb.appendChild(q); } if(q.textContent!==String(vis.length)) q.textContent=vis.length; } }
    /* ホーム: 自分のまとめ */
    var td=document.getElementById('spToday');
    if(td){ var m=document.getElementById('spMine'); if(!m){ m=document.createElement('div'); m.id='spMine'; m.className='sp-mine'; td.after(m); }
      var d=X&&X.docs?X.docs():null;
      setHtml(m,'<button type="button" data-spgo="0"><small>予想点数</small><b>'+(sc?HK.total()+'<i>点</i>':'未入力')+'</b></button><button type="button" data-spgo="2"><small>候補の園</small><b>'+vis.length+'<i>園</i></b></button><button type="button" data-spgo="4"><small>書類</small><b>'+(d?d.done+'<i>/'+d.all+'</i>':'―')+'</b></button>'); }
    /* 結果: 入力例のままなら、はっきり知らせる */
    var s3=document.getElementById('s3'), ex=document.getElementById('spEx');
    if(s3){ if(sc){ if(ex) ex.remove(); } else if(!ex){ ex=document.createElement('div'); ex.id='spEx'; ex.className='sp-ex'; ex.innerHTML='<b>⚠️ これは入力例の点数です</b><p>まだ、ご家庭の状況が入っていません。</p><button type="button" class="primary" data-ex="edit">状況を入れる</button><button type="button" data-ex="ok">このままで合っている</button>'; s3.prepend(ex); } }
    /* 比較の表: まだ1つも書いていない行は、たたむ */
    document.querySelectorAll('#hkAll table.cmp, #vCmp table.cmp').forEach(function(t){
      if(t.dataset.spr) return; t.dataset.spr='1'; var k=0;
      t.querySelectorAll('tbody tr').forEach(function(r){ var c=r.querySelectorAll('td'); if(!c.length) return; for(var i=0;i<c.length;i++){ var x=c[i].textContent.replace(/[\s―—\-]/g,''); if(x&&x!=='○0△0✕0') return; } r.classList.add('sp-emp'); k++; });
      if(k){ var b=document.createElement('button'); b.type='button'; b.className='sp-empb'; b.textContent='まだ書いていない項目('+k+')を見る ▾'; b.addEventListener('click',function(){ var o=t.classList.toggle('sp-all'); b.textContent=o?'書いていない項目をかくす ▴':'まだ書いていない項目('+k+')を見る ▾'; }); (t.closest('.tblwrap')||t).after(b); }
    });
    /* 比較の「園を追加」は、たたむ(園を探すから足すのが基本) */
    var ca=document.querySelector('#secCmp .cmpadd');
    if(ca&&!ca.closest('.sp-more')){ var dt=document.createElement('details'); dt.className='sp-more'; dt.innerHTML='<summary><span>園の名前で足す</span></summary><div class="sp-body"></div>'; ca.before(dt); dt.querySelector('.sp-body').appendChild(ca); }
    /* 設定: バックアップは下へ */
    var mg=document.getElementById('uxMigrate'), vs=document.getElementById('viewSet');
    if(mg&&vs){ var ac=document.getElementById('uxAccount'), bx=mg;
      if(ac&&ac.contains(mg)){ while(bx.parentElement!==ac) bx=bx.parentElement; } else bx=null;
      if(bx&&!bx.classList.contains('ux-subnav')){ bx.classList.add('sp-bk'); vs.after(bx); } }
    /* 販売を始めたら、「お試し中」を出さない */
    if(!trial){ document.querySelectorAll('.badge').forEach(function(e){ if(/お試し中/.test(e.textContent)&&e.style.display!=='none') e.style.display='none'; });
      document.querySelectorAll('#hkPlus .hint').forEach(function(e){ if(/お試しで全員/.test(e.textContent)&&e.style.display!=='none') e.style.display='none'; }); }
  }
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('[data-ex],#spEzN'); if(!b) return;
    if(b.id==='spEzN'){ if(b.dataset.k==='score') go(0); else { tabSet(); setTimeout(function(){ var a=document.querySelector('.ux-subnav [data-target="tabPaid"]'); if(a) a.click(); },80); } return; }
    if(b.dataset.ex==='ok'){ document.getElementById('round').dispatchEvent(new Event('change',{bubbles:true})); better(); today(); }
    else { document.getElementById('back2').click(); document.getElementById('back1').click(); window.scrollTo(0,0); }
  });

  /* 無料のときのスケジュール画面: できることと、小さな見本(架空の予定) */
  function schedFree(){
    var W=['月','火','水','木','金','土','日'];
    var D=[[18,[[3,'書類']]],[19,[[6,'パパ出張']]],[20,[[4,'見学']]],[21,[]],[22,[[1,'締切'],[7,'ママ残業']]],[23,[[5,'健診']]],[24,[]]];
    return '<div class="sp-sfree"><b class="sp-sf-h">📅 スケジュールでできること</b><ul>'
      +'<li>区の締切までの日数と、やることがわかる</li>'
      +'<li>見学や自分の予定を、日付を押して入れられる</li>'
      +'<li>夫婦・子どもの予定も、同じカレンダーに出る</li>'
      +'<li>前の日の夜と当日の朝に、予定をメールでお知らせ</li></ul>'
      +'<div class="sp-isamp sp-ical" aria-label="スケジュールの見本"><span class="sp-isamp-tag">見本</span><div class="sp-icw">'+W.map(function(w){ return '<i>'+w+'</i>'; }).join('')+'</div><div class="sp-icw">'
      +D.map(function(d){ return '<div class="sp-icd"><u>'+d[0]+'</u>'+d[1].map(function(x){ return '<b class="k'+x[0]+'">'+x[1]+'</b>'; }).join('')+'</div>'; }).join('')+'</div>'
      +'<div class="sp-icl"><span class="k1">締切</span><span class="k4">見学</span><span class="k3">やること</span><span class="k5">自分の予定</span><span class="k6">パパ</span><span class="k7">ママ</span></div>'
      +'<small class="sp-isamp-n">架空の予定です。有料プランにすると、このように見られます。</small></div></div>';
  }
  /* スケジュールの画面: 夫婦の共有カレンダーとして使えることを、カレンダーの上で目立たせる */
  function famBanner(){
    var cal=document.getElementById('hkCal'), v=document.getElementById('viewSched'), paid=!!cal, at=cal&&(document.getElementById('fcSched')||cal);
    /* 見る用: ?freeview=1 のときは、有料の人でも無料の人の枠を出す(購入の記録は変えない) */
    if(paid&&/[?&]freeview=1/.test(location.search)){ paid=false; at=v&&v.querySelector('.panel'); }
    if(!at&&v) at=[].filter.call(v.querySelectorAll('.panel'),function(x){ return /この機能は、有料版です/.test(x.textContent)&&/スケジュール/.test(x.textContent); })[0];
    var d=document.getElementById('spFamB');
    if(!at){ return; }
    if(d&&d.nextElementSibling===at&&d.dataset.paid===String(paid)) return;
    if(!d){ d=document.createElement('div'); d.id='spFamB'; d.className='sp-famb'; }
    d.dataset.paid=String(paid);
    var pr=esc(window.PRICE||'6ヶ月 2,450円 / 毎月 490円(税込)');
    d.innerHTML='<span class="sp-famb-i" aria-hidden="true">👫</span><span class="sp-pill sp-famb-p">👑 有料プラン</span><b>夫婦の共有カレンダーとして使えます</b>'
      +(paid?'<p>有料プランの機能です。家族カレンダーの予定も、このカレンダーに出ます。夫婦の同期をすると、2人のスマホにそろいます。</p><p class="sp-famb-pr">料金は1人分(<span>'+pr+'</span>)で、夫婦2人で使えます。相手は招待のコードで、料金なしで参加できます。</p><div class="sp-famb-b"><button type="button" class="primary" data-famb="sync">👫 夫婦で同期する(相手を招待)</button></div>'
        :'<p>有料プランの機能です。締切・見学・自分の予定を、夫婦2人のスマホで同じように見られます。</p><p class="sp-famb-pr">料金は1人分(<span>'+pr+'</span>)で、夫婦2人で使えます。相手は招待のコードで、料金なしで参加できます。</p>'+schedFree());
    at.before(d);
  }
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('[data-famb]'); if(!b) return;
        var nb=document.querySelector('nav [data-go="candidates"]'); if(nb) nb.click();
    function toSync(){ var x=document.getElementById('hkD5'); if(x){ x.open=true; window.scrollTo(0,Math.max(0,window.scrollY+x.getBoundingClientRect().top-10)); } }
    setTimeout(toSync,400);
    [900,1500].forEach(function(ms){ setTimeout(function(){ if(window.scrollY<30) toSync(); },ms); });
  });
  /* 下の「スケジュール」(とホームのスケジュールのボタン)を押したら、スケジュールを画面の一番上に出す */
  function schedTop(n){
    var v=document.getElementById('viewSched'), pn=v&&v.querySelector('.panel'), fb=document.getElementById('spFamB');
    var t=pn; if(fb&&v&&v.contains(fb)&&pn&&(fb.compareDocumentPosition(pn)&Node.DOCUMENT_POSITION_FOLLOWING)) t=fb;
    if(!t||!t.offsetParent){ if(n<6) setTimeout(function(){ schedTop(n+1); },150); return; }
    window.scrollTo(0,Math.max(0,window.scrollY+t.getBoundingClientRect().top-10));
  }
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('nav button,nav a,#uxHome .rm-sched'); if(!b) return;
    if(!b.classList.contains('rm-sched')&&!/スケジュール/.test(b.textContent)) return;
    setTimeout(function(){ famBanner(); schedTop(0); },250);
    /* 画面の描き直しで一番上に戻ったときだけ、もう一度合わせる(自分で動かしたときは、そのまま) */
    [700,1300].forEach(function(ms){ setTimeout(function(){ famBanner(); if(window.scrollY<30) schedTop(6); },ms); });
  });
  /* ===== 画面を指さす案内(はじめての人) ===== */
  var HT_KEY='hoikatsu-improved-hints-v1';
  function navBtns(){ return [].slice.call(document.querySelectorAll('nav button,nav a')); }
  function tour(){
    if(document.getElementById('spTour')) return;
    var hb=navBtns()[0]; if(hb) hb.click();
    var S=[
      {q:'#spToday',t:'いま、やること',d:'ここに、次にやることが1つだけ出ます。まずは、このボタンから点数を確認します。'},
      {q:'#uxHome .ux-roadmap',t:'進める順番',d:'点数 → 園を探す → 見学して比べる → 希望順 → 書類、の順に進めます。どこからでも押せます。'},
      {q:'#uxHome .rm-azuke:not(.rm-sched):not(.rm-niji):not(.rm-ninsho)',t:'🍼 預け先を探す',d:'子どもが病気のときの病児保育や、用事があるときの一時預かりを、ここから探せます。無料です。'},
      {q:'#nsRm',t:'🏠 認証保育所を探す',d:'認可に入れなかったときの預け先として、東京都の認証保育所を、家から近い順に探せます。園の名前や場所は無料、保育料の目安は有料です。'},
      {q:'#abRm',t:'🧸 子どもの遊び場さがし',d:'児童館・おでかけひろば・公園・区外の遊園地や動物園・水遊びできる場所を、種類や場所でしぼって、家から近い順に探せます。無料です。'},
      {q:'#fcRm',t:'📆 家族カレンダー',d:'夫婦・子どもの予定を1つにまとめます。区の締切・結果の日・見学の日は自動で入り、前の日の夜8時と当日の朝7時に、夫婦2人へメールでお知らせします。有料です。'},
      {q:'#uxHome .rm-sched',t:'📅 スケジュール',d:'区の締切までの日数と、やることがわかります。日付を押すと予定を入れられ、上のタブで人ごとにしぼれます。家族の予定もここに出る夫婦の共有カレンダーで、1人分の料金で2人で使えます。有料です。'},
      {q:'nav',t:'下のメニュー',d:'いつでも、ここから行きたい画面に移れます。左右に動かすと「預け先を探す」「遊び場さがし」「設定」もあります。「設定」には、通知と使い方があります。'}
    ];
    var i=0, w=document.createElement('div'); w.id='spTour'; w.className='sp-tour';
    w.innerHTML='<div class="sp-thole"></div><div class="sp-ttip" role="dialog" aria-live="polite"></div>';
    document.body.appendChild(w);
    var hole=w.querySelector('.sp-thole'), tip=w.querySelector('.sp-ttip');
    function end(){ w.remove(); window.removeEventListener('resize',place); var h=g(HT_KEY,{}); h._tour=1; p(HT_KEY,h); window.scrollTo(0,0); }
    function place(){
      var el=document.querySelector(S[i].q); if(!el||!el.offsetParent&&S[i].q!=='nav'){ next(); return; }
      var r=el.getBoundingClientRect(), pad=6, H=window.innerHeight;
      hole.style.cssText='left:'+(r.left-pad)+'px;top:'+(r.top-pad)+'px;width:'+(r.width+pad*2)+'px;height:'+(r.height+pad*2)+'px';
      tip.innerHTML='<span class="sp-tn">'+(i+1)+' / '+S.length+'</span><b>'+S[i].t+'</b><p>'+S[i].d+'</p><div class="sp-tb"><button type="button" class="sp-tskip" data-tr="skip">とばす</button><button type="button" class="primary" data-tr="next">'+(i<S.length-1?'次へ':'はじめる')+'</button></div>';
      var th=tip.offsetHeight, below=r.bottom+pad+12, above=r.top-pad-12-th;
      var top=(below+th<H-8)?below:(above>8?above:Math.max(8,H-th-8));
      tip.style.top=top+'px';
    }
    function show(){
      var el=document.querySelector(S[i].q); if(!el){ next(); return; }
      if(S[i].q!=='nav'){ var r=el.getBoundingClientRect(), y=window.scrollY+r.top-Math.max(70,(window.innerHeight-Math.min(r.height,window.innerHeight*0.5))/2-90); window.scrollTo(0,Math.max(0,y)); }
      setTimeout(place,60);
    }
    function next(){ i++; if(i>=S.length){ end(); return; } show(); }
    w.addEventListener('click',function(e){ var b=e.target.closest('[data-tr]'); if(!b) return; if(b.getAttribute('data-tr')==='skip') end(); else { next(); if(w.isConnected&&window.HKBACK) (function(n){ HKBACK.layer(function(){ return w.isConnected&&i>=n; },function(){ i=n-1; setTimeout(show,120); }); })(i); } });
    window.addEventListener('resize',place);
    show();
  }

  /* ===== タブごとの、はじめてのヒント(1回だけ) ===== */
  var HINTS=[
    [/園を探す/,'🔍 園を探す','上の欄に園の名前を入れると、すぐ探せます。カードの「くわしく」で、空き・点数・見学予約が開きます。'],
    [/候補/,'💗 候補・比較','気になる園を入れると、見学メモを書いて、園どうしを比べられます。1園までは無料です。'],
    [/申込み準備/,'✅ 申込み準備','家庭の状況を選ぶと、予想の点数が出ます。入れた内容は残るので、途中でやめても続きからできます。'],
    [/スケジュール/,'📅 スケジュール','締切までの日数と、やることがわかります。日付を押すと、自分の予定も入れられます。','<div class="sp-hfam"><b>👫 夫婦の共有カレンダーとして使えます</b><small>1人が有料プランなら、相手は招待のコードで、料金なしで同じ予定を見られます。区の締切や見学の日は自動で入り、前の日の夜と当日の朝に、メールでも届きます。</small></div>'],
    [/設定/,'⚙️ 設定','メールの通知、通園の時間、バックアップは、ここにあります。使い方も、もう一度見られます。']
  ];
  function hint(label){
    if(document.getElementById('spIntro')||document.getElementById('spTour')) return;
    var h=g(HT_KEY,{}); if(!h._tour) return;
    for(var k=0;k<HINTS.length;k++){ if(HINTS[k][0].test(label)){
      if(h['t'+k]) return; h['t'+k]=1; p(HT_KEY,h);
      var old=document.getElementById('spHint'); if(old) old.remove();
      var d=document.createElement('div'); d.id='spHint'; d.className='sp-hint'; d.setAttribute('role','status');
      d.innerHTML='<b>'+HINTS[k][1]+'</b><p>'+HINTS[k][2]+'</p>'+(HINTS[k][3]||'')+'<button type="button" class="primary">わかった</button>';
      d.querySelector('button').addEventListener('click',function(){ d.remove(); });
      document.body.appendChild(d); return; } }
  }
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('nav button,nav a'); if(!b) return;
    var old=document.getElementById('spHint'); if(old) old.remove();
    var t=b.textContent; setTimeout(function(){ hint(t); },350);
  });
  /* 前から使っている人には、案内もヒントも出さない */
  (function(){ var h=g(HT_KEY,null); if(h) return; var vis=(window.HK&&HK.getVisits)?HK.getVisits():[];
    if(g(IN_KEY,null)||vis.length||g(SC_KEY,null)){ var o={_tour:1}; HINTS.forEach(function(_,k){ o['t'+k]=1; }); p(HT_KEY,o); } })();

  /* 空き更新アラートを目立たせる: 候補・比較のいちばん上とホームに、入口のカード。下の欄も一番上に出す */
  function alertNext(){ var t=new Date(), d=t.getDate(), m=t.getMonth(), y=t.getFullYear(); if((d===1||d===15)&&t.getHours()<11) return 'きょう(午前10時ごろ)'; var n=d<15?new Date(y,m,15):new Date(y,m+1,1); return (n.getMonth()+1)+'月'+n.getDate()+'日('+'日月火水木金土'[n.getDay()]+')'; }
  function alertCnt(){ try{ var w=JSON.parse(localStorage.getItem('hoikatsu-improved-watchlist-v1')||'null'); if(Array.isArray(w)) return w.length; }catch(e){} return (window.HK&&HK.getVisits?HK.getVisits():[]).filter(function(v){return !v.ex&&v.fac;}).length; }
  function alertOpen(){ var here=document.body.dataset.ux==='candidates', cb=document.querySelector('.ux-nav [data-go="candidates"]'), tv=document.getElementById('tabVisit'); if(!here){ if(cb) cb.click(); else if(tv) tv.click(); } setTimeout(function(){ var d=document.getElementById('hkD7'); if(d){ d.open=true; d.scrollIntoView({block:'start',behavior:'smooth'}); } },here?30:750); }
  function alertPop(){
    var paid=!!window.HK_PREMIUM, n=alertCnt(), nx=alertNext();
    var st=paid?(n?'<em class="on">オン・'+n+'園</em>':'<em>園がまだありません</em>'):'<em class="pd">👑 有料プラン</em>';
    var html='<span class="spa-ic">🔔</span><span class="spa-t"><b>空き更新アラート '+st+'</b><small>候補の園の空き数が変わったら、アプリを開いたときに一番上でお知らせします。次の更新は <strong>'+nx+'</strong></small></span><span class="spa-go">'+(paid?(n?'見る・変える':'園を選ぶ'):'くわしく')+' ›</span>';
    var sub=document.querySelector('#uxCandidates .ux-subnav');
    if(sub){ var c=document.getElementById('spAlertC'); if(!c){ c=document.createElement('button'); c.type='button'; c.id='spAlertC'; c.className='sp-alert'; c.addEventListener('click',alertOpen); sub.after(c); } if(c.dataset.h!==html){ c.dataset.h=html; c.innerHTML=html; } }
    var mine=document.getElementById('spMine');
    if(mine){ var hm=document.getElementById('spAlertH'), hh='<span class="spa-ic">🔔</span><span class="spa-t"><b>空き更新アラート '+st+'</b><small>次の更新は <strong>'+nx+'</strong>。空きが変わった園は、ここの上に出ます</small></span><span class="spa-go">›</span>';
      if(!hm){ hm=document.createElement('button'); hm.type='button'; hm.id='spAlertH'; hm.className='sp-alert sm'; hm.addEventListener('click',alertOpen); mine.after(hm); } if(hm.dataset.h!==hh){ hm.dataset.h=hh; hm.innerHTML=hh; } }
    var d7=document.getElementById('hkD7'), pl=document.getElementById('hkPlus');
    if(d7){ d7.classList.add('sp-d7'); var f=d7.parentNode&&d7.parentNode.querySelector('details.plus'); if(f&&f!==d7) d7.parentNode.insertBefore(d7,f); }
  }
  var busy=false;
  function run(){ if(busy) return; busy=true; try{ famBanner(); }catch(e){} try{ alertPop(); }catch(e){} try{ noOld(); today(); score(); paidOwned(); settings(); polish(); better(); }catch(e){} busy=false; }
  var tm; new MutationObserver(function(){ clearTimeout(tm); tm=setTimeout(run,150); }).observe(document.body,{childList:true,subtree:true});
  run(); setTimeout(function(){ run(); if(window.HK&&HK.renderFind) HK.renderFind(); lineSync(); mailCheck(); intro(false); },700);
})();
