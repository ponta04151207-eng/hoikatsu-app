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
  /* 保活の予定(区の締切・区の予定・見学・スケジュールで入れた自分の予定)は、自動で入る(ここでは変えられない)。
     区の日程は features.js の EVENTS(区のページと「令和9年4月入園を申し込まれる方へ」で確かめた日)。入園日は区の資料に書いていないので入れない */
  function extra(d){
    var out = [], X = window.HKX;
    try{
      if(X){ X.events().forEach(function(e){ if(e.date === d && e.kind !== '入園') out.push({t:e.title, k:e.kind === '締切' ? '区の締切' : '区の予定', c:e.kind === '締切' ? 'dl' : 'wd', n:e.note || ''}); });
        X.custom().forEach(function(c){ if(c.date === d) out.push({t:c.title, k:'自分の予定', c:'own', n:''}); }); }
      if(window.HK && HK.getVisits) HK.getVisits().forEach(function(v){ if(!v.ex && v.date === d) out.push({t:v.name + 'の見学', k:'見学', c:'vs', n:v.time ? v.time : ''}); });
    }catch(e){}
    return out;
  }
  function showX(){ return !only || only === 'hk'; }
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
    syncDone: function(){ if(!dirtySync) return; dirtySync = false; save(); if(!view.hidden && !sheet) render(); home(); if(window.HKrenderCal) try{ HKrenderCal(); }catch(e){} },
    /* スケジュールのカレンダーに出す家族の予定(有料のときだけ) */
    dayEvents: function(d){ if(!prem()) return []; return onDay(d).map(function(e){ return {id:e.id, who:e.who, title:e.title || '予定', name:who(e.who).name, col:colOf(e.who), t:e.t || '', items:e.items || '', icon:ICON[e.cat] || '📝'}; }); },
    gap: function(d){ if(!prem()) return ''; var gp = gap(d); return (gp.o || gp.m) ? gapText(gp) : ''; },
    gapMark: function(d){ if(!prem()) return ''; var gp = gap(d); return gp.o && gp.m ? '送迎✕' : gp.o ? '送り✕' : gp.m ? '迎え✕' : ''; },
    people: function(){ return prem() ? people().map(function(x){ return {id:x.id, name:x.name, col:colOf(x.id)}; }) : []; },
    /* スケジュールの「✏️ 予定を入れる」から、家族の予定をすぐ入れる(有料のときだけ) */
    quickAdd: function(d, title, w){ if(!prem() || !title) return false; var ww = w || (st.set.par[0] ? st.set.par[0].id : 'fam'), k = who(ww).k; var E = {id:uid(), d:d, who:ww, title:title, cat:(k === 'par' || k === 'kid' || k === 'help') ? 'other' : 'event'}; st.ev[E.id] = E; save(); home(); return true; },
    add: function(d, title, w){ open(); back = true; sel = d; ym = d.slice(0, 7); newSheet(); if(sheet && sheet.e){ if(title) sheet.e.title = title; if(w){ sheet.e.who = w; var k = who(w).k; sheet.e.cat = (k === 'par' || k === 'kid' || k === 'help') ? 'other' : 'event'; } render(); view.scrollTop = 0; } },
    edit: function(id, d){ var ev = st.ev[id]; if(!ev) return; open(); back = true; sheet = {kind:'ev', isNew:false, e:JSON.parse(JSON.stringify(ev)), on:d}; render(); view.scrollTop = 0; },
    open: function(){ open(); },
    /* スケジュールの「🔔 予定をメールでお知らせ」から、メールの登録だけの画面を開く。終わったらスケジュールに戻る */
    mail: function(){ open(); back = true; tab = 'mail'; render(); view.scrollTop = 0; },
    mailState: function(){ var ln = g(LNK, null), on = function(k){ return !ln || ln[k] === undefined ? true : !!ln[k]; }; return {tok: !!mtok(), on: !!(ln && ln.email), n: ln ? (ln.email ? 1 : 0) + (ln.email2 ? 1 : 0) : 0, eve: on('eve'), morn: on('morn')}; },
    mailItems: function(n){ var out = []; for(var i = 0; i < (n || 60); i++){ var d = add(today(), i); onDay(d).forEach(function(e){ out.push({d:d, t:'【' + who(e.who).name + '】' + (e.title || '予定'), k:'fam', tm:e.t || '', it:e.items || ''}); }); } return out.slice(0, 100); }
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
    + '.fc-sbox{margin:10px 0 0}'
    + '.fc-bar{display:flex;align-items:center;gap:8px;margin:0 0 8px}.fc-seg{display:flex;flex:1;background:var(--line,#d6e6ee);border-radius:12px;padding:3px;gap:3px}.fc-seg button{flex:1;min-height:36px;border:0;border-radius:9px;background:none;font-weight:800;font-size:14px;color:var(--muted,#5a7080)}.fc-seg button[aria-selected="true"]{background:var(--surface,#fff);color:var(--fg,#1f3340);box-shadow:0 1px 3px rgba(0,0,0,.12)}'
    + '.fc-today{min-height:42px;padding:4px 14px;border-radius:12px;font-weight:800}'
    + '.fc-flt{display:flex;gap:6px;overflow-x:auto;margin:0 0 8px;padding:0 0 2px;-webkit-overflow-scrolling:touch;scrollbar-width:none}.fc-flt::-webkit-scrollbar{display:none}.fc-flt button{flex:none;min-height:34px;padding:2px 12px;border-radius:99px;border:1.5px solid var(--line,#d6e6ee);background:var(--surface,#fff);font-weight:700;font-size:13px;white-space:nowrap}.fc-flt button[aria-pressed="true"]{border-color:var(--fg,#1f3340);background:var(--fg,#1f3340);color:#fff}.fc-flt i{display:inline-block;width:9px;height:9px;border-radius:99px;margin-right:5px;vertical-align:0}'
    + '.fc-card.fc-cal{padding:8px 0 0;overflow:hidden}.fc-cal .fc-mh{padding:0 8px 4px}.fc-cal .fc-mh b{font-size:18px;letter-spacing:.02em}.fc-cal .fc-mh button{border:0;background:none;font-size:22px;min-width:44px}'
    + '.fc-cal .fc-grid{gap:0;border-top:1px solid #e3ebef}.fc-cal .fc-wd{padding:5px 0;font-size:11px;border-bottom:1px solid #e3ebef}'
    + '.fc-cal .fc-d{min-height:84px!important;height:auto!important;border:0;border-radius:0;border-right:1px solid #eef3f5;border-bottom:1px solid #eef3f5;padding:3px 1px 2px;gap:1px;align-items:stretch;background:var(--surface,#fff);touch-action:pan-y}.fc-cal .fc-d.c6{border-right:0}'
    + '.fc-cal .fc-d.c0{background:#fffafa}.fc-cal .fc-d.c6{background:#f8fbff}.fc-cal .fc-d.out{opacity:1}.fc-cal .fc-d.out>*{opacity:.35}'
    + '.fc-cal .fc-d .n{font-size:12.5px;font-weight:700;line-height:20px;height:20px;min-width:20px;align-self:center;text-align:center;border-radius:99px;padding:0 4px}.fc-cal .fc-d.c0 .n,.fc-cal .fc-d.hol .n{color:#d23b2f}.fc-cal .fc-d.c6 .n{color:#2d6fb5}'
    + '.fc-cal .fc-d.td .n{background:var(--accent,#0f8a7a);color:#fff}.fc-cal .fc-d.sel{background:var(--accent-soft,#dff4ee);outline:0;box-shadow:inset 0 0 0 2px var(--accent,#0f8a7a)}.fc-cal .fc-d.gap{background:#fdeceb}'
    + '.fc-cal .fc-p{font-size:10.5px;line-height:15px;max-height:15px;border-radius:3px;padding:0 2px;margin:0 1px}'
    + '.fc-list{padding:0}.fc-list>:first-child{border-radius:16px 16px 0 0}.fc-lh{padding:8px 14px;font-weight:800;font-size:14px;background:#f3f7f9;border-bottom:1px solid #e3ebef;position:sticky;top:60px;z-index:1}.fc-lh em{font-style:normal;font-size:11.5px;background:var(--accent,#0f8a7a);color:#fff;border-radius:99px;padding:1px 8px;margin-left:4px}.fc-lh .hn{font-size:12px;color:#d23b2f;margin-left:4px}.fc-lh.su{color:#b8322a}.fc-lh.sa{color:#2d5f99}.fc-day .fc-lh{position:static}'
    + '.fc-lr{display:flex;gap:10px;align-items:center;padding:10px 14px;border-bottom:1px solid #eef3f5;cursor:pointer}.fc-lr:last-child{border-bottom:0}.fc-lr.fc-xr{cursor:default}.fc-lr .tm{flex:none;width:42px;font-size:13px;font-weight:800;text-align:right;line-height:1.25;color:var(--fg,#1f3340)}.fc-lr .tm small{font-weight:600;color:var(--muted,#5a7080)}.fc-lr .bar{flex:none;width:4px;align-self:stretch;border-radius:4px}.fc-lr .tx{flex:1;min-width:0}.fc-lr b{display:block;font-size:15px;line-height:1.4}.fc-lr small{display:block;font-size:12.5px;color:var(--muted,#5a7080)}.fc-lr .ar{flex:none;color:#9aa7b1;font-size:20px}'
    + '.fc-fab{position:fixed;right:18px;bottom:calc(22px + env(safe-area-inset-bottom));z-index:5;width:60px;height:60px;border-radius:99px;border:0;background:var(--accent,#0f8a7a);color:#fff;font-size:32px;font-weight:400;line-height:1;box-shadow:0 4px 14px rgba(0,0,0,.25)}'
    + '.fc-cal .fc-p.hk{background:#fff;box-shadow:inset 3px 0 0 currentColor;padding-left:4px;font-weight:800}.fc-p.hk.dl{color:#c62f24}.fc-p.hk.wd{color:#2a6fb0}.fc-p.hk.vs{color:#a86f00}.fc-p.hk.own{color:#6a4fb8}.fc-tag.hka{background:#eef2f6;color:#4a5a66}'
    + '.fc-mail{margin:12px 0 0;border:1.5px dashed var(--line,#d6e6ee);border-radius:12px;padding:10px 12px;background:#fafcfd;font-size:13.5px;line-height:1.6}.fc-mail small{display:block;color:var(--muted,#5a7080);font-size:12px}.fc-mail b{display:block;margin:2px 0 4px}.fc-mail p{margin:4px 0}.fc-mini{min-height:30px!important;padding:0 10px;font-size:12.5px;border-radius:8px}'
    + '#fcView .fc-in{padding-bottom:100px}body:not(#_):not(#_) #fcView .fc-cal .fc-d{min-height:84px!important}'
    + '.fc-top .primary{flex:none;width:auto!important;min-height:40px;padding:6px 20px}.fc-big{font-size:19px!important;font-weight:700;min-height:52px!important;border:0!important;border-bottom:2px solid var(--line,#d6e6ee)!important;border-radius:0!important;padding:6px 2px!important;background:none!important}.fc-big:focus{border-bottom-color:var(--accent,#0f8a7a)!important;outline:0}'
    + '.fc-more{margin:12px 0 0;border:1.5px solid var(--line,#d6e6ee);border-radius:12px;padding:0 12px}.fc-more summary{display:block!important;cursor:pointer;padding:10px 0;list-style:none;min-height:0!important}.fc-more summary::-webkit-details-marker{display:none}.fc-more summary b{display:block;font-size:14px}.fc-more summary b:after{content:" ▾";color:var(--muted,#5a7080)}.fc-more[open] summary b:after{content:" ▴"}.fc-more summary small{display:block;font-size:12.5px;color:var(--muted,#5a7080);margin-top:2px}.fc-more[open]{padding-bottom:10px}';
  document.head.appendChild(css);

  var view = document.createElement('div'); view.id = 'fcView'; view.hidden = true; view.setAttribute('role', 'dialog'); view.setAttribute('aria-label', '家族カレンダー');
  document.body.appendChild(view);
  var ym = today().slice(0, 7), sel = today(), tab = 'cal', sheet = null; /* sheet: 入力中の予定 or 記録 */

  /* 祝日(内閣府「国民の祝日」令和8年・令和9年) */
  var HOL = {'2026-01-01':'元日','2026-01-12':'成人の日','2026-02-11':'建国記念の日','2026-02-23':'天皇誕生日','2026-03-20':'春分の日','2026-04-29':'昭和の日','2026-05-03':'憲法記念日','2026-05-04':'みどりの日','2026-05-05':'こどもの日','2026-05-06':'休日','2026-07-20':'海の日','2026-08-11':'山の日','2026-09-21':'敬老の日','2026-09-22':'休日','2026-09-23':'秋分の日','2026-10-12':'スポーツの日','2026-11-03':'文化の日','2026-11-23':'勤労感謝の日',
    '2027-01-01':'元日','2027-01-11':'成人の日','2027-02-11':'建国記念の日','2027-02-23':'天皇誕生日','2027-03-21':'春分の日','2027-03-22':'休日','2027-04-29':'昭和の日','2027-05-03':'憲法記念日','2027-05-04':'みどりの日','2027-05-05':'こどもの日','2027-07-19':'海の日','2027-08-11':'山の日','2027-09-20':'敬老の日','2027-09-23':'秋分の日','2027-10-11':'スポーツの日','2027-11-03':'文化の日','2027-11-23':'勤労感謝の日'};
  window.HK_HOL = HOL;
  var mode = 'm', only = ''; /* mode: m=月 / l=リスト、only: この人だけ表示 */
  function vis(e){ return !only || e.who === only; } /* only === 'hk' のときは家族の予定を出さない(e.who と一致しないので) */
  function tm2(e){ return e.t ? e.t.replace(/^0/, '') : ''; }
  function filterBar(){
    var ps = people().concat([{id:'fam', name:'家族みんな'}]);
    return '<div class="fc-flt" role="group" aria-label="表示する人"><button type="button" data-fcf="" aria-pressed="' + (!only) + '">全員</button><button type="button" data-fcf="hk" aria-pressed="' + (only === 'hk') + '">🏛 保活の予定</button>' + ps.map(function(x){ return '<button type="button" data-fcf="' + esc(x.id) + '" aria-pressed="' + (only === x.id) + '"><i style="background:' + colOf(x.id) + '"></i>' + esc(x.name) + '</button>'; }).join('') + '</div>';
  }
  function monthGrid(){
    var y = +ym.slice(0, 4), m = +ym.slice(5, 7), first = new Date(y, m - 1, 1), start = new Date(y, m - 1, 1 - first.getDay());
    var h = '<div class="fc-mh"><button type="button" data-fc="prev" aria-label="前の月">‹</button><b>' + y + '年 ' + m + '月</b><button type="button" data-fc="next" aria-label="次の月">›</button></div><div class="fc-grid" id="fcGrid">';
    h += WD.split('').map(function(w, i){ return '<div class="fc-wd' + (i === 0 ? ' su' : i === 6 ? ' sa' : '') + '">' + w + '</div>'; }).join('');
    for(var i = 0; i < 42; i++){
      var dt = new Date(start); dt.setDate(start.getDate() + i); var d = ymd(dt);
      if(i === 35 && dt.getMonth() !== m - 1) break;
      var L = onDay(d).filter(vis), gp = only === 'hk' ? {o:false, m:false} : gap(d);
      var pl = L.map(function(e){ return '<b class="fc-p" style="background:' + colOf(e.who) + '">' + esc(e.title || '予定') + '</b>'; }).concat(showX() ? extra(d).map(function(x){ return '<b class="fc-p hk ' + x.c + '">' + esc(x.t) + '</b>'; }) : []);
      var pn = pl.length > 4 ? 3 : 4, dots = pl.slice(0, pn).join('') + (pl.length > pn ? '<b class="fc-p more">他' + (pl.length - pn) + '件</b>' : '');
      var cls = 'fc-d c' + dt.getDay() + (dt.getMonth() !== m - 1 ? ' out' : '') + (d === today() ? ' td' : '') + (HOL[d] ? ' hol' : '') + ((gp.o || gp.m) ? ' gap' : '') + (d === sel ? ' sel' : '');
      var lab = md(d) + (HOL[d] ? '、' + HOL[d] : '') + (L.length ? '、予定' + L.length + '件' : '') + ((gp.o || gp.m) ? '、' + gapText(gp) : '');
      h += '<button type="button" class="' + cls + '" data-fcd="' + d + '" aria-label="' + esc(lab) + '"><span class="n">' + dt.getDate() + '</span><span class="fc-dots">' + dots + '</span>' + ((gp.o || gp.m) ? '<span class="g">' + (gp.o && gp.m ? '送迎' : gp.o ? '送り' : '迎え') + '✕</span>' : '') + (itemsOn(d).length && only !== 'hk' ? '<span class="bg" aria-hidden="true">🎒</span>' : '') + '</button>';
    }
    h += '</div>';
    return h;
  }
  function evRow(e, d){
    var w = who(e.who), tags = '';
    if(e.no && (e.no.o || e.no.m)) tags += '<span class="fc-tag">' + (e.no.o && e.no.m ? '送り・迎えできない' : e.no.o ? '送りできない' : '迎えできない') + '</span>';
    if(e.can && (e.can.o || e.can.m)) tags += '<span class="fc-tag ok">' + (e.can.o && e.can.m ? '送り・迎えしてくれる' : e.can.o ? '送りしてくれる' : '迎えしてくれる') + '</span>';
    if(e.rep) tags += '<span class="fc-tag rp">' + ({w:'毎週', '2w':'2週ごと', m:'毎月'})[e.rep] + '</span>';
    if(e.items && e.items.trim()) tags += '<span class="fc-tag it">🎒 ' + esc(e.items.trim().slice(0, 30)) + '</span>';
    return '<div class="fc-lr" data-fce="' + esc(e.id) + '" data-fcon="' + d + '" role="button" tabindex="0"><span class="tm">' + (e.t ? esc(tm2(e)) + (e.t2 ? '<br><small>' + esc(e.t2.replace(/^0/, '')) + '</small>' : '') : '終日') + '</span><span class="bar" style="background:' + colOf(e.who) + '"></span><div class="tx"><b>' + (ICON[e.cat] || '📝') + ' ' + esc(e.title || '(題名なし)') + '</b><small>' + esc(w.name) + '</small>' + tags + '</div><span class="ar" aria-hidden="true">›</span></div>';
  }
  var HKC = {dl:'#c62f24', wd:'#2a6fb0', vs:'#a86f00', own:'#6a4fb8'};
  function exRow(x){ return '<div class="fc-lr fc-xr"><span class="tm">終日</span><span class="bar" style="background:' + (HKC[x.c] || '#b8c4cc') + '"></span><div class="tx"><b>' + ({dl:'⏰ ', wd:'🏛 ', vs:'👀 ', own:'📝 '}[x.c] || '') + esc(x.t) + '</b><small>' + esc(x.k) + (x.n ? ' ・ ' + esc(x.n) : '') + '</small><span class="fc-tag hka">保活の予定・自動で入りました</span></div></div>'; }
  function dayHead(d){ var k = left(d); return md(d) + (k === 0 ? ' <em>今日</em>' : k === 1 ? ' <em>明日</em>' : '') + (HOL[d] ? ' <span class="hn">' + esc(HOL[d]) + '</span>' : ''); }
  function renderList(){
    var h = '', n = 0, d0 = today();
    for(var i = 0; i < 60; i++){
      var d = add(d0, i), L = onDay(d).filter(vis), X = showX() ? extra(d) : [], gp = gap(d);
      if(!L.length && !X.length) continue;
      n++;
      h += '<div class="fc-lh' + (pd(d).getDay() === 0 || HOL[d] ? ' su' : pd(d).getDay() === 6 ? ' sa' : '') + '">' + dayHead(d) + ((gp.o || gp.m) ? ' <span class="fc-tag">' + gapText(gp) + '</span>' : '') + '</div>' + L.map(function(e){ return evRow(e, d); }).join('') + X.map(exRow).join('');
    }
    return '<section class="fc-card fc-list">' + (n ? h : '<p class="fc-hint" style="margin:0;padding:14px">これから60日の予定はありません。右下の「＋」から入れられます。</p>') + '</section>';
  }
  function renderCal(){
    var h = '', gs = gapsAhead(30);
    if(gs.length){
      h += '<div class="fc-warn"><b>⚠️ この30日で、送り・迎えができる人がいない日が' + gs.length + '日あります</b><ul>' + gs.slice(0, 3).map(function(x){ return '<li>' + md(x.d) + ': ' + gapText(x.gp) + '</li>'; }).join('') + '</ul><small>祖父母などに頼めたら、その人の「送迎してくれる」予定を入れると消えます。</small></div>';
    }
    var tm = add(today(), 1), it = itemsOn(tm);
    if(it.length) h += '<div class="fc-bring">🎒 <b>明日(' + md(tm) + ')の持ち物</b><br>' + it.map(function(e){ return esc(e.title) + ': ' + esc(e.items); }).join('<br>') + '</div>';
    h += '<div class="fc-bar"><div class="fc-seg" role="tablist"><button type="button" role="tab" data-fcv="m" aria-selected="' + (mode === 'm') + '">月</button><button type="button" role="tab" data-fcv="l" aria-selected="' + (mode === 'l') + '">リスト</button></div><button type="button" class="fc-today" data-fc="today">今日</button><button type="button" class="fc-today" data-fc="bell" aria-label="メールのお知らせの設定">🔔</button></div>';
    h += filterBar();
    if(mode === 'l'){ h += renderList(); }
    else {
      h += '<section class="fc-card fc-cal">' + monthGrid() + '</section>';
      var L = onDay(sel).filter(vis), X = showX() ? extra(sel) : [], gp = gap(sel);
      h += '<section class="fc-card fc-list fc-day"><div class="fc-lh">' + dayHead(sel) + ((gp.o || gp.m) ? ' <span class="fc-tag">' + gapText(gp) + '</span>' : '') + '</div>'
        + L.map(function(e){ return evRow(e, sel); }).join('') + X.map(exRow).join('')
        + (L.length || X.length ? '' : '<p class="fc-hint" style="margin:0;padding:10px 14px">予定はありません。日付をもう一度タップすると、この日に予定を入れられます。</p>')
        + '</section>';
    }
    h += '<button type="button" class="fc-fab" data-fc="new" aria-label="予定を入れる">＋</button>';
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

  /* ===== 前の日の夜・当日の朝のメール(有料の人のスマホで登録。2人分のアドレスまで) ===== */
  var LNK = 'hoikatsu-improved-mail-v1', nt = {step:0, slot:1, addr:'', msg:''};
  function mtok(){ try{ return window.HKX && HKX.tok ? HKX.tok() : ''; }catch(e){ return ''; } }
  function mapi(path, body){ return fetch(window.HKX.api + path, {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify(body)}).then(function(r){ return r.json(); }); }
  /* メールの見本: 次に予定がある日の、前の日の夜に届く1通 */
  function preview(ln){
    var fam = !ln || ln.fam !== false;
    for(var i = 1; i <= 45; i++){
      var d = add(today(), i), L = [];
      extra(d).forEach(function(x){ L.push({tm:'', s:x.c === 'dl' ? '⏰ 締切: ' + x.t : x.c === 'wd' ? '🏛 区の予定: ' + x.t : x.c === 'vs' ? '👀 見学: ' + x.t : '📝 ' + x.t}); });
      if(fam) onDay(d).forEach(function(e){ L.push({tm:e.t || '', s:'・' + (e.t ? e.t.replace(/^0/, '') + ' ' : '') + '【' + who(e.who).name + '】' + (e.title || '予定') + (e.items ? '(持ち物: ' + e.items + ')' : '')}); });
      if(!L.length) continue;
      L.sort(function(a, b){ return a.tm < b.tm ? -1 : 1; });
      var dl = extra(d).some(function(x){ return x.c === 'dl'; });
      return '<div class="fc-mail"><small>見本: ' + md(add(d, -1)) + 'の夜8時に届くメール</small><b>【保活アプリ】' + (dl ? '明日が締切です' : '明日の予定(' + L.length + '件)') + '</b><p>明日、' + md(d) + 'の予定です。</p><p>' + L.map(function(x){ return esc(x.s); }).join('<br>') + '</p></div>';
    }
    return '';
  }
  function noticeCard(){
    var tok = mtok(), ln = g(LNK, null), h = '<section class="fc-card fc-f" id="fcNt"><h3>🔔 前の日の夜と当日の朝に、メールで知らせる</h3>'
      + '<p class="fc-hint" style="margin:0 0 6px;color:var(--fg,#1f3340)">区の締切・結果の日・見学の日と、家族カレンダーの予定を、<b>前の日の夜8時</b>と<b>当日の朝7時</b>にまとめて送ります。予定がない日は届きません。夫婦2人のアドレスに送れます。</p>';
    if(!tok){
      h += '<p class="fc-hint">このスマホでは登録できません。有料プランを買った人のスマホの、この画面から、2人分のアドレスを登録できます。</p>' + preview(null) + '</section>';
      return h;
    }
    var m = '<p class="fc-hint" role="status" id="fcNtM" style="color:var(--fg,#1f3340);font-weight:700">' + esc(nt.msg) + '</p>';
    if(nt.step === 1){
      return h + '<p class="fc-hint" style="color:var(--fg,#1f3340)"><b>' + esc(nt.addr) + '</b> に「【保活アプリ】確認の番号」のメールを送りました。6けたの番号を入れてください。' + (nt.slot === 2 ? '相手のスマホに届いたメールの番号を、教えてもらってください。' : '') + '</p>'
        + '<label class="l" for="fcNc">確認の番号</label><input type="text" id="fcNc" inputmode="numeric" maxlength="6" placeholder="例: 123456" autocomplete="one-time-code">'
        + '<button type="button" class="primary fc-btn" data-fc="ntverify">登録する</button><button type="button" class="fc-btn" data-fc="ntback">アドレスを入れ直す</button>' + m + '</section>';
    }
    if(!ln || nt.step === 2){
      var two = ln && nt.step === 2;
      return h + '<label class="l" for="fcNa">' + (two ? '相手のメールアドレス' : 'メールアドレス') + '</label><input type="text" id="fcNa" inputmode="email" autocomplete="email" placeholder="例: hoikatsu@example.com" value="' + esc(nt.addr) + '">'
        + '<button type="button" class="primary fc-btn" data-fc="ntstart">確認の番号を送る</button>' + (two ? '<button type="button" class="fc-btn" data-fc="ntback">やめる</button>' : '')
        + '<p class="fc-hint">アドレスは、お知らせを送るためだけに使います。メールの「通知を止める」から、いつでも止められます。</p>' + m + preview(ln) + '</section>';
    }
    var on = function(k){ return ln[k] === undefined ? true : !!ln[k]; };
    h += '<p style="margin:6px 0;font-weight:800">✅ 送り先</p><p class="fc-hint" style="margin:0;color:var(--fg,#1f3340)">1. ' + esc(ln.email || '') + (ln.email2 ? '<br>2. ' + esc(ln.email2) + ' <button type="button" class="fc-mini" data-fc="ntdel2">消す</button>' : '') + '</p>'
      + (ln.email2 ? '' : '<button type="button" class="fc-btn" data-fc="ntadd2">＋ 相手のアドレスも足す</button>')
      + '<label class="l">届く時間と内容</label>'
      + '<label class="fc-ck"><input type="checkbox" id="fcNe"' + (on('eve') ? ' checked' : '') + '>前の日の夜8時</label>'
      + '<label class="fc-ck"><input type="checkbox" id="fcNm2"' + (on('morn') ? ' checked' : '') + '>当日の朝7時</label>'
      + '<label class="fc-ck"><input type="checkbox" id="fcNf"' + (on('fam') ? ' checked' : '') + '>家族カレンダーの予定も入れる</label>'
      + '<button type="button" class="primary fc-btn" data-fc="ntsave">この内容で送ってもらう</button>' + m + preview(ln) + '</section>';
    return h;
  }
  function ntSay(t){ nt.msg = t; var x = document.getElementById('fcNtM'); if(x) x.textContent = t; }
  var NTERR = {address:'メールアドレスの形が、正しくないようです。', wait:'1分ほど待ってから、もう一度押してください。', inactive:'有料期間が終わっているため、登録できません。', send:'メールを送れませんでした。アドレスを確かめてください。', code:'番号が違います。メールの番号を、もう一度確かめてください。', expired:'番号の期限が切れました。もう一度、番号を送ってください。', first:'先に、1人目のアドレスを登録してください。'};
  function ntAct(a){
    var tok = mtok(); if(!tok) return;
    var ln = g(LNK, null);
    if(a === 'ntstart'){ nt.addr = (document.getElementById('fcNa').value || '').trim(); if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nt.addr)){ ntSay(NTERR.address); return; }
      nt.slot = ln ? 2 : 1; ntSay('送っています…');
      mapi('/mail/start', {token:tok, email:nt.addr, slot:nt.slot}).then(function(j){ if(!j.ok) throw new Error(j.error); nt.step = 1; nt.msg = ''; render(); var c = document.getElementById('fcNc'); if(c) c.focus(); })
        .catch(function(e){ ntSay(NTERR[e.message] || '送れませんでした。通信を確かめて、もう一度試してください。'); }); return; }
    if(a === 'ntverify'){ var c = (document.getElementById('fcNc').value || '').trim(); ntSay('確かめています…');
      mapi('/mail/verify', {token:tok, code:c, slot:nt.slot}).then(function(j){ if(!j.ok) throw new Error(j.error);
        if(nt.slot === 2){ var o = g(LNK, {}); o.email2 = j.email2; p(LNK, o); nt = {step:0, slot:1, addr:'', msg:'✅ 相手のアドレスも登録しました。'}; render(); return; }
        p(LNK, {email:j.email, t:0, eve:true, morn:true, fam:true}); nt = {step:0, slot:1, addr:'', msg:'✅ 登録できました。前の日の夜8時と当日の朝7時に届きます。'};
        return mapi('/mail/opt', {token:tok, eve:true, morn:true, fam:true}).then(function(){ if(window.HKmail) HKmail.sync(); render(); });
      }).catch(function(e){ ntSay(NTERR[e.message] || '確かめられませんでした。'); if(e.message === 'expired'){ nt.step = ln ? 2 : 0; setTimeout(render, 1500); } }); return; }
    if(a === 'ntback'){ nt = {step:0, slot:1, addr:'', msg:''}; render(); return; }
    if(a === 'ntadd2'){ nt = {step:2, slot:2, addr:'', msg:''}; render(); return; }
    if(a === 'ntdel2'){ if(!confirm('相手のアドレスへの送信をやめますか?')) return; mapi('/mail/stop2', {token:tok}).then(function(){ var o = g(LNK, {}); delete o.email2; p(LNK, o); nt.msg = '相手のアドレスへの送信をやめました。'; render(); }).catch(function(){ ntSay('できませんでした。あとで、もう一度試してください。'); }); return; }
    if(a === 'ntsave'){ var ck = function(id){ var x = document.getElementById(id); return !!(x && x.checked); }, o = {token:tok, eve:ck('fcNe'), morn:ck('fcNm2'), fam:ck('fcNf')};
      ntSay('保存しています…');
      mapi('/mail/opt', o).then(function(j){ if(!j.on) throw new Error('off'); var l = g(LNK, {}); l.eve = o.eve; l.morn = o.morn; l.fam = o.fam; p(LNK, l); if(window.HKmail) HKmail.sync(); nt.msg = '✅ 保存しました。' + (o.eve || o.morn ? '' : '夜と朝のお知らせは止まっています。'); render(); })
        .catch(function(){ ntSay('保存できませんでした。通信を確かめて、もう一度試してください。'); }); }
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
    h += noticeCard();
    h += '<section class="fc-card"><h3>🗓 スマホのカレンダーに入れる</h3><p class="fc-hint" style="margin:0">家族カレンダーの予定を、まとめて.icsファイルにします。開くと、スマホのカレンダーアプリに入ります。繰り返しの予定も入ります。持ち物がある予定は、前の日の夜7時にお知らせが鳴ります。</p><button type="button" class="fc-btn" data-fc="ics"' + (evs().length ? '' : ' disabled') + '>📥 カレンダーに入れる(.icsファイル)</button><p class="fc-hint">入れたあとに変えた予定は、もう一度入れ直してください。</p></section>';
    return h;
  }

  /* 予定の入力 */
  function sheetEv(){
    var e = sheet.e, w = who(e.who), kind = w.k === 'del' ? 'fam' : w.k;
    var chipsWho = people().concat([{id:'fam', name:'家族みんな', k:'fam'}]).map(function(x){ return '<button type="button" data-fcw="' + esc(x.id) + '" aria-pressed="' + (e.who === x.id) + '"><i style="background:' + colOf(x.id) + '"></i>' + esc(x.name) + '</button>'; }).join('');
    var chipsCat = CATS[kind].map(function(c){ return '<button type="button" data-fcc="' + c[0] + '" aria-pressed="' + (e.cat === c[0]) + '">' + (ICON[c[0]] || '') + ' ' + c[1] + '</button>'; }).join('');
    var catName = (CATS[kind].filter(function(c){ return c[0] === e.cat; })[0] || ['', ''])[1];
    var sum = [(ICON[e.cat] || '') + ' ' + catName];
    if(e.no && (e.no.o || e.no.m)) sum.push(e.no.o && e.no.m ? '送り・迎えできない' : e.no.o ? '送りできない' : '迎えできない');
    if(e.can && (e.can.o || e.can.m)) sum.push(e.can.o && e.can.m ? '送り・迎えしてくれる' : e.can.o ? '送りしてくれる' : '迎えしてくれる');
    if(e.items) sum.push('🎒 持ち物');
    if(e.rep) sum.push(({w:'毎週', '2w':'2週ごと', m:'毎月'})[e.rep]);
    var more = sheet.more != null ? sheet.more : !sheet.isNew;
    var h = '<div class="fc-top"><button type="button" data-fc="cancel">‹ もどる</button><b>' + (sheet.isNew ? '予定を入れる' : '予定を変える') + '</b><button type="button" class="primary" data-fc="save">保存</button></div><div class="fc-in"><section class="fc-card fc-f fc-qa">'
      + '<input type="text" id="fcT" class="fc-big" maxlength="40" aria-label="題名" placeholder="' + ({par:'予定のタイトル(例: 大阪に出張)', kid:'予定のタイトル(例: 運動会)', help:'予定のタイトル(例: お迎えをお願い)', fam:'予定のタイトル(例: 家族で帰省)'})[kind] + '" value="' + esc(e.title || '') + '">'
      + '<div class="fc-row"><div><label class="l" for="fcD">📅 日付</label><input type="date" id="fcD" value="' + esc(e.d) + '"></div><div><label class="l" for="fcTm">🕘 時間(なくてもOK)</label><input type="time" id="fcTm" value="' + esc(e.t || '') + '"></div></div>'
      + '<label class="l">👤 誰の予定?</label><div class="fc-chips">' + chipsWho + '</div>'
      + '<details class="fc-more" id="fcMore"' + (more ? ' open' : '') + '><summary><b>種類・送迎・持ち物・繰り返し</b><small>' + esc(sum.join(' ・ ')) + '</small></summary>'
      + '<label class="l">種類</label><div class="fc-chips">' + chipsCat + '</div>';
    if(kind === 'par') h += '<label class="l">この日は</label><label class="fc-ck"><input type="checkbox" id="fcNo"' + (e.no && e.no.o ? ' checked' : '') + '>朝の送りができない</label><label class="fc-ck"><input type="checkbox" id="fcNm"' + (e.no && e.no.m ? ' checked' : '') + '>お迎えができない</label><p class="fc-hint">2人とも「できない」日は、カレンダーに赤く出ます。</p>';
    if(kind === 'help') h += '<label class="l">この日は</label><label class="fc-ck"><input type="checkbox" id="fcCo"' + (e.can && e.can.o ? ' checked' : '') + '>朝の送りをしてくれる</label><label class="fc-ck"><input type="checkbox" id="fcCm"' + (e.can && e.can.m ? ' checked' : '') + '>お迎えをしてくれる</label>';
    h += '<label class="l" for="fcIt">持ち物(あれば)</label><input type="text" id="fcIt" maxlength="80" placeholder="例: 水着、タオル、お弁当" value="' + esc(e.items || '') + '"><p class="fc-hint">前の日に、トップとカレンダーに「明日の持ち物」が出ます。</p>'
      + '<div class="fc-row"><div><label class="l" for="fcR">繰り返し</label><select id="fcR">' + [['', 'しない'], ['w', '毎週'], ['2w', '2週ごと'], ['m', '毎月(同じ日)']].map(function(o){ return '<option value="' + o[0] + '"' + ((e.rep || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div><div><label class="l" for="fcU">繰り返しの終わり</label><input type="date" id="fcU" value="' + esc(e.until || '') + '"></div></div></details>'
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
    return '<section class="fc-card"><h3>📆 夫婦・子ども・祖父母の予定を、1つのカレンダーに</h3><ul class="fc-hint" style="padding-left:18px;margin:0;font-size:13.5px;line-height:1.8;color:var(--fg,#1f3340)"><li>区の締切・結果の日・見学の日が、自動で入る</li><li>前の日の夜8時と当日の朝7時に、夫婦2人へメールでお知らせ</li><li>夫婦それぞれの予定を色分け</li><li>2人とも送り・迎えができない日を知らせる</li><li>子どもの行事・健診・予防接種・習い事</li><li>前の日に「明日の持ち物」</li><li>毎週・毎月の繰り返し</li><li>熱を出した日と、休んだ人の回数の記録</li><li>夫婦の同期で2人のスマホにそろう(祖父母も参加できます)</li><li>スマホのカレンダーに入れる</li></ul></section>'
      + '<section class="fc-card"><div class="fc-lock"><span class="fc-pin">🔒 有料プラン</span><div class="fc-blur" aria-hidden="true"><div class="fc-grid">' + dummyDays + '</div></div></div>'
      + '<button type="button" class="primary fc-btn" data-fc="paid">有料プランを見る</button>'
      + '<p class="fc-hint" style="margin-top:10px">👪 夫婦のどちらかが有料プランなら、もう1人は料金なしで使えます。相手から部屋のコードをもらって、参加してください。</p>'
      + '<button type="button" class="fc-btn" data-fc="ptjoin">相手のコードで参加する</button></section>';
  }

  function render(){
    if(sheet){ view.innerHTML = sheet.kind === 'ev' ? sheetEv() : sheetSick(); return; }
    if(tab === 'mail' && prem()){ view.innerHTML = '<div class="fc-top"><button type="button" data-fc="close">‹ もどる</button><b>🔔 予定をメールでお知らせ</b></div><div class="fc-in">' + noticeCard() + '</div>'; return; }
    var h = '<div class="fc-top"><button type="button" data-fc="close">‹ もどる</button><b>' + CR + ' 家族カレンダー</b></div><div class="fc-in">';
    if(!prem()){ view.innerHTML = h + lockView() + '</div>'; return; }
    h += '<div class="fc-tabs" role="tablist">' + [['cal', '📆 カレンダー'], ['sick', '🤒 熱の日'], ['set', '⚙️ 家族・共有']].map(function(t){ return '<button type="button" role="tab" data-fct="' + t[0] + '" aria-selected="' + (tab === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div>';
    h += tab === 'sick' ? renderSick() : tab === 'set' ? renderSet() : renderCal();
    h += '</div>';
    view.innerHTML = h;
  }

  function readEv(){
    var dm = document.getElementById('fcMore'); if(dm) sheet.more = dm.open;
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
    if(t.hasAttribute('data-fcd')){ var nd = t.getAttribute('data-fcd'); if(nd === sel && nd.slice(0, 7) === ym){ a = 'new'; } else { sel = nd; if(sel.slice(0, 7) !== ym) ym = sel.slice(0, 7); render(); var dc = view.querySelector('.fc-day'); if(dc && dc.getBoundingClientRect().top > window.innerHeight - 140) dc.scrollIntoView({behavior:'smooth', block:'center'}); return; } }
    if(t.hasAttribute('data-fcv')){ mode = t.getAttribute('data-fcv'); render(); return; }
    if(t.hasAttribute('data-fcf')){ only = t.getAttribute('data-fcf'); render(); return; }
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
    if(a === 'today'){ sel = today(); ym = sel.slice(0, 7); render(); return; }
    if(a === 'prev' || a === 'next'){ var d = pd(ym + '-01'); d.setMonth(d.getMonth() + (a === 'prev' ? -1 : 1)); ym = ymd(d).slice(0, 7); render(); return; }
    if(a === 'new'){ newSheet(); return; }
    if(a === 'cancel'){ sheet = null; if(back){ close(); return; } render(); return; }
    if(a === 'save'){ readEv(); var E = sheet.e; if(!E.title){ E.title = (CATS[who(E.who).k] || CATS.fam).filter(function(c){ return c[0] === E.cat; }).map(function(c){ return c[1]; })[0] || '予定'; }
      if(E.until && E.until < E.d) E.until = ''; st.ev[E.id] = E; save(); sel = E.d; ym = E.d.slice(0, 7); sheet = null; tab = 'cal'; if(back){ close(); return; } render(); home(); return; }
    if(a === 'delall'){ if(!confirm('この予定を消しますか?')) return; delete st.ev[sheet.e.id]; save(); sheet = null; if(back){ close(); return; } render(); home(); return; }
    if(a === 'delone'){ var E2 = st.ev[sheet.e.id]; if(E2){ E2.skip = E2.skip || {}; E2.skip[sheet.on] = 1; save(); } sheet = null; if(back){ close(); return; } render(); home(); return; }
    if(a === 'sicknew'){ var k1 = st.set.kids[0]; sheet = {kind:'sick', isNew:true, r:{id:uid(), d:today(), kid:k1 ? k1.id : '', who:st.set.par[0] ? st.set.par[0].id : 'other'}}; render(); view.scrollTop = 0; return; }
    if(a === 'sicksave'){ readSick(); st.sick[sheet.r.id] = sheet.r; save(); sheet = null; tab = 'sick'; render(); return; }
    if(a === 'sickdel'){ if(!confirm('この記録を消しますか?')) return; delete st.sick[sheet.r.id]; save(); sheet = null; render(); return; }
    if(a === 'addkid'){ st.set.kids.push({id:'k' + uid(), name:'子ども' + (st.set.kids.length + 1)}); st.setTouched = 1; save(); render(); return; }
    if(a === 'addhelp'){ st.set.help.push({id:'h' + uid(), name:'手伝ってくれる人' + (st.set.help.length + 1)}); st.setTouched = 1; save(); render(); return; }
    if(a === 'ics'){ ics(); return; }
    if(a === 'bell'){ tab = 'set'; render(); var nc = document.getElementById('fcNt'); if(nc) nc.scrollIntoView({block:'start'}); return; }
    if(/^nt/.test(a)){ ntAct(a); return; }
    if(a === 'azuke'){ close(); var az = document.querySelector('#uxHome .rm-azuke:not(.rm-sched):not(.rm-niji):not(.rm-ninsho):not(.rm-fam):not(.rm-after)'); if(az) az.click(); return; }
    if(a === 'sync'){ close(); var tp = document.getElementById('tabPlus'); if(tp) tp.click(); setTimeout(function(){ var d5 = document.getElementById('hkD5'); if(d5){ d5.open = true; d5.scrollIntoView({block:'start'}); } }, 250); return; }
    if(a === 'ptjoin'){ close(); var tp2 = document.getElementById('tabPlus'); if(tp2) tp2.click(); setTimeout(function(){ var bx = document.getElementById('hkPtBox'); if(bx){ bx.scrollIntoView({block:'center'}); var ip = document.getElementById('hkPtIn'); if(ip) ip.focus(); } }, 250); return; }
    if(a === 'paid'){ close(); var s = [].slice.call(document.querySelectorAll('nav button,nav a')).filter(function(x){ return /設定/.test(x.textContent); })[0]; if(s) s.click(); setTimeout(function(){ var q = document.querySelector('.ux-subnav [data-target="tabPaid"]'); if(q) q.click(); }, 80); }
  });
  /* 月のカレンダーを左右にスワイプして、前の月・次の月 */
  var sx = null, sy0 = 0;
  view.addEventListener('touchstart', function(e){ if(sheet || mode !== 'm' || !e.target.closest || !e.target.closest('#fcGrid')){ sx = null; return; } sx = e.touches[0].clientX; sy0 = e.touches[0].clientY; }, {passive:true});
  view.addEventListener('touchend', function(e){ if(sx === null) return; var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy0; sx = null; if(Math.abs(dx) > 55 && Math.abs(dy) < 45){ var d = pd(ym + '-01'); d.setMonth(d.getMonth() + (dx < 0 ? 1 : -1)); ym = ymd(d).slice(0, 7); render(); } }, {passive:true});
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

  function newSheet(){ var pp = st.set.par[0], w0 = (only && only !== 'hk') ? only : (pp ? pp.id : 'fam'), k0 = who(w0).k; sheet = {kind:'ev', isNew:true, e:{id:uid(), d:sel, who:w0, cat:(k0 === 'par' || k0 === 'kid' || k0 === 'help') ? 'other' : 'event'}}; render(); view.scrollTop = 0; setTimeout(function(){ var x = document.getElementById('fcT'); if(x) x.focus(); }, 50); }
  var back = false; /* スケジュールの画面から予定を入れた・変えたときは、終わったらスケジュールに戻る */
  function open(){ back = false; sheet = null; tab = 'cal'; sel = today(); ym = sel.slice(0, 7); render(); view.hidden = false; view.scrollTop = 0; document.documentElement.style.overflow = 'hidden'; }
  function close(){ sheet = null; back = false; view.hidden = true; document.documentElement.style.overflow = ''; home(); if(window.HKrenderCal) try{ HKrenderCal(); }catch(e){} }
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
  /* スケジュールのタブにあった「家族カレンダーを開く」の枠は出さない(家族の予定は、スケジュールのカレンダーに直接出す) */
  function schedCard(){ var c = document.getElementById('fcSched'); if(c) c.remove(); }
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
