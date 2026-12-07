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
  function run(){ if(busy) return; busy=true; try{ home(); find(); paid(); fold(); }catch(e){} busy=false; }
  var tm; new MutationObserver(function(){ clearTimeout(tm); tm=setTimeout(run,120); }).observe(document.body,{childList:true,subtree:true});
  run(); setTimeout(run,600);
  var bd=document.createElement('div'); bd.className='sp-badge'; bd.textContent='見やすい版（お試し）'; document.body.appendChild(bd);
})();
