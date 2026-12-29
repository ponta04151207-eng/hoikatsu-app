/* 見やすい版: 二次募集ガイド(有料。無料は一部だけ見られる)
   一次選考で内定しなかった人向けに、二次の日程・空きのある園・出し直す書類をまとめて見せる。
   日程と書類は、区の公表資料に書かれていることだけを使う(下の SRC に出典と確認日)。
   二次の入園可能数を区が公表したら、window.SHISUU_VAC2 に data/vacancy-*.js と同じ形で入れる。
   (形: {short, label, checkedOn, source:{name,url}, rows:[[地域, 園名, [0〜5歳の入園可能数]], ...]})
   入っていないあいだは、一次の入園可能数(window.SHISUU_VAC)を参考として出す。 */
(function(){
  'use strict';
  if(!window.HK || !HK.facMap) return;
  var esc = HK.esc;
  var SRC = [
    ['世田谷区「令和9年4月入園について」(最終更新 2026年11月20日)', 'https://www.city.setagaya.lg.jp/01044/1561.html'],
    ['世田谷区「令和9年(2027年)4月入園を申し込まれる方へ」(2026年9月)', 'https://www.city.setagaya.lg.jp/documents/1561/r0904gatunyuuenannai.pdf']
  ];
  var CHECKED = '2026年12月28日';
  var VAC2_DATE = '2027-01-20'; /* 区の案内: 二次の入園可能数は1月20日に更新予定 */
  var STEPS = [
    {d:'2027-01-18', t:'一次選考の結果が発送される(予定)', n:'結果についての問い合わせは、1月20日から受け付けています。'},
    {d:'2027-01-20', t:'二次の入園可能数が、区のページで更新される(予定)', n:'どの園に、何人ぶんの空きがあるかがわかります。'},
    {d:'2027-01-27', t:'二次の締切(郵送・電子申請)', n:'郵送は消印有効です。', dl:1},
    {d:'2027-02-01', t:'二次の締切(窓口に持っていく場合)', n:'厳守です。', dl:1},
    {d:'2027-02-18', t:'二次選考の結果の問い合わせ開始', n:'二次選考は2月下旬に行われます。内定した人にだけ、保育園などから電話で連絡があります。'},
    {d:'2027-03-31', lb:'3月末', t:'内定したら、3月末までに園で面接・健康診断', n:'日にちは園から連絡があります。受けないと、内定が取り消されます。'}
  ];
  var DOCS = [
    {id:'wish', q:'希望する園を足したい・順番を変えたい', a:'「申込内容変更・取下届」を出します。'},
    {id:'work', q:'仕事や家庭の状況が変わった', a:'就労証明書など、変わったことがわかる書類と、「申込内容変更・取下届」を出します。'},
    {id:'staff', q:'保育士などとして働いていて、点数の加算の対象になる', a:'「保育士等優先入所に係る指数加算に関する申出書」を、二次の締切までに出します(区の書類の名前のままです)。'},
    {id:'baby', q:'2月24日までに生まれる予定の子を申し込みたい', a:'二次選考では、仮の申込みができます。生まれてから14日以内に「出生後届出書」を出します。生まれるのが遅れると、内定が取り消されることがあります。'},
    {id:'none', q:'何も変わらない', a:'出すものはありません。一次で内定しなかった人は、全員が自動で二次選考の対象になります。'}
  ];
  var K = 'hoikatsu-simple-niji-v1', SC_KEY = 'hoikatsu-improved-score-v1';
  function g(k, d){ try{ var s = localStorage.getItem(k); return s === null ? d : JSON.parse(s); }catch(e){ return d; } }
  function p(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
  var st = g(K, {}) || {}; if(!st.chk) st.chk = {};
  function pd(s){ var a = s.split('-'); return new Date(+a[0], +a[1] - 1, +a[2]); }
  function left(s){ var t = new Date(); t = new Date(t.getFullYear(), t.getMonth(), t.getDate()); return Math.round((pd(s) - t) / 864e5); }
  function md(s){ var d = pd(s); return (d.getMonth() + 1) + '月' + d.getDate() + '日(' + '日月火水木金土'.charAt(d.getDay()) + ')'; }
  function prem(){ return window.HK_PREMIUM !== false; }
  var CR = '<span aria-hidden="true">👑</span>';

  var css = document.createElement('style');
  css.textContent = ''
    + '#njView{position:fixed;inset:0;z-index:9000;background:var(--bg,#eef7fb);overflow-y:auto;-webkit-overflow-scrolling:touch}'
    + '#njView[hidden]{display:none}'
    + '.nj-top{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:8px;padding:10px 12px;background:var(--surface,#fff);border-bottom:1px solid var(--line,#d6e6ee)}'
    + '.nj-top button{min-height:40px;padding:6px 12px;border-radius:12px;font-weight:700}'
    + '.nj-top b{font-size:16px}'
    + '.nj-in{max-width:640px;margin:0 auto;padding:12px 12px 40px}'
    + '.nj-card{background:var(--surface,#fff);border:1px solid var(--line,#d6e6ee);border-radius:16px;padding:14px;margin:0 0 12px;box-shadow:var(--shadow,none)}'
    + '.nj-card h3{margin:0 0 8px;font-size:16.5px;line-height:1.45;color:var(--fg,#1f3340)}'
    + '.nj-hero{background:linear-gradient(135deg,#fff4d9,#ffe6e1);border:1.5px solid #f0d9ae;color:#3b2a00}'
    + '.nj-hero b{display:block;font-size:18px;line-height:1.45}.nj-hero small{display:block;margin-top:4px;font-size:13px;color:#5c4400}'
    + '.nj-key{margin:10px 0 0;padding:10px 12px;border-radius:12px;background:#fff;font-size:14px;line-height:1.65;color:#1f3340}'
    + '.nj-tl{list-style:none;margin:0;padding:0}'
    + '.nj-tl li{display:grid;grid-template-columns:88px 1fr;gap:2px 10px;padding:9px 0;border-top:1px dashed var(--line,#d6e6ee)}'
    + '.nj-tl li:first-child{border-top:0}'
    + '.nj-tl .d{font-weight:800;font-size:13.5px;line-height:1.4}.nj-tl .k{display:block;font-size:12px;font-weight:700;color:var(--muted,#5a7080)}'
    + '.nj-tl .t{font-weight:700;font-size:14.5px;line-height:1.5}.nj-tl .n{grid-column:2;font-size:13px;color:var(--muted,#5a7080);line-height:1.55}'
    + '.nj-tl li.dl .d,.nj-tl li.dl .t{color:#c0392b}.nj-tl li.past{opacity:.55}'
    + '.nj-src{font-size:12px;color:var(--muted,#5a7080);line-height:1.6;margin:10px 0 0}.nj-src a{color:inherit}'
    + '.nj-note{font-size:13px;line-height:1.6;padding:9px 11px;border-radius:10px;background:var(--note,#fff1c9);color:var(--note-fg,#6a4a00);margin:0 0 10px}'
    + '.nj-sel{display:flex;gap:8px;align-items:center;margin:0 0 10px;font-size:14px}.nj-sel select{flex:1;min-height:42px}'
    + '.nj-g{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--line,#d6e6ee)}'
    + '.nj-g:first-of-type{border-top:0}'
    + '.nj-g .nm{font-weight:800;font-size:15px;line-height:1.4}.nj-g .sub{display:block;font-size:12.5px;color:var(--muted,#5a7080);font-weight:500}'
    + '.nj-g .num{flex:none;text-align:right;font-size:12px;color:var(--muted,#5a7080)}.nj-g .num b{display:block;font-size:20px;color:var(--accent,#0f8a7a)}'
    + '.nj-tag{display:inline-block;margin:3px 4px 0 0;padding:1px 8px;border-radius:99px;font-size:11.5px;font-weight:800;background:var(--accent-soft,#dff4ee);color:var(--accent,#0f8a7a)}'
    + '.nj-tag.easy{background:#e2f4e6;color:#1d7a3a}.nj-tag.mid{background:#fff3d6;color:#8a5a00}.nj-tag.hard{background:#fde3df;color:#b23a2a}'
    + '.nj-lock{position:relative;margin-top:4px}.nj-blur{filter:blur(4px);user-select:none;-webkit-user-select:none;pointer-events:none}'
    + '.nj-pin{position:absolute;z-index:1;left:50%;top:38%;transform:translate(-50%,-50%);padding:6px 14px;border-radius:999px;background:rgba(255,255,255,.94);border:1.5px solid #f0d9ae;font-size:13.5px;font-weight:800;color:#6b4a00;white-space:nowrap}'
    + '.nj-lk{text-align:center;margin-top:8px}.nj-lk b{display:block;font-size:14.5px;color:#6b4a00;line-height:1.5}.nj-lk small{display:block;font-size:12.5px;color:var(--muted,#5a7080)}.nj-lk button{width:100%;margin-top:8px}'
    + '.nj-more{width:100%;margin-top:8px}'
    + '.nj-doc{display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-top:1px solid var(--line,#d6e6ee)}.nj-doc:first-of-type{border-top:0}'
    + '.nj-doc input{flex:none;width:22px;height:22px;margin-top:2px}.nj-doc b{display:block;font-size:14.5px;line-height:1.5}.nj-doc span{display:block;font-size:13.5px;line-height:1.6;color:var(--muted,#5a7080)}'
    + '.nj-doc.on span{color:var(--fg,#1f3340)}'
    + '.nj-how{margin:10px 0 0;padding:10px 12px;border-radius:12px;background:var(--field,#f5fafc);font-size:13.5px;line-height:1.7}'
    + '.nj-open{width:100%;margin-top:10px}'
    + '.nj-home{display:block;width:100%;text-align:left;margin:10px 0 0;padding:12px 14px;border-radius:16px;border:1.5px solid #f0d9ae;background:linear-gradient(135deg,#fff8ea,#ffeee9);color:#3b2a00;cursor:pointer}'
    + '.nj-home b{display:block;font-size:15.5px;line-height:1.45}.nj-home small{display:block;font-size:12.5px;line-height:1.5;color:#5c4400;margin-top:2px}.nj-home em{font-style:normal;font-size:11px;font-weight:800;color:#9a6418}';
  document.head.appendChild(css);

  /* 空きのデータ: 二次の数があればそれ、なければ一次の数を参考に */
  function vacSrc(){
    var v2 = window.SHISUU_VAC2;
    if(v2 && v2.rows && v2.rows.length) return {two:true, set:v2};
    var V = window.SHISUU_VAC || {}, ks = Object.keys(V).sort(function(a, b){ return V[b].order - V[a].order; });
    return {two:false, set: ks.length ? V[ks[0]] : null};
  }
  /* 地域を選んでいないときは、候補の園がいちばん多い地域にする */
  function homeReg(){ var c = {}, best = '', n = 0; HK.getVisits().forEach(function(v){ if(!v.ex && v.area){ c[v.area] = (c[v.area] || 0) + 1; if(c[v.area] > n){ n = c[v.area]; best = v.area; } } }); return best; }
  function gardens(cls, reg){
    var vs = vacSrc(), out = [];
    if(!vs.set) return {vs:vs, list:out};
    var mine = {}; HK.getVisits().forEach(function(v){ if(!v.ex) mine[v.area + '|' + v.name] = 1; });
    var hasScore = !!g(SC_KEY, null);
    vs.set.rows.forEach(function(r){
      if(reg && r[0] !== reg) return;
      var n = r[2] && r[2][cls];
      if(!(n > 0)) return;
      var f = HK.facMap[r[0] + '|' + r[1]], s = f ? HK.stat(f, cls) : null, e = (hasScore && f && HK.ease) ? HK.ease(f) : null;
      out.push({reg:r[0], name:r[1], n:n, r2:s ? s.r2 : null, ez:e, mine:!!mine[r[0] + '|' + r[1]]});
    });
    var ek = {easy:0, mid:1, hard:2};
    out.sort(function(a, b){
      if(a.mine !== b.mine) return a.mine ? -1 : 1;
      var ea = a.ez ? ek[a.ez.k] : 3, eb = b.ez ? ek[b.ez.k] : 3; if(ea !== eb) return ea - eb;
      var ra = a.r2 === null ? 1e9 : a.r2, rb = b.r2 === null ? 1e9 : b.r2; if(ra !== rb) return ra - rb;
      return b.n - a.n;
    });
    return {vs:vs, list:out};
  }
  function gRow(x, two){
    var tags = (x.mine ? '<span class="nj-tag">候補の園</span>' : '') + (x.ez ? '<span class="nj-tag ' + x.ez.k + '">あなたの点数だと ' + esc(x.ez.l) + '(目安)</span>' : '');
    return '<div class="nj-g"><div><span class="nm">' + esc(x.name) + '</span><span class="sub">' + esc(x.reg) + '地域' + (x.r2 !== null ? ' ・ 昨年の全希望 ' + HK.times(x.r2) : '') + '</span>' + tags + '</div>'
      + '<div class="num">' + (two ? '二次の' : '一次の') + '入園可能<b>' + x.n + '人</b></div></div>';
  }
  /* ぼかしの下は、いつも同じ見本(本当の園名や数は画面に入れない) */
  var DUMMY = [['ひまわり保育園(見本)', '世田谷', 3], ['さくら保育園(見本)', '玉川', 2], ['すみれ保育園(見本)', '砧', 1]];
  function lockBox(what, rest){
    return '<div class="nj-lock"><span class="nj-pin">🔒 有料プラン</span><div class="nj-blur" aria-hidden="true">' + rest + '</div></div>'
      + '<div class="nj-lk"><b>' + CR + ' ' + what + '</b><small>無料では、最初の1件だけ見られます</small><button type="button" class="primary" data-nj="paid">有料プランを見る</button></div>';
  }

  var view = document.createElement('div'); view.id = 'njView'; view.hidden = true; view.setAttribute('role', 'dialog'); view.setAttribute('aria-label', '二次募集ガイド');
  document.body.appendChild(view);
  var shown = 10;

  function render(){
    var P = prem(), cls = HK.cls(), reg = (st.reg === undefined) ? homeReg() : st.reg;
    var h = '<div class="nj-top"><button type="button" data-nj="close">‹ もどる</button><b>' + CR + ' 二次募集ガイド</b></div><div class="nj-in">';
    h += '<section class="nj-card nj-hero"><b>一次で内定しなかったときの、次の一手</b><small>令和9年4月入園・世田谷区の認可保育園</small>'
      + '<p class="nj-key">一次で内定しなかった人は、<b style="display:inline;font-size:inherit">全員が自動で二次選考の対象</b>になります。改めて申し込む必要はありません。希望園を足す・順番を変えるなど、変えたいことがある人だけ、締切までに書類を出します。</p></section>';

    /* 日程(区の公表どおり) */
    h += '<section class="nj-card"><h3>📅 二次選考の日程</h3><ol class="nj-tl">' + STEPS.map(function(s){
      var k = left(s.d), kk = k < 0 ? '済み' : k === 0 ? '今日' : 'あと' + k + '日';
      return '<li class="' + (s.dl ? 'dl' : '') + (k < 0 ? ' past' : '') + '"><span class="d">' + (s.lb || md(s.d)) + '<span class="k">' + kk + '</span></span><span class="t">' + esc(s.t) + '</span><span class="n">' + esc(s.n) + '</span></li>';
    }).join('') + '</ol></section>';

    /* 空きのある園 */
    var G = gardens(cls, reg), vs = G.vs, list = G.list;
    h += '<section class="nj-card"><h3>🏫 空きのある園(' + cls + '歳児クラス)</h3>';
    if(!vs.set){ h += '<p class="nj-note">空きのデータを読み込めませんでした。</p>'; }
    else {
      h += vs.two
        ? '<p class="nj-note">区が公表した二次の入園可能数です(' + esc(vs.set.checkedOn || '') + '確認)。</p>'
        : '<p class="nj-note">二次の入園可能数は、区が' + (left(VAC2_DATE) >= 0 ? '1月20日に更新する予定です' : '更新しているはずです。区のページで確認してください') + '。それまでは、一次の入園可能数(区の資料・' + esc(vs.set.checkedOn || '') + '確認)を参考に出しています。一次で内定が出ると、二次では減ったり0人になったりします。</p>';
      h += '<div class="nj-sel"><label for="njReg">地域</label><select id="njReg"><option value="">すべての地域</option>'
        + ['世田谷', '北沢', '玉川', '砧', '烏山'].map(function(a){ return '<option value="' + a + '"' + (a === reg ? ' selected' : '') + '>' + a + '</option>'; }).join('') + '</select></div>';
      h += '<p class="nj-src" style="margin:0 0 6px">クラスは「園を探す」で選んだものと同じです。候補に入れた園を先に、' + (g(SC_KEY, null) ? 'あなたの点数で入りやすい順に' : '昨年の倍率が低い順に') + '並べています。</p>';
      if(!list.length) h += '<p>この条件で空きのある園は、ありませんでした。</p>';
      else if(P){
        h += '<p style="margin:0 0 4px;font-size:13.5px"><b>' + list.length + '園</b>あります</p>' + list.slice(0, shown).map(function(x){ return gRow(x, vs.two); }).join('');
        if(list.length > shown) h += '<button type="button" class="nj-more" data-nj="more">もっと見る(のこり' + (list.length - shown) + '園)</button>';
      } else {
        h += '<p style="margin:0 0 4px;font-size:13.5px"><b>' + list.length + '園</b>あります</p>' + gRow(list[0], vs.two)
          + (list.length > 1 ? lockBox('のこり' + (list.length - 1) + '園は、有料プランで見られます', DUMMY.map(function(d){ return gRow({name:d[0], reg:d[1], n:d[2], r2:2.1, ez:null, mine:false}, vs.two); }).join('')) : '');
      }
      h += '<button type="button" class="nj-open" data-nj="find">園を探す・候補に入れる</button>';
    }
    h += '</section>';

    /* 認可以外の預け先(認証保育所)へ */
    if(window.HKNINSHO) h += '<section class="nj-card"><h3>🏠 認可と並行して、認証保育所も</h3><p class="nj-src" style="margin:0 0 4px">園と直接契約する、東京都の認証保育所です。区の補助で、保育料の多くが戻ります。家から近い順に見られます。</p><button type="button" class="nj-open" data-nj="ninsho">認証保育所を探す</button></section>';

    /* 出し直す・追加する書類 */
    var rows = DOCS.map(function(d){ var on = !!st.chk[d.id]; return '<label class="nj-doc' + (on ? ' on' : '') + '"><input type="checkbox" data-njc="' + d.id + '"' + (on ? ' checked' : '') + '><div><b>' + esc(d.q) + '</b><span>' + esc(d.a) + '</span></div></label>'; });
    h += '<section class="nj-card"><h3>📄 出し直す・追加する書類</h3><p class="nj-src" style="margin:0 0 6px">当てはまるものにチェックを入れると、このスマホに残ります。</p>';
    if(P){
      h += rows.join('') + '<div class="nj-how"><b>出し方</b><br>電子申請・郵送は<b>1月27日(水)</b>まで(郵送は消印有効)。窓口は<b>2月1日(月)</b>まで。窓口と郵送は、お住まいの地域の総合支所 子ども家庭支援課に出します。</div>';
    } else {
      h += rows[0] + lockBox('ほかの場合と出し方は、有料プランで見られます', ['見本の場合その1', '見本の場合その2', '見本の場合その3'].map(function(q){ return '<div class="nj-doc"><input type="checkbox" disabled><div><b>' + q + '</b><span>ここに、出す書類の名前と出し方が出ます。</span></div></div>'; }).join(''));
    }
    h += '</section>';

    h += '<p class="nj-src">出典: ' + SRC.map(function(s){ return '<a href="' + s[1] + '" target="_blank" rel="noopener">' + esc(s[0]) + '</a>'; }).join(' / ') + '。確認日 ' + CHECKED + '。区の案内が変わることがあります。出す前に、区のページで確かめてください。</p>';
    h += '</div>';
    view.innerHTML = h;
  }

  function open(){ shown = 10; render(); view.hidden = false; view.scrollTop = 0; document.documentElement.style.overflow = 'hidden'; }
  function close(){ view.hidden = true; document.documentElement.style.overflow = ''; }
  window.HKNIJI = {open: open, close: close};
  window.addEventListener('popstate', function(){ if(!view.hidden) close(); });
  view.addEventListener('change', function(e){
    var t = e.target;
    if(t.id === 'njReg'){ st.reg = t.value; p(K, st); shown = 10; render(); return; }
    var c = t.getAttribute && t.getAttribute('data-njc'); if(c){ st.chk[c] = t.checked; p(K, st); var l = t.closest('.nj-doc'); if(l) l.classList.toggle('on', t.checked); }
  });
  view.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-nj]'); if(!b) return;
    var a = b.getAttribute('data-nj');
    if(a === 'close'){ close(); return; }
    if(a === 'more'){ shown += 20; render(); return; }
    if(a === 'ninsho'){ close(); if(window.HKNINSHO) HKNINSHO.open(); return; }
    if(a === 'find'){ close(); var f = document.querySelector('.ux-nav [data-go="find"]') || document.querySelector('[data-go="find"]'); if(f) f.click(); return; }
    if(a === 'paid'){ close(); var s = [].slice.call(document.querySelectorAll('nav button,nav a')).filter(function(x){ return /設定/.test(x.textContent); })[0]; if(s) s.click(); setTimeout(function(){ var q = document.querySelector('.ux-subnav [data-target="tabPaid"]'); if(q) q.click(); }, 80); }
  });

  /* 入口: トップの「そのほか」と、二次の窓口締切(2月1日)までのお知らせ */
  function entry(){
    var r = document.querySelector('#uxHome .ux-roadmap');
    if(r && !document.getElementById('njRm')){
      var b = document.createElement('button'); b.type = 'button'; b.id = 'njRm'; b.className = 'rm-azuke rm-niji';
      b.innerHTML = '<b aria-hidden="true">＋</b><em class="rm-ill" aria-hidden="true" style="font-style:normal;font-size:26px;display:grid;place-items:center">🔁</em><span><strong>二次募集ガイド</strong><small>一次で入れなかったときの次の一手</small></span><span class="sp-pill">👑 有料</span><i aria-hidden="true">›</i>';
      b.addEventListener('click', function(e){ e.preventDefault(); e.stopPropagation(); open(); });
      var sc = r.querySelector('.rm-sched'); if(sc) sc.after(b); else r.appendChild(b);
    }
    var bn = document.getElementById('hkBanner');
    if(bn && left('2027-02-01') >= 0 && !document.getElementById('njHome')){
      var c = document.createElement('button'); c.type = 'button'; c.id = 'njHome'; c.className = 'nj-home';
      c.innerHTML = '<em>👑 有料プラン</em><b>🔁 一次の結果が届いたら: 二次募集ガイド</b><small>空きのある園・二次の締切・出し直す書類を、ひとつにまとめました</small>';
      c.addEventListener('click', function(e){ e.stopPropagation(); open(); });
      bn.after(c);
    }
  }
  var tm; new MutationObserver(function(){ clearTimeout(tm); tm = setTimeout(entry, 150); }).observe(document.body, {childList:true, subtree:true});
  entry(); setTimeout(entry, 700);
  try{ if(/[?&]niji=1/.test(location.search)) setTimeout(open, 900); }catch(e){}
})();
