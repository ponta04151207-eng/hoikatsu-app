/* 見やすい版: 家族カレンダー(有料)
   夫婦・子ども・祖父母の予定を1つのカレンダーに入れて、夫婦の同期(部屋)で共有する。
   1. 夫婦それぞれの予定を色分け   2. 2人とも送り・迎えができない日を知らせる
   3. 子どもの予定(行事・健診・予防接種・習い事)   4. 前の日の持ち物のお知らせ
   5. 繰り返しの予定(毎週・2週ごと・毎月)   6. 子どもが熱を出した日の記録と、休んだ人の回数
   7. 祖父母も入れる(同じ部屋のコードで見られる)   8. スマホのカレンダーに入れる(.ics)
   データはこのスマホ(localStorage)と、夫婦の同期をしている人は部屋にも置く(features.js の syLocal / syApply が HKFAM を呼ぶ)。
   同期のかぎ: fs=設定(名前), fe:<id>=予定, fk:<id>=熱の日の記録 */
(function(){
  'use strict';
  var K = 'hoikatsu-simple-fam-v1';
  var COL = ['#e0607e', '#3f7fd6', '#2e9d6a', '#e08a1e', '#8a5cd0', '#1f9bb0', '#c0563a', '#6b7a1f'];
  function g(k, d){ try{ var s = localStorage.getItem(k); return s === null ? d : JSON.parse(s); }catch(e){ return d; } }
  function p(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function defSet(){ return {par:[{id:'m', name:'ママ'}, {id:'p', name:'パパ'}], kids:[{id:'k1', name:'上の子'}], help:[{id:'h1', name:'祖父母'}]}; }
  var st = g(K, null) || {};
  if(!st.set) st.set = defSet(); if(!st.ev) st.ev = {}; if(!st.sick) st.sick = {};
  function save(){ p(K, st); }
  function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function z(n){ return ('0' + n).slice(-2); }
  function ymd(dt){ return dt.getFullYear() + '-' + z(dt.getMonth() + 1) + '-' + z(dt.getDate()); }
  function pd(s){ var a = s.split('-'); return new Date(+a[0], +a[1] - 1, +a[2]); }
  function add(s, n){ var d = pd(s); d.setDate(d.getDate() + n); return ymd(d); }
  var DAY = ''; try{ var mm = /[?&]fcday=(\d{4}-\d{2}-\d{2})/.exec(location.search); if(mm) DAY = mm[1]; }catch(e){} /* テスト用 */
  function today(){ return DAY || ymd(new Date()); }
  function left(s){ return Math.round((pd(s) - pd(today())) / 864e5); }
  var WD = '日月火水木金土';
  function md(s){ var d = pd(s); return (d.getMonth() + 1) + '月' + d.getDate() + '日(' + WD.charAt(d.getDay()) + ')'; }
  function prem(){ return window.HK_PREMIUM !== false; }
  var CR = '<span aria-hidden="true">👑</span>';

  /* 人 */
  function people(){ var s = st.set; return [].concat(s.par.map(function(x){ return {id:x.id, name:x.name, k:'par'}; }), s.kids.map(function(x){ return {id:x.id, name:x.name, k:'kid'}; }), s.help.map(function(x){ return {id:x.id, name:x.name, k:'help'}; })); }
  function who(id){ if(id === 'fam') return {id:'fam', name:'家族みんな', k:'fam'}; return people().filter(function(x){ return x.id === id; })[0] || {id:id, name:'(消した人)', k:'del'}; }
  function colOf(id){ if(id === 'fam') return '#55697a'; var a = people(), i = a.map(function(x){ return x.id; }).indexOf(id); return i < 0 ? '#9aa7b1' : COL[i % COL.length]; }
  var CATS = {
    par: [['work', '仕事・残業'], ['trip', '出張'], ['hosp', '通院'], ['other', 'そのほか']],
    kid: [['event', '園の行事'], ['kenshin', '健診'], ['vac', '予防接種'], ['lesson', '習い事'], ['other', 'そのほか']],
    help: [['care', '送迎してくれる'], ['other', 'そのほか']],
    fam: [['event', '家族の予定'], ['other', 'そのほか']]
  };
  var ICON = {work:'💼', trip:'🧳', hosp:'🏥', event:'🎈', kenshin:'🩺', vac:'💉', lesson:'🎵', care:'🤝', other:'📝'};

  /* 繰り返しを開いて、その日にある予定を出す */
  function occurs(e, d){
    if(e.skip && e.skip[d]) return false;
    if(d < e.d) return false;
    if(e.until && d > e.until) return false;
    if(!e.rep) return d === e.d;
    var n = Math.round((pd(d) - pd(e.d)) / 864e5);
    if(e.rep === 'w') return n % 7 === 0;
    if(e.rep === '2w') return n % 14 === 0;
    if(e.rep === 'm') return pd(d).getDate() === pd(e.d).getDate();
    return false;
  }
  function evs(){ return Object.keys(st.ev).map(function(k){ return st.ev[k]; }); }
  function onDay(d){ return evs().filter(function(e){ return occurs(e, d); }).sort(function(a, b){ return (a.t || '00') < (b.t || '00') ? -1 : 1; }); }
  /* 2人とも送り(o)・迎え(m)ができない日。祖父母などが「送迎してくれる」予定があれば、その分はうまる */
  function gap(d){
    var L = onDay(d), par = st.set.par, res = {o:false, m:false};
    if(par.length < 2) return res;
    ['o', 'm'].forEach(function(k){
      var all = par.every(function(pp){ return L.some(function(e){ return e.who === pp.id && e.no && e.no[k]; }); });
      var helped = L.some(function(e){ return e.can && e.can[k]; });
      res[k] = all && !helped;
    });
    return res;
  }
  function gapText(gp){ return gp.o && gp.m ? '送りも迎えもできる人がいません' : gp.o ? '送りができる人がいません' : gp.m ? 'お迎えができる人がいません' : ''; }
  function gapsAhead(n){ var out = [], d = today(); for(var i = 0; i <= n; i++){ var x = add(d, i), gp = gap(x); if(gp.o || gp.m) out.push({d:x, gp:gp}); } return out; }
  /* アプリのほかの予定(区の締切・見学・スケジュールで入れた自分の予定)も、カレンダーに灰色で出す(ここでは変えられない) */
  function extra(d){
    var out = [], X = window.HKX;
    try{
      if(X){ X.events().forEach(function(e){ if(e.date === d) out.push({t:e.title, k:e.kind === '締切' ? '区の締切' : '区の予定'}); });
        X.custom().forEach(function(c){ if(c.date === d) out.push({t:c.title, k:'自分の予定'}); }); }
      if(window.HK && HK.getVisits) HK.getVisits().forEach(function(v){ if(!v.ex && v.date === d) out.push({t:v.name + 'の見学', k:'見学'}); });
    }catch(e){}
    return out;
  }
  function itemsOn(d){ return onDay(d).filter(function(e){ return e.items && e.items.trim(); }); }

  /* ===== 同期(features.js から呼ばれる) ===== */
  var dirtySync = false;
  window.HKFAM = {
    syncLocal: function(m){
      if(!prem()) return;
      var any = evs().length || Object.keys(st.sick).length || st.setTouched;
      if(any) m.fs = st.set;
      Object.keys(st.ev).forEach(function(id){ m['fe:' + id] = st.ev[id]; });
      Object.keys(st.sick).forEach(function(id){ m['fk:' + id] = st.sick[id]; });
    },
    syncApply: function(ty, id, it){
      if(ty === 'fs'){ if(!it.x && it.d && it.d.par) st.set = it.d; }
      else if(ty === 'fe'){ if(it.x) delete st.ev[id]; else st.ev[id] = it.d; }
      else if(ty === 'fk'){ if(it.x) delete st.sick[id]; else st.sick[id] = it.d; }
      else return;
      dirtySync = true;
    },
    syncDone: function(){ if(!dirtySync) return; dirtySync = false; save(); if(!view.hidden && !sheet) render(); home(); },
    open: function(){ open(); }
  };
  function syncOn(){ var s = g('hoikatsu-improved-sync-v1', null); return !!(s && s.code); }

  /* ===== 見た目 ===== */
  var css = document.createElement('style');
  css.textContent = ''
    + '#fcView{position:fixed;inset:0;z-index:9000;background:var(--bg,#eef7fb);overflow-y:auto;-webkit-overflow-scrolling:touch}#fcView[hidden]{display:none}'
    + '.fc-top{position:sticky;top:0;z-index:3;display:flex;align-items:center;gap:8px;padding:10px 12px;background:var(--surface,#fff);border-bottom:1px solid var(--line,#d6e6ee)}'
    + '.fc-top button{min-height:40px;padding:6px 12px;border-radius:12px;font-weight:700}.fc-top b{font-size:16px;flex:1}'
    + '.fc-in{max-width:640px;margin:0 auto;padding:12px 12px 48px}'
    + '.fc-card{background:var(--surface,#fff);border:1px solid var(--line,#d6e6ee);border-radius:16px;padding:14px;margin:0 0 12px}'
    + '.fc-card h3{margin:0 0 8px;font-size:16px;line-height:1.45;color:var(--fg,#1f3340)}'
    + '.fc-warn{background:#fdeceb;border:1.5px solid #f2b8b2;border-radius:14px;padding:10px 12px;margin:0 0 12px;color:#7a1f16}'
    + '.fc-warn b{display:block;font-size:14.5px;line-height:1.5}.fc-warn ul{margin:4px 0 0;padding-left:18px;font-size:13.5px;line-height:1.7}.fc-warn small{display:block;font-size:12.5px;color:#8a3a30;margin-top:4px}'
    + '.fc-bring{background:#fff6dd;border:1.5px solid #f0d9ae;border-radius:14px;padding:10px 12px;margin:0 0 12px;color:#5c4400;font-size:14px;line-height:1.6}'
    + '.fc-mh{display:flex;align-items:center;justify-content:space-between;margin:0 0 6px}.fc-mh b{font-size:16.5px}.fc-mh button{min-height:38px;padding:4px 12px;border-radius:10px;font-weight:700}'
    + '.fc-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:3px}'
    + '.fc-wd{text-align:center;font-size:11.5px;font-weight:800;color:var(--muted,#5a7080);padding:2px 0}.fc-wd.su{color:#c0392b}.fc-wd.sa{color:#2d6fb5}'
    + '.fc-d{min-height:64px;min-width:0;overflow:hidden;border:1.5px solid var(--line,#d6e6ee);border-radius:10px;background:var(--surface,#fff);padding:3px 1px 2px;text-align:center;cursor:pointer;font:inherit;color:inherit;display:flex;flex-direction:column;align-items:center;gap:1px}'
    + '.fc-d.out{opacity:.35}.fc-d .n{font-size:13px;font-weight:800;line-height:1.2}.fc-d.td .n{background:var(--accent,#0f8a7a);color:#fff;border-radius:99px;padding:0 6px}'
    + '.fc-d.gap{border-color:#d93a2f;background:#fdeceb}.fc-d.sel{outline:3px solid var(--accent,#0f8a7a);outline-offset:-1px}'
    + '.fc-dots{display:flex;flex-direction:column;align-items:stretch;gap:1px;width:100%;min-width:0}.fc-dots i{width:7px;height:7px;border-radius:99px;display:block}'
    + '.fc-grid{-webkit-text-size-adjust:100%;text-size-adjust:100%}.fc-p{max-height:1.4em;font-size:11px;font-weight:700;line-height:1.4;padding:0 1px;border-radius:3px;white-space:nowrap;overflow:hidden;text-overflow:clip;display:block;text-align:left;color:#fff;min-width:0}.fc-p.gr{background:#e3e9ed;color:#4a5a66}.fc-p.more{background:none;color:var(--muted,#5a7080);text-align:center;padding:0}'
    + '.fc-d .g{font-size:10px;font-weight:900;color:#c0392b;line-height:1.1}.fc-d .bg{font-size:10px;line-height:1}'
    + '.fc-leg{display:flex;flex-wrap:wrap;gap:4px 12px;margin:8px 0 0;font-size:12.5px;color:var(--muted,#5a7080)}.fc-leg span{display:inline-flex;align-items:center;gap:4px}.fc-leg i{width:10px;height:10px;border-radius:99px;display:inline-block}'
    + '.fc-ev{display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-top:1px solid var(--line,#d6e6ee);cursor:pointer}.fc-ev:first-of-type{border-top:0}'
    + '.fc-ev .bar{flex:none;width:5px;align-self:stretch;border-radius:4px}.fc-ev b{display:block;font-size:14.5px;line-height:1.45}.fc-ev small{display:block;font-size:12.5px;line-height:1.55;color:var(--muted,#5a7080)}'
    + '.fc-tag{display:inline-block;margin:2px 4px 0 0;padding:0 7px;border-radius:99px;font-size:11px;font-weight:800;background:#fde3df;color:#b23a2a}.fc-tag.ok{background:#e2f4e6;color:#1d7a3a}.fc-tag.it{background:#fff3d6;color:#8a5a00}.fc-tag.rp{background:#e6eef8;color:#2d5f99}'
    + '.fc-btn{width:100%;margin-top:8px}.fc-row{display:flex;gap:8px}.fc-row>*{flex:1}'
    + '.fc-chips{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 8px}.fc-chips button{min-height:38px;padding:4px 12px;border-radius:99px;border:1.5px solid var(--line,#d6e6ee);background:var(--surface,#fff);font-weight:700;font-size:13.5px}'
    + '.fc-chips button[aria-pressed="true"]{border-color:var(--accent,#0f8a7a);background:var(--accent-soft,#dff4ee);color:var(--accent,#0f8a7a)}'
    + '.fc-chips button i{display:inline-block;width:9px;height:9px;border-radius:99px;margin-right:4px;vertical-align:0}'
    + '.fc-f label.l{display:block;font-weight:800;font-size:13.5px;margin:10px 0 2px}.fc-f input[type=text],.fc-f input[type=date],.fc-f input[type=time],.fc-f select{width:100%;min-height:42px;font-size:15px;box-sizing:border-box}'
    + '.fc-ck{display:flex;gap:8px;align-items:center;font-size:14px;margin:4px 0;font-weight:600}.fc-ck input{width:20px;height:20px}'
    + '.fc-hint{font-size:12.5px;line-height:1.6;color:var(--muted,#5a7080);margin:4px 0 0}'
    + '.fc-tabs{display:flex;gap:6px;margin:0 0 12px}.fc-tabs button{flex:1;min-height:42px;border-radius:12px;font-weight:800;font-size:13.5px}.fc-tabs button[aria-selected="true"]{background:var(--accent,#0f8a7a);color:#fff;border-color:var(--accent,#0f8a7a)}'
    + '.fc-cnt{display:grid;grid-template-columns:repeat(auto-fit,minmax(90px,1fr));gap:6px;margin:6px 0 4px}.fc-cnt div{border:1px solid var(--line,#d6e6ee);border-radius:12px;padding:8px;text-align:center;font-size:12.5px}.fc-cnt b{display:block;font-size:20px}'
    + '.fc-ppl{display:flex;gap:8px;align-items:center;margin:6px 0}.fc-ppl i{flex:none;width:12px;height:12px;border-radius:99px}.fc-ppl input{flex:1;min-height:40px}.fc-ppl button{min-height:40px;padding:4px 10px}'
    + '.fc-lock{position:relative}.fc-blur{filter:blur(3px);pointer-events:none;user-select:none}.fc-pin{position:absolute;z-index:1;left:50%;top:40%;transform:translate(-50%,-50%);padding:6px 14px;border-radius:999px;background:rgba(255,255,255,.95);border:1.5px solid #f0d9ae;font-size:13.5px;font-weight:800;color:#6b4a00;white-space:nowrap}'
    + '.fc-home{display:block;width:100%;text-align:left;margin:10px 0 0;padding:12px 14px;border-radius:16px;border:1.5px solid #c9dcf2;background:linear-gradient(135deg,#eef5ff,#fff8ea);color:#1f3550;cursor:pointer}'
    + '.fc-home b{display:block;font-size:15px;line-height:1.5}.fc-home small{display:block;font-size:12.5px;line-height:1.55;color:#3b5578;margin-top:2px}.fc-home em{font-style:normal;font-size:11px;font-weight:800;color:#2d5f99}'
    + '.fc-home.gap{border-color:#f2b8b2;background:linear-gradient(135deg,#fdeceb,#fff8ea);color:#5a1a12}.fc-home.gap small{color:#7a2f25}.fc-home.gap em{color:#b23a2a}'
    + '.fc-sbox{margin:10px 0 0}';
  document.head.appendChild(css);

  var view = document.createElement('div'); view.id = 'fcView'; view.hidden = true; view.setAttribute('role', 'dialog'); view.setAttribute('aria-label', '家族カレンダー');
  document.body.appendChild(view);
  var ym = today().slice(0, 7), sel = today(), tab = 'cal', sheet = null; /* sheet: 入力中の予定 or 記録 */

  function monthGrid(){
    var y = +ym.slice(0, 4), m = +ym.slice(5, 7), first = new Date(y, m - 1, 1), start = new Date(y, m - 1, 1 - first.getDay());
    var h = '<div class="fc-mh"><button type="button" data-fc="prev" aria-label="前の月">‹</button><b>' + y + '年' + m + '月</b><button type="button" data-fc="next" aria-label="次の月">›</button></div><div class="fc-grid">';
    h += WD.split('').map(function(w, i){ return '<div class="fc-wd' + (i === 0 ? ' su' : i === 6 ? ' sa' : '') + '">' + w + '</div>'; }).join('');
    for(var i = 0; i < 42; i++){
      var dt = new Date(start); dt.setDate(start.getDate() + i); var d = ymd(dt);
      if(i === 35 && dt.getMonth() !== m - 1) break;
      var L = onDay(d), gp = gap(d), ids = {};
      L.forEach(function(e){ ids[e.who] = 1; });
      var pl = L.map(function(e){ return '<b class="fc-p" style="background:' + colOf(e.who) + '">' + esc(e.title || '予定') + '</b>'; }).concat(extra(d).map(function(x){ return '<b class="fc-p gr">' + esc(x.t) + '</b>'; }));
      var pn = pl.length > 4 ? 3 : 4, dots = pl.slice(0, pn).join('') + (pl.length > pn ? '<b class="fc-p more">他' + (pl.length - pn) + '件</b>' : '');
      var cls = 'fc-d' + (dt.getMonth() !== m - 1 ? ' out' : '') + (d === today() ? ' td' : '') + ((gp.o || gp.m) ? ' gap' : '') + (d === sel ? ' sel' : '');
      var lab = md(d) + (L.length ? '、予定' + L.length + '件' : '') + ((gp.o || gp.m) ? '、' + gapText(gp) : '');
      h += '<button type="button" class="' + cls + '" data-fcd="' + d + '" aria-label="' + esc(lab) + '"><span class="n">' + dt.getDate() + '</span><span class="fc-dots">' + dots + '</span>' + ((gp.o || gp.m) ? '<span class="g">' + (gp.o && gp.m ? '送迎' : gp.o ? '送り' : '迎え') + '✕</span>' : '') + (itemsOn(d).length ? '<span class="bg" aria-hidden="true">🎒</span>' : '') + '</button>';
    }
    h += '</div><div class="fc-leg">' + people().map(function(x){ return '<span><i style="background:' + colOf(x.id) + '"></i>' + esc(x.name) + '</span>'; }).join('') + '<span><i style="background:#c9d3da"></i>区の日程・見学など</span><span>🎒 持ち物あり</span><span style="color:#c0392b;font-weight:800">✕ 2人ともできない</span></div>';
    return h;
  }
  function evRow(e, d){
    var w = who(e.who), tags = '';
    if(e.no && (e.no.o || e.no.m)) tags += '<span class="fc-tag">' + (e.no.o && e.no.m ? '送り・迎えできない' : e.no.o ? '送りできない' : '迎えできない') + '</span>';
    if(e.can && (e.can.o || e.can.m)) tags += '<span class="fc-tag ok">' + (e.can.o && e.can.m ? '送り・迎えしてくれる' : e.can.o ? '送りしてくれる' : '迎えしてくれる') + '</span>';
    if(e.rep) tags += '<span class="fc-tag rp">' + ({w:'毎週', '2w':'2週ごと', m:'毎月'})[e.rep] + '</span>';
    if(e.items && e.items.trim()) tags += '<span class="fc-tag it">🎒 ' + esc(e.items.trim().slice(0, 30)) + '</span>';
    return '<div class="fc-ev" data-fce="' + esc(e.id) + '" data-fcon="' + d + '" role="button" tabindex="0"><span class="bar" style="background:' + colOf(e.who) + '"></span><div><b>' + (ICON[e.cat] || '📝') + ' ' + esc(e.title || '(題名なし)') + '</b><small>' + esc(w.name) + (e.t ? ' ・ ' + esc(e.t) + (e.t2 ? '〜' + esc(e.t2) : '') : ' ・ 終日') + '</small>' + tags + '</div></div>';
  }

  function renderCal(){
    var h = '', gs = gapsAhead(30);
    if(gs.length){
      h += '<div class="fc-warn"><b>⚠️ この30日で、送り・迎えができる人がいない日が' + gs.length + '日あります</b><ul>' + gs.slice(0, 5).map(function(x){ return '<li>' + md(x.d) + ': ' + gapText(x.gp) + '</li>'; }).join('') + '</ul><small>祖父母などに頼めたら、その人の「送迎してくれる」予定を入れると消えます。病児保育・一時預かりは「預け先を探す」で探せます。</small></div>';
    }
    var tm = add(today(), 1), it = itemsOn(tm);
    if(it.length) h += '<div class="fc-bring">🎒 <b>明日(' + md(tm) + ')の持ち物</b><br>' + it.map(function(e){ return esc(e.title) + ': ' + esc(e.items); }).join('<br>') + '</div>';
    h += '<section class="fc-card">' + monthGrid() + '</section>';
    var L = onDay(sel), gp = gap(sel);
    h += '<section class="fc-card"><h3>' + md(sel) + 'の予定</h3>' + ((gp.o || gp.m) ? '<p class="fc-tag" style="font-size:12.5px;padding:2px 10px">' + gapText(gp) + '</p>' : '')
      + (L.length ? L.map(function(e){ return evRow(e, sel); }).join('') : (extra(sel).length ? '' : '<p class="fc-hint" style="margin:0">予定はありません。</p>'))
      + extra(sel).map(function(x){ return '<div class="fc-ev" style="cursor:default"><span class="bar" style="background:#b8c4cc"></span><div><b>' + esc(x.t) + '</b><small>' + esc(x.k) + '(スケジュールの画面の予定です)</small></div></div>'; }).join('')
      + '<button type="button" class="primary fc-btn" data-fc="new">＋ この日に予定を入れる</button></section>';
    /* この先の予定(7日) */
    var up = []; for(var i = 0; i < 7; i++){ var d = add(today(), i); onDay(d).forEach(function(e){ up.push({d:d, e:e}); }); }
    h += '<section class="fc-card"><h3>これから7日の予定</h3>' + (up.length ? up.slice(0, 15).map(function(x){ return '<p class="fc-hint" style="margin:2px 0;font-size:13.5px;color:var(--fg,#1f3340)"><b style="display:inline-block;min-width:92px">' + md(x.d) + '</b><i style="display:inline-block;width:9px;height:9px;border-radius:99px;background:' + colOf(x.e.who) + ';margin-right:4px"></i>' + esc(x.e.title) + (x.e.t ? ' ' + esc(x.e.t) : '') + '</p>'; }).join('') : '<p class="fc-hint" style="margin:0">予定はありません。</p>') + '</section>';
    return h;
  }

  function renderSick(){
    var A = Object.keys(st.sick).map(function(k){ return st.sick[k]; }).sort(function(a, b){ return a.d < b.d ? 1 : -1; });
    var opts = st.set.par.concat(st.set.help).map(function(x){ return [x.id, x.name]; }).concat([['byoji', '病児保育'], ['other', 'そのほか']]);
    var nm = {}; opts.forEach(function(o){ nm[o[0]] = o[1]; });
    function cnt(from){ var c = {}; A.forEach(function(r){ if(r.d >= from) c[r.who] = (c[r.who] || 0) + 1; }); return c; }
    var m0 = today().slice(0, 7) + '-01', d3 = ymd(new Date(pd(m0).getFullYear(), pd(m0).getMonth() - 2, 1));
    var c1 = cnt(m0), c3 = cnt(d3);
    var h = '<section class="fc-card"><h3>🤒 子どもが熱を出した日の記録</h3><p class="fc-hint" style="margin:0 0 6px">誰が休んだか(誰が見たか)を残すと、回数がわかります。分担を話し合うときの材料になります。</p>'
      + '<p style="margin:6px 0 0;font-weight:800;font-size:13.5px">今月</p><div class="fc-cnt">' + opts.map(function(o){ return '<div>' + esc(o[1]) + '<b>' + (c1[o[0]] || 0) + '<small style="font-size:12px">回</small></b></div>'; }).join('') + '</div>'
      + '<p style="margin:6px 0 0;font-weight:800;font-size:13.5px">この3か月</p><div class="fc-cnt">' + opts.map(function(o){ return '<div>' + esc(o[1]) + '<b>' + (c3[o[0]] || 0) + '<small style="font-size:12px">回</small></b></div>'; }).join('') + '</div>'
      + '<button type="button" class="primary fc-btn" data-fc="sicknew">＋ 熱を出した日を記録する</button>'
      + '<button type="button" class="fc-btn" data-fc="azuke">🍼 病児保育・一時預かりを探す</button></section>';
    h += '<section class="fc-card"><h3>これまでの記録</h3>' + (A.length ? A.slice(0, 40).map(function(r){ return '<div class="fc-ev" data-fck="' + esc(r.id) + '" role="button" tabindex="0"><span class="bar" style="background:' + colOf(r.kid) + '"></span><div><b>' + md(r.d) + ' ' + esc(who(r.kid).name) + '</b><small>休んだ・見た人: ' + esc(nm[r.who] || '—') + (r.note ? ' ・ ' + esc(r.note) : '') + '</small></div></div>'; }).join('') : '<p class="fc-hint" style="margin:0">まだ記録はありません。</p>') + '</section>';
    return h;
  }

  function renderSet(){
    var s = st.set;
    function rows(list, kind, canDel){ return list.map(function(x){ return '<div class="fc-ppl"><i style="background:' + colOf(x.id) + '"></i><input type="text" value="' + esc(x.name) + '" data-fcn="' + kind + ':' + esc(x.id) + '" aria-label="名前" maxlength="12">' + (canDel ? '<button type="button" data-fcdel="' + kind + ':' + esc(x.id) + '">消す</button>' : '') + '</div>'; }).join(''); }
    var h = '<section class="fc-card fc-f"><h3>👪 家族の名前</h3><label class="l">夫婦(送り・迎えを分ける2人)</label>' + rows(s.par, 'par', false)
      + '<label class="l">子ども</label>' + rows(s.kids, 'kids', s.kids.length > 1) + '<button type="button" data-fc="addkid">＋ 子どもを足す</button>'
      + '<label class="l">手伝ってくれる人(祖父母など)</label>' + rows(s.help, 'help', true) + '<button type="button" data-fc="addhelp">＋ 手伝ってくれる人を足す</button>'
      + '<p class="fc-hint">名前は、夫婦の同期をしていれば、相手のスマホにもそろいます。</p></section>';
    h += '<section class="fc-card"><h3>📲 夫婦・祖父母で共有する</h3>'
      + (syncOn() ? '<p class="fc-hint" style="margin:0;color:var(--fg,#1f3340)"><b>✅ 夫婦の同期をしています。</b>このカレンダーも、相手のスマホに自動でそろいます。</p>'
        : '<p class="fc-hint" style="margin:0;color:var(--fg,#1f3340)">「夫婦で同期する」を始めると、このカレンダーが2人のスマホで自動でそろいます。</p>')
      + '<p class="fc-hint">祖父母のスマホでも、同じ部屋のコードで参加すると、カレンダーを見たり予定を入れたりできます。ただし、見学メモや希望園なども同じように見えます。</p>'
      + '<button type="button" class="fc-btn" data-fc="sync">' + (syncOn() ? '同期の設定・コードを見る' : '夫婦の同期を始める') + '</button></section>';
    h += '<section class="fc-card"><h3>🗓 スマホのカレンダーに入れる</h3><p class="fc-hint" style="margin:0">家族カレンダーの予定を、まとめて.icsファイルにします。開くと、スマホのカレンダーアプリに入ります。繰り返しの予定も入ります。持ち物がある予定は、前の日の夜7時にお知らせが鳴ります。</p><button type="button" class="fc-btn" data-fc="ics"' + (evs().length ? '' : ' disabled') + '>📥 カレンダーに入れる(.icsファイル)</button><p class="fc-hint">入れたあとに変えた予定は、もう一度入れ直してください。</p></section>';
    return h;
  }

  /* 予定の入力 */
  function sheetEv(){
    var e = sheet.e, w = who(e.who), kind = w.k === 'del' ? 'fam' : w.k;
    var chipsWho = people().concat([{id:'fam', name:'家族みんな', k:'fam'}]).map(function(x){ return '<button type="button" data-fcw="' + esc(x.id) + '" aria-pressed="' + (e.who === x.id) + '"><i style="background:' + colOf(x.id) + '"></i>' + esc(x.name) + '</button>'; }).join('');
    var chipsCat = CATS[kind].map(function(c){ return '<button type="button" data-fcc="' + c[0] + '" aria-pressed="' + (e.cat === c[0]) + '">' + (ICON[c[0]] || '') + ' ' + c[1] + '</button>'; }).join('');
    var h = '<div class="fc-top"><button type="button" data-fc="cancel">‹ もどる</button><b>' + (sheet.isNew ? '予定を入れる' : '予定を変える') + '</b></div><div class="fc-in"><section class="fc-card fc-f">'
      + '<label class="l">誰の予定?</label><div class="fc-chips">' + chipsWho + '</div>'
      + '<label class="l">種類</label><div class="fc-chips">' + chipsCat + '</div>'
      + '<label class="l" for="fcT">題名</label><input type="text" id="fcT" maxlength="40" placeholder="' + ({par:'例: 大阪に出張', kid:'例: 運動会', help:'例: お迎えをお願い', fam:'例: 家族で帰省'})[kind] + '" value="' + esc(e.title || '') + '">'
      + '<div class="fc-row"><div><label class="l" for="fcD">日付</label><input type="date" id="fcD" value="' + esc(e.d) + '"></div><div><label class="l" for="fcTm">時間(なくてもOK)</label><input type="time" id="fcTm" value="' + esc(e.t || '') + '"></div></div>';
    if(kind === 'par') h += '<label class="l">この日は</label><label class="fc-ck"><input type="checkbox" id="fcNo"' + (e.no && e.no.o ? ' checked' : '') + '>朝の送りができない</label><label class="fc-ck"><input type="checkbox" id="fcNm"' + (e.no && e.no.m ? ' checked' : '') + '>お迎えができない</label><p class="fc-hint">2人とも「できない」日は、カレンダーに赤く出ます。</p>';
    if(kind === 'help') h += '<label class="l">この日は</label><label class="fc-ck"><input type="checkbox" id="fcCo"' + (e.can && e.can.o ? ' checked' : '') + '>朝の送りをしてくれる</label><label class="fc-ck"><input type="checkbox" id="fcCm"' + (e.can && e.can.m ? ' checked' : '') + '>お迎えをしてくれる</label>';
    h += '<label class="l" for="fcIt">持ち物(あれば)</label><input type="text" id="fcIt" maxlength="80" placeholder="例: 水着、タオル、お弁当" value="' + esc(e.items || '') + '"><p class="fc-hint">前の日に、トップとカレンダーに「明日の持ち物」が出ます。</p>'
      + '<div class="fc-row"><div><label class="l" for="fcR">繰り返し</label><select id="fcR">' + [['', 'しない'], ['w', '毎週'], ['2w', '2週ごと'], ['m', '毎月(同じ日)']].map(function(o){ return '<option value="' + o[0] + '"' + ((e.rep || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div><div><label class="l" for="fcU">繰り返しの終わり</label><input type="date" id="fcU" value="' + esc(e.until || '') + '"></div></div>'
      + '<button type="button" class="primary fc-btn" data-fc="save">保存する</button>';
    if(!sheet.isNew){
      h += e.rep ? '<div class="fc-row"><button type="button" class="fc-btn" data-fc="delone">' + md(sheet.on) + 'だけ消す</button><button type="button" class="fc-btn" data-fc="delall">繰り返しを全部消す</button></div>' : '<button type="button" class="fc-btn" data-fc="delall">この予定を消す</button>';
      if(e.rep) h += '<p class="fc-hint">「保存する」で変えると、繰り返しの全部の日が変わります。</p>';
    }
    h += '</section></div>';
    return h;
  }
  function sheetSick(){
    var r = sheet.r, opts = st.set.par.concat(st.set.help).map(function(x){ return [x.id, x.name]; }).concat([['byoji', '病児保育'], ['other', 'そのほか']]);
    var h = '<div class="fc-top"><button type="button" data-fc="cancel">‹ もどる</button><b>熱を出した日の記録</b></div><div class="fc-in"><section class="fc-card fc-f">'
      + '<label class="l" for="fcSd">日付</label><input type="date" id="fcSd" value="' + esc(r.d) + '">'
      + '<label class="l">子ども</label><div class="fc-chips">' + st.set.kids.map(function(k){ return '<button type="button" data-fcsk="' + esc(k.id) + '" aria-pressed="' + (r.kid === k.id) + '"><i style="background:' + colOf(k.id) + '"></i>' + esc(k.name) + '</button>'; }).join('') + '</div>'
      + '<label class="l">休んだ人・見た人</label><div class="fc-chips">' + opts.map(function(o){ return '<button type="button" data-fcsw="' + esc(o[0]) + '" aria-pressed="' + (r.who === o[0]) + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>'
      + '<label class="l" for="fcSn">メモ(なくてもOK)</label><input type="text" id="fcSn" maxlength="60" placeholder="例: 38.5度、午後から早退" value="' + esc(r.note || '') + '">'
      + '<p class="fc-hint">体のことは、このメモに書いた分だけが残ります。夫婦の同期をしていると、相手のスマホにも同じように残ります。</p>'
      + '<button type="button" class="primary fc-btn" data-fc="sicksave">保存する</button>' + (sheet.isNew ? '' : '<button type="button" class="fc-btn" data-fc="sickdel">この記録を消す</button>') + '</section></div>';
    return h;
  }

  function lockView(){
    var dummyDays = '';
    for(var i = 0; i < 35; i++){ var r = (i * 7) % 5; dummyDays += '<div class="fc-d"><span class="n">' + ((i % 31) + 1) + '</span><span class="fc-dots">' + (r === 1 ? '<i style="background:' + COL[0] + '"></i><i style="background:' + COL[1] + '"></i>' : r === 3 ? '<i style="background:' + COL[2] + '"></i>' : '') + '</span>' + (i === 17 ? '<span class="g">迎え✕</span>' : '') + '</div>'; }
    return '<section class="fc-card"><h3>📆 夫婦・子ども・祖父母の予定を、1つのカレンダーに</h3><ul class="fc-hint" style="padding-left:18px;margin:0;font-size:13.5px;line-height:1.8;color:var(--fg,#1f3340)"><li>夫婦それぞれの予定を色分け</li><li>2人とも送り・迎えができない日を知らせる</li><li>子どもの行事・健診・予防接種・習い事</li><li>前の日に「明日の持ち物」</li><li>毎週・毎月の繰り返し</li><li>熱を出した日と、休んだ人の回数の記録</li><li>夫婦の同期で2人のスマホにそろう(祖父母も参加できます)</li><li>スマホのカレンダーに入れる</li></ul></section>'
      + '<section class="fc-card"><div class="fc-lock"><span class="fc-pin">🔒 有料プラン</span><div class="fc-blur" aria-hidden="true"><div class="fc-grid">' + dummyDays + '</div></div></div>'
      + '<button type="button" class="primary fc-btn" data-fc="paid">有料プランを見る</button>'
      + '<p class="fc-hint" style="margin-top:10px">👪 夫婦のどちらかが有料プランなら、もう1人は料金なしで使えます。相手から部屋のコードをもらって、参加してください。</p>'
      + '<button type="button" class="fc-btn" data-fc="ptjoin">相手のコードで参加する</button></section>';
  }

  function render(){
    if(sheet){ view.innerHTML = sheet.kind === 'ev' ? sheetEv() : sheetSick(); return; }
    var h = '<div class="fc-top"><button type="button" data-fc="close">‹ もどる</button><b>' + CR + ' 家族カレンダー</b></div><div class="fc-in">';
    if(!prem()){ view.innerHTML = h + lockView() + '</div>'; return; }
    h += '<div class="fc-tabs" role="tablist">' + [['cal', '📆 カレンダー'], ['sick', '🤒 熱の日'], ['set', '⚙️ 家族・共有']].map(function(t){ return '<button type="button" role="tab" data-fct="' + t[0] + '" aria-selected="' + (tab === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div>';
    h += tab === 'sick' ? renderSick() : tab === 'set' ? renderSet() : renderCal();
    h += '</div>';
    view.innerHTML = h;
  }

  function readEv(){
    var e = sheet.e, v = function(id){ var x = document.getElementById(id); return x ? x.value : ''; }, c = function(id){ var x = document.getElementById(id); return !!(x && x.checked); };
    e.title = v('fcT').trim(); e.d = v('fcD') || e.d; e.t = v('fcTm'); e.items = v('fcIt').trim(); e.rep = v('fcR'); e.until = e.rep ? v('fcU') : '';
    var k = who(e.who).k;
    if(k === 'par') e.no = {o:c('fcNo'), m:c('fcNm')}; else delete e.no;
    if(k === 'help') e.can = {o:c('fcCo'), m:c('fcCm')}; else delete e.can;
  }
  function readSick(){ var r = sheet.r; r.d = document.getElementById('fcSd').value || r.d; r.note = document.getElementById('fcSn').value.trim(); }
  function catDefault(k){ return CATS[k][0][0]; }

  view.addEventListener('click', function(e){
    var t = e.target.closest ? e.target.closest('button,[data-fce],[data-fck]') : null; if(!t) return;
    var a = t.getAttribute('data-fc');
    if(t.hasAttribute('data-fcd')){ sel = t.getAttribute('data-fcd'); if(sel.slice(0, 7) !== ym) ym = sel.slice(0, 7); render(); return; }
    if(t.hasAttribute('data-fct')){ tab = t.getAttribute('data-fct'); render(); return; }
    if(t.hasAttribute('data-fce')){ var ev = st.ev[t.getAttribute('data-fce')]; if(ev){ sheet = {kind:'ev', isNew:false, e:JSON.parse(JSON.stringify(ev)), on:t.getAttribute('data-fcon')}; render(); view.scrollTop = 0; } return; }
    if(t.hasAttribute('data-fck')){ var r0 = st.sick[t.getAttribute('data-fck')]; if(r0){ sheet = {kind:'sick', isNew:false, r:JSON.parse(JSON.stringify(r0))}; render(); view.scrollTop = 0; } return; }
    if(t.hasAttribute('data-fcw')){ readEv(); var w = t.getAttribute('data-fcw'); sheet.e.who = w; var k = who(w).k; if(!CATS[k].some(function(c){ return c[0] === sheet.e.cat; })) sheet.e.cat = catDefault(k);
      if(sheet.isNew && k === 'par' && !(sheet.e.no && (sheet.e.no.o || sheet.e.no.m))) sheet.e.no = sheet.e.cat === 'trip' ? {o:true, m:true} : sheet.e.cat === 'work' ? {o:false, m:true} : {o:false, m:false};
      if(sheet.isNew && k === 'help' && sheet.e.cat === 'care' && !(sheet.e.can && (sheet.e.can.o || sheet.e.can.m))) sheet.e.can = {o:true, m:true};
      render(); return; }
    if(t.hasAttribute('data-fcc')){ readEv(); var cat = t.getAttribute('data-fcc'); sheet.e.cat = cat;
      if(who(sheet.e.who).k === 'par' && sheet.isNew){ sheet.e.no = cat === 'trip' ? {o:true, m:true} : cat === 'work' ? {o:false, m:true} : {o:false, m:false}; }
      if(who(sheet.e.who).k === 'help' && sheet.isNew && cat === 'care'){ sheet.e.can = {o:true, m:true}; }
      render(); return; }
    if(t.hasAttribute('data-fcsk')){ readSick(); sheet.r.kid = t.getAttribute('data-fcsk'); render(); return; }
    if(t.hasAttribute('data-fcsw')){ readSick(); sheet.r.who = t.getAttribute('data-fcsw'); render(); return; }
    if(t.hasAttribute('data-fcdel')){ var pr = t.getAttribute('data-fcdel').split(':'); if(!confirm('「' + who(pr[1]).name + '」を消しますか?(この人の予定は残ります)')) return; st.set[pr[0]] = st.set[pr[0]].filter(function(x){ return x.id !== pr[1]; }); st.setTouched = 1; save(); render(); return; }
    if(!a) return;
    if(a === 'close'){ close(); return; }
    if(a === 'prev' || a === 'next'){ var d = pd(ym + '-01'); d.setMonth(d.getMonth() + (a === 'prev' ? -1 : 1)); ym = ymd(d).slice(0, 7); render(); return; }
    if(a === 'new'){ var pp = st.set.par[0]; sheet = {kind:'ev', isNew:true, e:{id:uid(), d:sel, who:pp ? pp.id : 'fam', cat:'work', no:{o:false, m:true}}}; render(); view.scrollTop = 0; setTimeout(function(){ var x = document.getElementById('fcT'); if(x) x.focus(); }, 50); return; }
    if(a === 'cancel'){ sheet = null; render(); return; }
    if(a === 'save'){ readEv(); var E = sheet.e; if(!E.title){ E.title = (CATS[who(E.who).k] || CATS.fam).filter(function(c){ return c[0] === E.cat; }).map(function(c){ return c[1]; })[0] || '予定'; }
      if(E.until && E.until < E.d) E.until = ''; st.ev[E.id] = E; save(); sel = E.d; ym = E.d.slice(0, 7); sheet = null; tab = 'cal'; render(); home(); return; }
    if(a === 'delall'){ if(!confirm('この予定を消しますか?')) return; delete st.ev[sheet.e.id]; save(); sheet = null; render(); home(); return; }
    if(a === 'delone'){ var E2 = st.ev[sheet.e.id]; if(E2){ E2.skip = E2.skip || {}; E2.skip[sheet.on] = 1; save(); } sheet = null; render(); home(); return; }
    if(a === 'sicknew'){ var k1 = st.set.kids[0]; sheet = {kind:'sick', isNew:true, r:{id:uid(), d:today(), kid:k1 ? k1.id : '', who:st.set.par[0] ? st.set.par[0].id : 'other'}}; render(); view.scrollTop = 0; return; }
    if(a === 'sicksave'){ readSick(); st.sick[sheet.r.id] = sheet.r; save(); sheet = null; tab = 'sick'; render(); return; }
    if(a === 'sickdel'){ if(!confirm('この記録を消しますか?')) return; delete st.sick[sheet.r.id]; save(); sheet = null; render(); return; }
    if(a === 'addkid'){ st.set.kids.push({id:'k' + uid(), name:'子ども' + (st.set.kids.length + 1)}); st.setTouched = 1; save(); render(); return; }
    if(a === 'addhelp'){ st.set.help.push({id:'h' + uid(), name:'手伝ってくれる人' + (st.set.help.length + 1)}); st.setTouched = 1; save(); render(); return; }
    if(a === 'ics'){ ics(); return; }
    if(a === 'azuke'){ close(); var az = document.querySelector('#uxHome .rm-azuke:not(.rm-sched):not(.rm-niji):not(.rm-ninsho):not(.rm-fam):not(.rm-after)'); if(az) az.click(); return; }
    if(a === 'sync'){ close(); var tp = document.getElementById('tabPlus'); if(tp) tp.click(); setTimeout(function(){ var d5 = document.getElementById('hkD5'); if(d5){ d5.open = true; d5.scrollIntoView({block:'start'}); } }, 250); return; }
    if(a === 'ptjoin'){ close(); var tp2 = document.getElementById('tabPlus'); if(tp2) tp2.click(); setTimeout(function(){ var bx = document.getElementById('hkPtBox'); if(bx){ bx.scrollIntoView({block:'center'}); var ip = document.getElementById('hkPtIn'); if(ip) ip.focus(); } }, 250); return; }
    if(a === 'paid'){ close(); var s = [].slice.call(document.querySelectorAll('nav button,nav a')).filter(function(x){ return /設定/.test(x.textContent); })[0]; if(s) s.click(); setTimeout(function(){ var q = document.querySelector('.ux-subnav [data-target="tabPaid"]'); if(q) q.click(); }, 80); }
  });
  view.addEventListener('keydown', function(e){ if((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-fce],[data-fck]')){ e.preventDefault(); e.target.click(); } });
  view.addEventListener('change', function(e){
    var t = e.target, n = t.getAttribute && t.getAttribute('data-fcn'); if(!n) return;
    var pr = n.split(':'), v = t.value.trim().slice(0, 12); if(!v) return;
    st.set[pr[0]].forEach(function(x){ if(x.id === pr[1]) x.name = v; }); st.setTouched = 1; save();
  });

  function ics(){
    function e(s){ return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); }
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//hoikatsu-improved-app//family//JP', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:' + e('家族カレンダー(保活アプリ)')];
    var stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    evs().forEach(function(ev){
      var d = ev.d.replace(/-/g, ''), w = who(ev.who);
      L.push('BEGIN:VEVENT', 'UID:fam-' + ev.id + '@hoikatsu-improved-app', 'DTSTAMP:' + stamp);
      if(ev.t){ var hm = ev.t.replace(':', ''); L.push('DTSTART:' + d + 'T' + hm + '00'); var en = ev.t2 || ''; if(!en){ var hh = +ev.t.slice(0, 2) + 1; en = z(Math.min(hh, 23)) + ev.t.slice(2); } L.push('DTEND:' + d + 'T' + en.replace(':', '') + '00'); }
      else L.push('DTSTART;VALUE=DATE:' + d, 'DTEND;VALUE=DATE:' + add(ev.d, 1).replace(/-/g, ''));
      if(ev.rep){ var r = 'RRULE:FREQ=' + (ev.rep === 'm' ? 'MONTHLY' : 'WEEKLY') + (ev.rep === '2w' ? ';INTERVAL=2' : ''); if(ev.until) r += ';UNTIL=' + ev.until.replace(/-/g, '') + (ev.t ? 'T235959' : ''); L.push(r);
        Object.keys(ev.skip || {}).forEach(function(s){ L.push(ev.t ? 'EXDATE:' + s.replace(/-/g, '') + 'T' + ev.t.replace(':', '') + '00' : 'EXDATE;VALUE=DATE:' + s.replace(/-/g, '')); }); }
      var note = w.name + 'の予定';
      if(ev.no && (ev.no.o || ev.no.m)) note += '。' + (ev.no.o && ev.no.m ? '送り・迎えができない' : ev.no.o ? '送りができない' : '迎えができない');
      if(ev.can && (ev.can.o || ev.can.m)) note += '。' + (ev.can.o && ev.can.m ? '送り・迎えをしてくれる' : ev.can.o ? '送りをしてくれる' : '迎えをしてくれる');
      if(ev.items) note += '。持ち物: ' + ev.items;
      L.push('SUMMARY:' + e('【' + w.name + '】' + (ev.title || '予定')), 'DESCRIPTION:' + e(note));
      if(ev.items){ var mins = ev.t ? (+ev.t.slice(0, 2)) * 60 + (+ev.t.slice(3, 5)) + 300 : 300; L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + e('明日の持ち物: ' + ev.items), 'TRIGGER:-PT' + mins + 'M', 'END:VALARM'); }
      L.push('END:VEVENT');
    });
    L.push('END:VCALENDAR');
    var a = document.createElement('a'), u = URL.createObjectURL(new Blob([L.join('\r\n')], {type:'text/calendar'}));
    a.href = u; a.download = 'hoikatsu-family.ics'; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(u); a.remove(); }, 1500);
  }

  function open(){ sheet = null; tab = 'cal'; sel = today(); ym = sel.slice(0, 7); render(); view.hidden = false; view.scrollTop = 0; document.documentElement.style.overflow = 'hidden'; }
  function close(){ sheet = null; view.hidden = true; document.documentElement.style.overflow = ''; home(); }
  window.addEventListener('popstate', function(){ if(!view.hidden) close(); });

  /* トップ: 7日以内の「送迎できる人がいない日」か、明日の持ち物 */
  function home(){
    var bn = document.getElementById('hkBanner'); if(!bn) return;
    var old = document.getElementById('fcHome'), html = '', cls = 'fc-home';
    if(prem() && evs().length){
      var gs = gapsAhead(7), tm = add(today(), 1), it = itemsOn(tm);
      if(gs.length){ cls += ' gap'; html = '<em>📆 家族カレンダー</em><b>' + md(gs[0].d) + 'は、' + gapText(gs[0].gp) + '</b><small>' + (gs.length > 1 ? 'この7日で' + gs.length + '日あります。' : '') + '祖父母や預け先に頼むか、2人で予定を調整できます</small>'; }
      else if(it.length){ html = '<em>📆 家族カレンダー</em><b>🎒 明日の持ち物: ' + esc(it.map(function(e){ return e.items; }).join('、').slice(0, 40)) + '</b><small>' + esc(it.map(function(e){ return e.title; }).join('、').slice(0, 40)) + '</small>'; }
    }
    if(!html){ if(old) old.remove(); return; }
    if(old){ if(old.dataset.h !== html){ old.dataset.h = html; old.innerHTML = html; } old.className = cls; return; }
    var c = document.createElement('button'); c.type = 'button'; c.id = 'fcHome'; c.className = cls; c.dataset.h = html; c.innerHTML = html;
    c.addEventListener('click', function(e){ e.stopPropagation(); open(); });
    bn.after(c);
  }
  /* スケジュールのタブの上に、入口 */
  function schedCard(){
    var v = document.getElementById('viewSched'); if(!v || document.getElementById('fcSched')) return;
    var first = v.querySelector('.panel'); if(!first) return;
    var gs = prem() ? gapsAhead(14) : [];
    var c = document.createElement('section'); c.className = 'panel'; c.id = 'fcSched';
    c.innerHTML = '<h2>📆 家族カレンダー</h2><p class="hint" style="margin:0 0 8px">夫婦・子ども・祖父母の予定を1つに。2人とも送り・迎えができない日を知らせます。夫婦の同期で、2人のスマホにそろいます。</p>' + (gs.length ? '<p style="margin:0 0 8px;color:#c0392b;font-weight:800">⚠️ この2週間で、送迎できる人がいない日が' + gs.length + '日あります</p>' : '') + '<button type="button" class="primary" style="width:100%">家族カレンダーを開く</button>';
    c.querySelector('button').addEventListener('click', open);
    first.after(c);
  }
  function entry(){
    var r = document.querySelector('#uxHome .ux-roadmap');
    if(r && !document.getElementById('fcRm')){
      var b = document.createElement('button'); b.type = 'button'; b.id = 'fcRm'; b.className = 'rm-azuke rm-fam';
      b.innerHTML = '<b aria-hidden="true">＋</b><em class="rm-ill" aria-hidden="true" style="font-style:normal;font-size:26px;display:grid;place-items:center">📆</em><span><strong>家族カレンダー</strong><small>夫婦・子ども・祖父母の予定を共有</small></span><span class="sp-pill">👑 有料</span><i aria-hidden="true">›</i>';
      b.addEventListener('click', function(e){ e.preventDefault(); e.stopPropagation(); open(); });
      var sc = r.querySelector('.rm-sched'); if(sc) sc.after(b); else r.appendChild(b);
    }
    home(); schedCard();
  }
  var tm; new MutationObserver(function(){ clearTimeout(tm); tm = setTimeout(entry, 180); }).observe(document.body, {childList:true, subtree:true});
  entry(); setTimeout(entry, 900);
  try{ if(/[?&]fam=1/.test(location.search)) setTimeout(open, 1000); }catch(e){}
})();
