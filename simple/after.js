/* 見やすい版: 入園が決まったら(次の申込み時期のお知らせ)
   入園が決まった人が、下の子の入園・転園・学童(新BOP学童クラブ)の「いつ申し込むか」を登録しておくと、
   - 時期が近づいたら、トップに「そろそろ○○の時期です」を出す(無料)
   - カレンダーに入れる(.icsファイル、無料)
   - 有料でメール通知を登録している人には、毎日お昼のメールにも入る(simple.js の sendItems が HKAFTER.items() を足す)
   日付は、区が公表したものだけ「区の公表」、それ以外は「目安」と書く。来年度以降の日程は、区の公表前なので決めつけない。
   出典と確認日は SRC / CHECKED。毎年9〜10月に区の新しい日程が出たら、KNOWN に足す。 */
(function(){
  'use strict';
  var SRC = [
    ['世田谷区「入園(転園)の申込み」(最終更新 2026年9月1日)', 'https://www.city.setagaya.lg.jp/01044/1552.html'],
    ['世田谷区「令和9年(2027年)4月入園を申し込まれる方へ」(2026年9月)', 'https://www.city.setagaya.lg.jp/documents/1561/r0904gatunyuuenannai.pdf'],
    ['世田谷区「令和9年度 新BOP学童クラブ児童募集案内」(最終更新 2026年10月28日)', 'https://www.city.setagaya.lg.jp/02247/15588.html']
  ];
  var CHECKED = '2026年12月31日';
  /* 区が公表した日程(わかっているものだけ) */
  var KNOWN = {
    hoiku4: {2027: {close:'2026-11-05', closeW:'2026-11-10', close2:'2027-01-27', close2W:'2027-02-01'}},
    gaku4: {2027: {open:'2026-11-02', close:'2026-12-15', open2:'2027-01-15', close2:'2027-02-10'}}
  };
  var K = 'hoikatsu-simple-after-v1';
  function g(k, d){ try{ var s = localStorage.getItem(k); return s === null ? d : JSON.parse(s); }catch(e){ return d; } }
  function p(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  var st = g(K, {}) || {};
  function z(n){ return ('0' + n).slice(-2); }
  function ymd(y, m, d){ var t = new Date(y, m - 1, d); return t.getFullYear() + '-' + z(t.getMonth() + 1) + '-' + z(t.getDate()); }
  function pd(s){ var a = s.split('-'); return new Date(+a[0], +a[1] - 1, +a[2]); }
  var DAY = ''; try{ var mm = /[?&]afday=(\d{4}-\d{2}-\d{2})/.exec(location.search); if(mm) DAY = mm[1]; }catch(e){} /* テスト用: ?afday=2027-01-10 でその日として表示 */
  function today(){ if(DAY) return DAY; var t = new Date(); return ymd(t.getFullYear(), t.getMonth() + 1, t.getDate()); }
  function left(s){ return Math.round((pd(s) - pd(today())) / 864e5); }
  function md(s){ var d = pd(s); return (d.getMonth() + 1) + '月' + d.getDate() + '日(' + '日月火水木金土'.charAt(d.getDay()) + ')'; }
  function ymj(s){ var d = pd(s); return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日'; }
  function rw(y){ return '令和' + (y - 2018) + '年'; }
  function prem(){ return window.HK_PREMIUM !== false; }
  var CR = '<span aria-hidden="true">👑</span>';

  /* 登録から、お知らせの一覧を作る。 o:区の公表(official) か 目安 */
  function hoikuPlan(kind, y, m, out){
    var tag = kind === 'tenen' ? '転園' : '下の子';
    var nm = y + '年' + m + '月' + (kind === 'tenen' ? '転園' : '入園');
    if(m === 4){
      var k = KNOWN.hoiku4[y];
      if(k){
        out.push({d:ymd(+k.close.slice(0, 4), +k.close.slice(5, 7), +k.close.slice(8) - 14), t:tag + ': ' + nm + 'の一次の締切は ' + md(k.close) + '(郵送・電子)です', k:'season', o:1, n:'窓口に持っていく場合は ' + md(k.closeW) + 'まで。'});
        out.push({d:k.close, t:tag + ': ' + nm + 'の一次の締切(郵送・電子)', k:'deadline', o:1, n:'郵送は消印有効。'});
        if(k.close2){
          out.push({d:ymd(+k.close2.slice(0, 4), +k.close2.slice(5, 7), +k.close2.slice(8) - 10), t:tag + ': ' + nm + 'の二次の締切は ' + md(k.close2) + '(郵送・電子)です', k:'season', o:1, n:'一次の締切に間に合わなかったときも、二次の締切までに申し込めます。窓口は ' + md(k.close2W) + 'まで。'});
          out.push({d:k.close2, t:tag + ': ' + nm + 'の二次の締切(郵送・電子)', k:'deadline', o:1, n:'郵送は消印有効。'});
        }
      } else {
        out.push({d:ymd(y - 1, 9, 1), t:tag + ': ' + nm + '(' + rw(y) + '4月)の案内が出るころです', k:'season', n:'例年、9月ごろに区が「保育のごあんない」と申込書を出します。区のページで、今年の日程を確かめましょう。個別相談の予約も、9月ごろから始まります。'});
        out.push({d:ymd(y - 1, 10, 15), t:tag + ': ' + nm + 'の一次の締切が近づくころです', k:'season', n:'締切は例年11月上旬です(令和9年4月入園は、郵送・電子が11月5日、窓口が11月10日でした)。今年の日程は区のページで確かめてください。書類は締切までにそろわないと、選考の対象になりません。'});
      }
    } else if(m >= 5 && m <= 11){
      /* 原則: 入園したい月の前月10日が締切(郵送・電子申請・土日祝は日付が違う) */
      out.push({d:ymd(y, m - 2, 10), t:tag + ': ' + nm + 'の申込み締切まで、およそ1か月です', k:'season', n:'締切は原則、前月(' + (m - 1) + '月)の10日です。郵送・電子申請や、10日が土日祝のときは日付が違います。区の「入園申込締切日」の表で確かめてください。'});
      out.push({d:ymd(y, m - 1, 1), t:tag + ': ' + nm + 'の締切は原則' + (m - 1) + '月10日です', k:'season', n:'郵送・電子申請や土日祝で日付が変わります。必ず区の日程の表で確かめてください。'});
    } else {
      /* 12月〜3月入園は別の日程(区の案内)。日付を決めつけない */
      var cy = m === 12 ? y : y - 1;
      out.push({d:ymd(cy, 10, 1), t:tag + ': ' + nm + 'の締切を、区のページで確かめる時期です', k:'season', n:'12月〜3月の入園は、いつもの「前月10日締切」と違う日程です。区の「入園申込締切日」の表で確かめてください。'});
    }
  }
  function gakuPlan(y, out){
    var k = KNOWN.gaku4[y], nm = '学童: ' + rw(y) + '度 新BOP学童クラブ(' + y + '年4月から)';
    if(k){
      out.push({d:ymd(+k.open.slice(0, 4), +k.open.slice(5, 7), +k.open.slice(8)), t:nm + 'の一次受付が始まります(' + md(k.close) + 'まで)', k:'season', o:1, n:'申込みは原則、電子申請です。窓口では受け付けていません。'});
      out.push({d:k.close, t:nm + 'の一次受付の締切', k:'deadline', o:1, n:'電子申請が原則です。'});
      out.push({d:k.open2, t:nm + 'の二次受付が始まります(' + md(k.close2) + 'まで)', k:'season', o:1, n:'結果は3月上旬以降に、順に発送される予定です。'});
      out.push({d:k.close2, t:nm + 'の二次受付の締切', k:'deadline', o:1, n:'このあとは、急な転居や転職などの人だけの期間外受付(3月)です。'});
    } else {
      out.push({d:ymd(y - 1, 10, 25), t:nm + 'の一次受付が始まるころです', k:'season', n:'例年、11月はじめから12月中旬が一次受付です(令和9年度は11月2日〜12月15日でした)。今年の日程は区のページで確かめてください。'});
      out.push({d:ymd(y - 1, 12, 1), t:nm + 'の一次受付の締切が近づくころです', k:'season', n:'令和9年度は12月15日が締切でした。今年の日程は区のページで確かめてください。'});
    }
  }
  function plan(){
    var out = [];
    if(st.baby && st.baby.y) hoikuPlan('baby', +st.baby.y, +st.baby.m || 4, out);
    if(st.tenen && st.tenen.y) hoikuPlan('tenen', +st.tenen.y, +st.tenen.m || 4, out);
    if(st.gaku && st.gaku.y) gakuPlan(+st.gaku.y, out);
    out.sort(function(a, b){ return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
    return out;
  }
  /* メール通知に足す分(simple.js の sendItems から呼ぶ)。今日より先のものだけ */
  function items(){
    return plan().filter(function(x){ return left(x.d) >= 0; }).map(function(x){ return {d:x.d, t:x.t.slice(0, 60), k:x.k}; });
  }
  function any(){ return !!((st.baby && st.baby.y) || (st.tenen && st.tenen.y) || (st.gaku && st.gaku.y)); }

  var css = document.createElement('style');
  css.textContent = ''
    + '#afView{position:fixed;inset:0;z-index:9000;background:var(--bg,#eef7fb);overflow-y:auto;-webkit-overflow-scrolling:touch}'
    + '#afView[hidden]{display:none}'
    + '.af-top{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:8px;padding:10px 12px;background:var(--surface,#fff);border-bottom:1px solid var(--line,#d6e6ee)}'
    + '.af-top button{min-height:40px;padding:6px 12px;border-radius:12px;font-weight:700}.af-top b{font-size:16px}'
    + '.af-in{max-width:640px;margin:0 auto;padding:12px 12px 40px}'
    + '.af-card{background:var(--surface,#fff);border:1px solid var(--line,#d6e6ee);border-radius:16px;padding:14px;margin:0 0 12px;box-shadow:var(--shadow,none)}'
    + '.af-card h3{margin:0 0 8px;font-size:16.5px;line-height:1.45;color:var(--fg,#1f3340)}'
    + '.af-hero{background:linear-gradient(135deg,#e6f7ec,#fff4d9);border:1.5px solid #cfe9d4;color:#1d3b26}'
    + '.af-hero b{display:block;font-size:18px;line-height:1.45}.af-hero small{display:block;margin-top:4px;font-size:13.5px;line-height:1.6;color:#2f5a3a}'
    + '.af-q{padding:12px 0;border-top:1px solid var(--line,#d6e6ee)}.af-q:first-of-type{border-top:0;padding-top:2px}'
    + '.af-q label.hd{display:flex;gap:10px;align-items:flex-start;font-weight:800;font-size:15px;line-height:1.5}'
    + '.af-q label.hd input{flex:none;width:22px;height:22px;margin-top:2px}.af-q label.hd small{display:block;font-weight:500;font-size:13px;color:var(--muted,#5a7080)}'
    + '.af-sel{display:flex;gap:8px;margin:8px 0 0 32px}.af-sel select{flex:1;min-height:42px;font-size:15px}'
    + '.af-q .af-ex{margin:6px 0 0 32px;font-size:12.5px;line-height:1.6;color:var(--muted,#5a7080)}'
    + '.af-tl{list-style:none;margin:0;padding:0}'
    + '.af-tl li{display:grid;grid-template-columns:96px 1fr;gap:2px 10px;padding:10px 0;border-top:1px dashed var(--line,#d6e6ee)}.af-tl li:first-child{border-top:0}'
    + '.af-tl .d{font-weight:800;font-size:13.5px;line-height:1.4}.af-tl .k{display:block;font-size:12px;font-weight:700;color:var(--muted,#5a7080)}'
    + '.af-tl .t{font-weight:700;font-size:14.5px;line-height:1.5}.af-tl .n{grid-column:2;font-size:13px;color:var(--muted,#5a7080);line-height:1.6}'
    + '.af-tl li.dl .t{color:#c0392b}.af-tl li.past{opacity:.5}'
    + '.af-tag{display:inline-block;margin-left:6px;padding:0 7px;border-radius:99px;font-size:11px;font-weight:800;vertical-align:1px}'
    + '.af-tag.o{background:#e2f4e6;color:#1d7a3a}.af-tag.e{background:#fff3d6;color:#8a5a00}'
    + '.af-how{display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-top:1px solid var(--line,#d6e6ee)}.af-how:first-of-type{border-top:0}'
    + '.af-how i{font-style:normal;font-size:22px;line-height:1}.af-how b{display:block;font-size:14.5px;line-height:1.5}.af-how span{display:block;font-size:13px;line-height:1.6;color:var(--muted,#5a7080)}'
    + '.af-pill{display:inline-block;margin-left:4px;padding:0 8px;border-radius:99px;background:#fff3d6;color:#8a5a00;font-size:11.5px;font-weight:800;vertical-align:1px}'
    + '.af-how button{margin-top:6px}.af-ok{color:#1d7a3a;font-weight:800}'
    + '.af-note{font-size:13px;line-height:1.6;padding:9px 11px;border-radius:10px;background:var(--note,#fff1c9);color:var(--note-fg,#6a4a00);margin:0 0 10px}'
    + '.af-src{font-size:12px;color:var(--muted,#5a7080);line-height:1.6;margin:10px 0 0}.af-src a{color:inherit}'
    + '.af-home{display:block;width:100%;text-align:left;margin:10px 0 0;padding:12px 14px;border-radius:16px;border:1.5px solid #cfe9d4;background:linear-gradient(135deg,#eefaf1,#fff8ea);color:#1d3b26;cursor:pointer}'
    + '.af-home b{display:block;font-size:15.5px;line-height:1.45}.af-home small{display:block;font-size:12.5px;line-height:1.55;color:#2f5a3a;margin-top:2px}.af-home em{font-style:normal;font-size:11px;font-weight:800;color:#2f7a45}';
  document.head.appendChild(css);

  var view = document.createElement('div'); view.id = 'afView'; view.hidden = true; view.setAttribute('role', 'dialog'); view.setAttribute('aria-label', '入園が決まったら');
  document.body.appendChild(view);

  function yearOpts(sel, from, n, suffix){
    var h = '<option value="">選ぶ</option>';
    for(var y = from; y < from + n; y++) h += '<option value="' + y + '"' + (String(sel) === String(y) ? ' selected' : '') + '>' + y + '年(' + rw(y) + ')' + (suffix || '') + '</option>';
    return h;
  }
  function monthOpts(sel){
    var h = ''; [4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3].forEach(function(m){ h += '<option value="' + m + '"' + (+sel === m || (!sel && m === 4) ? ' selected' : '') + '>' + m + '月' + '</option>'; });
    return h;
  }
  function mailOn(){ return !!g('hoikatsu-improved-mail-v1', null); }
  function tokOk(){ var X = window.HKX; return !!(X && X.tok && X.tok()); }

  function render(){
    var y0 = new Date().getFullYear() + (new Date().getMonth() >= 3 ? 1 : 0); /* いまから選べる、いちばん近い4月 */
    var b = st.baby || {}, t = st.tenen || {}, gk = st.gaku || {};
    var h = '<div class="af-top"><button type="button" data-af="close">‹ もどる</button><b>🌸 入園が決まったら</b></div><div class="af-in">';
    h += '<section class="af-card af-hero"><b>入園の内定、おめでとうございます</b><small>保活は、下の子の入園や転園、小学校に上がるときの学童で、また来ます。申込みの時期を登録しておくと、近づいたときにお知らせします。</small></section>';

    h += '<section class="af-card"><h3>📝 知らせてほしいこと</h3>'
      + '<div class="af-q"><label class="hd"><input type="checkbox" data-afc="baby"' + (st.baby ? ' checked' : '') + '><span>下の子の保育園の入園<small>きょうだいの入園。生まれる前の子でも登録できます</small></span></label>'
      + (b.y !== undefined ? '<div class="af-sel"><select data-afy="baby" aria-label="入園したい年">' + yearOpts(b.y, y0, 5) + '</select><select data-afm="baby" aria-label="入園したい月">' + monthOpts(b.m) + '</select></div>' : '') + '</div>'
      + '<div class="af-q"><label class="hd"><input type="checkbox" data-afc="tenen"' + (st.tenen ? ' checked' : '') + '><span>転園(いまの園から、別の園へ)<small>近くの園や、きょうだいと同じ園に移りたいとき</small></span></label>'
      + (t.y !== undefined ? '<div class="af-sel"><select data-afy="tenen" aria-label="転園したい年">' + yearOpts(t.y, y0, 5) + '</select><select data-afm="tenen" aria-label="転園したい月">' + monthOpts(t.m) + '</select></div><p class="af-ex">転園が内定すると、いまの園は退園になります。内定を辞退しても、元の園には戻れません(空きがあれば在園を続けられます)。</p>' : '') + '</div>'
      + '<div class="af-q"><label class="hd"><input type="checkbox" data-afc="gaku"' + (st.gaku ? ' checked' : '') + '><span>学童(新BOP学童クラブ)<small>上の子が小学校に入るとき。対象は1〜3年生です</small></span></label>'
      + (gk.y !== undefined ? '<div class="af-sel"><select data-afy="gaku" aria-label="小学校に入る年">' + yearOpts(gk.y, y0, 6, 'の4月に入学') + '</select></div>' : '') + '</div>'
      + '</section>';

    var A = plan(), L = A.filter(function(x){ return left(x.d) >= 0; }), past = A.length - L.length;
    h += '<section class="af-card"><h3>📅 お知らせの予定</h3>';
    if(!A.length) h += '<p class="af-src" style="margin:0">上で選ぶと、ここに「いつ、何をお知らせするか」が出ます。</p>';
    else if(!L.length) h += '<p class="af-src" style="margin:0">選んだ時期のお知らせは、もう過ぎています。別の時期を選んでください。</p>';
    else {
      if(L.some(function(x){ return !x.o; })) h += '<p class="af-note">「目安」は、まだ区が日程を出していない年のものです。例年の時期をもとにお知らせします。日付は、区のページで必ず確かめてください。</p>';
      h += '<ol class="af-tl">' + L.map(function(x){
        var k = left(x.d), kk = k < 0 ? '済み' : k === 0 ? '今日' : k <= 60 ? 'あと' + k + '日' : '';
        return '<li class="' + (x.k === 'deadline' ? 'dl' : '') + (k < 0 ? ' past' : '') + '"><span class="d">' + ymj(x.d).replace(/^(\d+)年/, '$1年<br>') + '<span class="k">' + kk + '</span></span><span class="t">' + esc(x.t) + '<span class="af-tag ' + (x.o ? 'o' : 'e') + '">' + (x.o ? '区の公表' : '目安') + '</span></span><span class="n">' + esc(x.n || '') + '</span></li>';
      }).join('') + '</ol>' + (past ? '<p class="af-src">過ぎた' + past + '件は、出していません。</p>' : '');
    }
    h += '</section>';

    h += '<section class="af-card"><h3>🔔 お知らせの受け取り方</h3>'
      + '<div class="af-how"><i aria-hidden="true">📱</i><div><b>アプリを開いたときに、トップでお知らせ</b><span>時期の2週間前から、トップに出ます。' + (any() ? '<span class="af-ok">登録ずみです。</span>' : '上で選ぶと、登録されます。') + '</span></div></div>'
      + '<div class="af-how"><i aria-hidden="true">🗓</i><div><b>スマホのカレンダーに入れる</b><span>お知らせの日に、カレンダーアプリが知らせます。</span><button type="button" data-af="ics"' + (L.length ? '' : ' disabled') + '>📥 カレンダーに入れる(.icsファイル)</button></div></div>'
      + '<div class="af-how"><i aria-hidden="true">✉️</i><div><b>メールでお知らせ <small class="af-pill">👑 有料プラン</small></b><span>'
      + (mailOn() ? '<span class="af-ok">メール通知を受け取っています。</span>ここで登録した時期も、お知らせの日のお昼にメールで届きます。'
        : tokOk() ? 'メール通知を登録すると、ここで登録した時期も、お知らせの日のお昼にメールで届きます。</span><button type="button" data-af="mail">メール通知を登録する</button><span>'
        : '有料プランでメール通知を登録すると、ここで登録した時期もメールで届きます。</span><button type="button" data-af="paid">有料プランを見る</button><span>')
      + '</span></div></div>'
      + '</section>';

    h += '<p class="af-src">登録した内容は、このスマホの中だけに保存します(メール通知を使う人は、お知らせの日付と内容だけを送ります)。<br>出典: ' + SRC.map(function(s){ return '<a href="' + s[1] + '" target="_blank" rel="noopener">' + esc(s[0]) + '</a>'; }).join(' / ') + '。確認日 ' + CHECKED + '。世田谷区の認可保育園・新BOP学童クラブの場合です。</p>';
    h += '</div>';
    view.innerHTML = h;
  }

  function ics(){
    function e(s){ return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); }
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//hoikatsu-improved-app//JP', 'CALSCALE:GREGORIAN'];
    plan().filter(function(x){ return left(x.d) >= 0; }).forEach(function(x, i){
      var d = x.d.replace(/-/g, ''), n = pd(x.d); n.setDate(n.getDate() + 1);
      var d2 = n.getFullYear() + z(n.getMonth() + 1) + z(n.getDate());
      L.push('BEGIN:VEVENT', 'UID:after-' + d + '-' + i + '@hoikatsu-improved-app', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z', 'DTSTART;VALUE=DATE:' + d, 'DTEND;VALUE=DATE:' + d2,
        'SUMMARY:' + e('【保活】' + x.t), 'DESCRIPTION:' + e((x.n || '') + (x.o ? '' : ' (日付は目安です。区のページで確かめてください)')),
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + e(x.t), 'TRIGGER:PT9H', 'END:VALARM', 'END:VEVENT');
    });
    L.push('END:VCALENDAR');
    var a = document.createElement('a'), u = URL.createObjectURL(new Blob([L.join('\r\n')], {type:'text/calendar'}));
    a.href = u; a.download = 'hoikatsu-next.ics'; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(u); a.remove(); }, 1500);
  }
  function goSet(){
    var s = [].slice.call(document.querySelectorAll('nav button,nav a')).filter(function(x){ return /設定/.test(x.textContent); })[0]; if(s) s.click();
  }

  function open(){ render(); view.hidden = false; view.scrollTop = 0; document.documentElement.style.overflow = 'hidden'; }
  function close(){ view.hidden = true; document.documentElement.style.overflow = ''; home(); }
  window.HKAFTER = {open:open, close:close, items:items, plan:plan};
  window.addEventListener('popstate', function(){ if(!view.hidden) close(); });
  view.addEventListener('change', function(e){
    var t = e.target, c = t.getAttribute('data-afc'), y = t.getAttribute('data-afy'), m = t.getAttribute('data-afm');
    if(c){ if(t.checked) st[c] = {y:'', m:4}; else delete st[c]; }
    else if(y){ st[y] = st[y] || {}; st[y].y = t.value; }
    else if(m){ st[m] = st[m] || {}; st[m].m = +t.value; }
    else return;
    p(K, st); var sy = view.scrollTop; render(); view.scrollTop = sy;
  });
  view.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-af]'); if(!b) return;
    var a = b.getAttribute('data-af');
    if(a === 'close'){ close(); return; }
    if(a === 'ics'){ ics(); return; }
    if(a === 'mail'){ close(); goSet(); setTimeout(function(){ var d = document.getElementById('spLineD'); if(d){ d.open = true; d.scrollIntoView({block:'start'}); } }, 120); return; }
    if(a === 'paid'){ close(); goSet(); setTimeout(function(){ var q = document.querySelector('.ux-subnav [data-target="tabPaid"]'); if(q) q.click(); }, 80); }
  });

  /* トップ: 登録した時期の2週間前から当日まで、いちばん近いものを出す。
     登録がまだの人には、一次の結果が届くころ(1月18日)から4月末まで、案内を出す。 */
  function home(){
    var bn = document.getElementById('hkBanner'); if(!bn) return;
    var old = document.getElementById('afHome');
    var near = plan().filter(function(x){ var k = left(x.d); return k >= 0 && k <= 14; })[0];
    var html = '';
    if(near){ var k = left(near.d); html = '<em>🌸 入園が決まったら</em><b>' + (k === 0 ? '今日: ' : 'あと' + k + '日: ') + esc(near.t) + '</b><small>' + esc(near.o ? '区の公表した日程です。' : '日付は目安です。区のページで今年の日程を確かめましょう。') + '</small>'; }
    else if(!any()){ var t = today(), yy = +t.slice(0, 4); if(t >= yy + '-01-18' && t <= yy + '-04-30') html = '<em>🌸 入園が決まった方へ</em><b>下の子の入園・転園・学童の申込み時期を、お知らせします</b><small>時期を登録しておくと、近づいたときにトップとカレンダーでお知らせします</small>'; }
    if(!html){ if(old) old.remove(); return; }
    if(old){ if(old.dataset.h !== html){ old.dataset.h = html; old.innerHTML = html; } return; }
    var c = document.createElement('button'); c.type = 'button'; c.id = 'afHome'; c.className = 'af-home'; c.dataset.h = html; c.innerHTML = html;
    c.addEventListener('click', function(e){ e.stopPropagation(); open(); });
    var nj = document.getElementById('njHome'); (nj || bn).after(c);
  }
  /* 入口: トップの「そのほか」 */
  function entry(){
    var r = document.querySelector('#uxHome .ux-roadmap');
    if(r && !document.getElementById('afRm')){
      var b = document.createElement('button'); b.type = 'button'; b.id = 'afRm'; b.className = 'rm-azuke rm-after';
      b.innerHTML = '<b aria-hidden="true">＋</b><em class="rm-ill" aria-hidden="true" style="font-style:normal;font-size:26px;display:grid;place-items:center">🌸</em><span><strong>入園が決まったら</strong><small>下の子の入園・転園・学童の申込み時期をお知らせ</small></span><i aria-hidden="true">›</i>';
      b.addEventListener('click', function(e){ e.preventDefault(); e.stopPropagation(); open(); });
      var nj = document.getElementById('njRm'); if(nj) nj.after(b); else r.appendChild(b);
    }
    home();
  }
  var tm; new MutationObserver(function(){ clearTimeout(tm); tm = setTimeout(entry, 170); }).observe(document.body, {childList:true, subtree:true});
  entry(); setTimeout(entry, 850);
  try{ if(/[?&]after=1/.test(location.search)) setTimeout(open, 1000); }catch(e){}
})();
