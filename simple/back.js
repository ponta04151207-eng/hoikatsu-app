/* 「戻る」で、いつも1つ前に戻る。
   ページの移動だけでなく、点数の1→2→結果、園の詳細、折りたたみ、入力フォーム、検索からの移動も、1つずつ戻る。
   S = たどった順。page: ページ / layer: ページの中で開いたもの(alive=まだ開いているか, undo=閉じる) */
(function(){
  if(!window.history||!history.pushState||!window.MutationObserver) return;
  var b=document.body, $=function(i){ return document.getElementById(i); };
  var S=[], cur=0, popping=false, silent=0, queue=[], lastY=0, gest=0, pushedGest=-1, clicked=null;
  function step(){ for(var n=1;n<=3;n++){ var e=$('s'+n); if(e&&!e.hidden) return n; } return 1; }
  function key(){ var p=b.dataset.ux||'home', f=b.dataset.focus||''; if(p==='home') return 'home||'; return p+'|'+f+'|'+(p==='prepare'&&/tabIndex|tabAdv/.test(f)?step():''); }
  function state(i){ var s=S[i]; return {hk3:1,i:i,key:s.key,y:s.y||0,layer:s.layer?1:0}; }
  function save(){ try{ history.replaceState(state(cur),'',location.href); }catch(e){} }
  function push(s){
    if(silent){ queue.push(s); return; }
    S[cur].y=lastY; save(); S.length=cur+1; S.push(s); cur++; s.y=0;
    try{ history.pushState(state(cur),'',location.href); }catch(e){} pill();
  }
  function layer(alive,undo,extra){ var s={key:key(),layer:true,alive:alive,undo:undo}; for(var k in extra||{}) s[k]=extra[k]; push(s); }
  /* 自分で閉じたものは、たどった順からも消す(戻るが空振りしないように) */
  function settle(){
    if(popping||silent) return; var n=0; while(cur-n>0&&S[cur-n]&&S[cur-n].layer&&!S[cur-n].alive()) n++;
    if(n){ silent=1; history.go(-n); setTimeout(function(){ if(silent) flush(); },800); }
  }
  function flush(){ silent=0; var q=queue; queue=[]; q.forEach(push); pill(); }
  function pageCheck(){
    if(popping) return; var k=key(), pk=S[cur].key; if(k===pk) return;
    /* 1回押しただけで画面が2回変わるときは、1つと数える */
    if(pushedGest===gest&&!S[cur].layer){ S[cur].key=k; save(); return; }
    pushedGest=gest; push({key:k}); lastY=0;
  }

  var st0=history.state, nt=(performance.getEntriesByType&&performance.getEntriesByType('navigation')[0]||{}).type;
  var again=st0&&st0.hk3&&(nt==='back_forward'||nt==='reload');
  if(st0&&st0.hk3) cur=st0.i||0;
  S[cur]={key:again?st0.key:key(),y:again?st0.y:0};
  if('scrollRestoration' in history) try{ history.scrollRestoration='manual'; }catch(e){}
  addEventListener('scroll',function(){ if(!popping) lastY=pageYOffset; },{passive:true});

  /* k の画面を開く */
  function openPage(k){
    if(key()===k) return false; var a=k.split('|');
    window.__uxKeepScroll=true; clearTimeout(openPage.t); openPage.t=setTimeout(function(){ window.__uxKeepScroll=false; },900);
    if((b.dataset.ux||'home')+'|'+(a[0]==='home'?'':b.dataset.focus||'')!==a[0]+'|'+a[1]){
      var x=document.createElement('button'); x.hidden=true; x.dataset.go=a[0]; if(a[0]!=='home'&&a[1]) x.dataset.target=a[1];
      b.appendChild(x); x.click(); x.remove(); }
    if(a[2]&&window.HK&&HK.step&&step()!==+a[2]) HK.step(+a[2]);
    return true;
  }
  function backTo(y,wait){
    (wait?[0,90,300]:[0,60]).forEach(function(t){ setTimeout(function(){ scrollTo(0,y); lastY=y; },t); });
    setTimeout(function(){ popping=false; S[cur].key=key(); save(); pill(); settle(); },wait?340:90);
  }
  if(again&&st0.key!==key()){ popping=true; setTimeout(function(){ openPage(st0.key); backTo(st0.y||0,true); },60); } else save();

  addEventListener('popstate',function(e){
    var s=e.state&&e.state.hk3?e.state:{i:0,key:'home||',y:0}, t=s.i, from=cur;
    if(silent){ cur=t; if(!S[t]) S[t]={key:s.key,y:s.y}; flush(); return; }
    var changed=false;
    for(var k=from;k>t;k--){ var o=S[k]; if(!o||!o.layer) continue;
      if(!o.alive()) continue;
      if(o.ask&&!o.ask()){ cur=k; S.length=k+1; try{ for(var j=t+1;j<=k;j++) history.pushState(state(j),'',location.href); }catch(_){} pill(); return; }
      popping=true; o.undo(); changed=true; }
    popping=true; cur=t;
    if(!S[t]) S[t]=s.layer?{key:s.key,y:s.y,layer:true,alive:function(){return false;},undo:function(){}}:{key:s.key,y:s.y};
    var moved=openPage(S[t].key);
    if(!changed&&!moved&&t<from&&t>0){ popping=false; history.back(); return; }
    backTo(S[t].y||0,moved);
  });

  new MutationObserver(pageCheck).observe(b,{attributes:true,attributeFilter:['data-ux','data-focus']});
  ['s1','s2','s3'].forEach(function(i){ if($(i)) new MutationObserver(pageCheck).observe($(i),{attributes:true,attributeFilter:['hidden']}); });

  /* 見学メモの入力フォーム。書きかけなら、確かめてから閉じる */
  var vf=$('vForm');
  function form(){ return [].map.call(vf.querySelectorAll('input,select,textarea'),function(x){ return x.type==='radio'||x.type==='checkbox'?+x.checked:x.value; }).join('\n'); }
  if(vf) new MutationObserver(function(){
    if(popping) return; if(vf.hidden){ settle(); return; }
    for(var i=cur;i>0&&S[i]&&S[i].layer;i--) if(S[i].form) return;
    var was=form();
    layer(function(){ return !vf.hidden; },function(){ $('vCancel').click(); },{form:1,ask:function(){ return form()===was||confirm('まだ保存していません。\n書いた内容を消して、戻りますか？'); }});
  }).observe(vf,{attributes:true,attributeFilter:['hidden']});

  /* 押すと開く小さな箱 */
  new MutationObserver(function(ms){ if(popping) return; ms.forEach(function(m){ var el=m.target;
    if(!el.matches('.bkp,[data-restorebox],#hkFaq,#hkLockBox')) return;
    if(el.hidden) settle(); else if(pushedGest!==gest) layer(function(){ return el.isConnected&&!el.hidden; },function(){ el.hidden=true; }); });
  }).observe(b,{attributes:true,attributeFilter:['hidden'],subtree:true});

  /* 折りたたみ(園の詳細・くわしく など) */
  document.addEventListener('toggle',function(e){ var d=e.target; if(popping||!d||d.tagName!=='DETAILS') return;
    if(!d.open){ settle(); return; }
    var sm=clicked&&clicked.closest('summary'), op=clicked&&clicked.closest('[data-open]');
    if(!((sm&&sm.parentElement===d)||(op&&op.dataset.open===d.id&&pushedGest!==gest))) return;
    layer(function(){ return d.isConnected&&d.open; },function(){ d.open=false; });
  },true);

  var CL=/とじる|かくす/;
  document.addEventListener('click',function(e){
    if(!e.isTrusted||!e.target.closest) return;
    var t=e.target, bt=t.closest('button'); gest++; clicked=t;
    /* 画面の中の「戻る」も、1つ前に戻る */
    if(bt&&(bt.id==='back1'||bt.id==='back2')){ var p=S[cur-1]; if(p&&!S[cur].layer&&p.key.replace(/\d$/,'')===S[cur].key.replace(/\d$/,'')&&+p.key.slice(-1)<step()){ e.preventDefault(); e.stopImmediatePropagation(); history.back(); return; } }
    /* 利用規約などは同じ画面で開く(戻るで帰ってこられる) */
    var a=t.closest('a[href]'); if(a&&/^(terms|privacy|tokusho)\.html/.test(a.getAttribute('href'))){ e.preventDefault(); S[cur].y=pageYOffset; save(); location.href=a.href; return; }
    /* 検索結果への移動: 戻ると検索欄へ */
    if(t.closest('[data-fhit=go]')){ var hit=true; layer(function(){ return hit; },function(){ hit=false; }); }
    /* 「とじる」に変わるボタン */
    if(bt&&!CL.test(bt.textContent)) setTimeout(function(){ if(bt.isConnected&&CL.test(bt.textContent)&&pushedGest!==gest) layer(function(){ return bt.isConnected&&CL.test(bt.textContent); },function(){ bt.click(); }); },0);
    setTimeout(settle,160);
  },true);
  /* はじめての案内: 戻ると1つ前の案内へ */
  window.HKBACK={layer:layer};

  /* 画面の「戻る」ボタン(スマホに戻るがないときも使える) */
  var pb=document.createElement('button'); pb.type='button'; pb.id='hkBackBtn'; pb.className='sp-back'; pb.innerHTML='<span aria-hidden="true">‹</span>戻る'; pb.hidden=true; b.appendChild(pb);
  pb.addEventListener('click',function(){ if(cur>0) history.back(); });
  function pill(){ var h=!(cur>0)||S[cur].key==='home||'&&!S[cur].layer; if(pb.hidden!==h) pb.hidden=h; }
  pill();
})();
