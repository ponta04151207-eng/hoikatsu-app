/* 見やすい版: 子どものこんな時どうする(0歳〜小学生)。試し用。
   年齢と場面を選ぶと、「まずこうしてみる」と「こんな時は相談」が出る。
   内容は公的機関などが公開している一般的な目安を、自分の言葉でまとめたもの(出典は SRC、画面に載せる)。
   からだ・けがの場面は、病名を出さず、個人ごとの判定もしない。消防庁の「すぐ119番」の目安、#8000・#7119、
   「こどもの救急」(受診の目安)、病児保育の画面につなぐだけ。薬の量は書かない。
   ?konna=1 で開く。?konna=<場面のid> でその場面を開く。 */
(function(){
  'use strict';
  if(!window.HK) return;
  var esc = HK.esc || function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var CHECKED = '2027年1月1日';
  var SRC = {
    t1: ['厚生労働省「体罰等によらない子育てのために」(令和2年2月)', 'https://www.mhlw.go.jp/content/000598146.pdf'],
    sbs: ['厚生労働省「赤ちゃんが泣きやまない」(乳幼児揺さぶられ症候群の予防)', 'https://www.mhlw.go.jp/stf/houdou/0000030718.html'],
    sids: ['東京都福祉局「乳幼児突然死症候群(SIDS)とは」', 'https://www.fukushi.metro.tokyo.lg.jp/kodomo/kosodate/sids.html'],
    sl: ['厚生労働省「健康づくりのための睡眠ガイド2023」', 'https://www.mhlw.go.jp/content/001305530.pdf'],
    who: ['WHO「5歳未満の子どもの身体活動・座りがちな行動・睡眠のガイドライン」(2019年)', 'https://www.who.int/news/item/24-04-2019-to-grow-up-healthy-children-need-to-sit-less-and-play-more'],
    ri: ['厚生労働省「授乳・離乳の支援ガイド」(2019年3月)', 'https://www.mhlw.go.jp/content/11908000/000496257.pdf'],
    tt: ['東京都福祉局「トイレットトレーニング」(通園保護者勉強会の資料、令和4年)', 'https://www.fukushi.metro.tokyo.lg.jp/documents/d/fukushi/toilet_training-1'],
    on: ['岡山労災病院「おねしょ」の資料', 'https://okayamah.johas.go.jp/new0703/uploads/files/%E3%81%8A%E3%81%AD%E3%81%97%E3%82%87%E3%80%80%E5%A4%9C%E5%B0%BF%E7%97%87.pdf'],
    sos: ['文部科学省「24時間子供SOSダイヤル」', 'https://www.mext.go.jp/a_menu/shotou/seitoshidou/1306988.htm'],
    k8: ['東京都福祉局「子供の健康相談室(小児救急相談) #8000」', 'https://www.fukushi.metro.tokyo.lg.jp/kodomo/sodan/k_soudan.html'],
    fd: ['総務省消防庁「救急車利用マニュアル」(令和6年11月)', 'https://www.tfd.metro.tokyo.lg.jp/content/000087046.pdf'],
    go: ['政府広報オンライン「赤ちゃんやこどもを誤飲・窒息事故から守る!」(こども家庭庁・消費者庁 取材協力)', 'https://www.gov-online.go.jp/article/202408/entry-6450.html'],
    jp: ['日本中毒情報センター「中毒110番」', 'https://www.j-poison-ic.jp/wordpress/wp-content/uploads/parentshome202308.pdf'],
    qq: ['こどもの救急(厚生労働省研究班・日本小児科学会 監修)', 'https://kodomo-qq.jp/'],
    yk: ['世田谷区「やけど」の資料', 'https://www.city.setagaya.lg.jp/documents/1434/yakedo.pdf'],
    ns: ['消費者庁「就寝時の窒息事故に注意しましょう」(子ども安全メール Vol.640)', 'https://www.caa.go.jp/policies/policy/consumer_safety/child/project_001/mail/20231102/'],
    fs: ['消費者庁「食べ物による子どもの窒息を防ぐ」(子ども安全メール、2023年1月)', 'https://www.caa.go.jp/policies/policy/consumer_safety/child/project_001/mail/20230124/'],
    ba: ['消費者庁「お風呂場での事故に注意!」(子ども安全メール Vol.581)', 'https://www.caa.go.jp/policies/policy/consumer_safety/child/project_001/mail/20220208/']
  };
  var AGES = [['a0', '0歳', '赤ちゃん'], ['a1', '1〜2歳', 'よちよち'], ['a3', '3〜5歳', '幼児'], ['as', '小学生', '6〜12歳']];
  var ALL = ['a0', 'a1', 'a3', 'as'];
  /* すぐ119番の目安(消防庁「救急車利用マニュアル」の子どもの目安を、短く自分の言葉で) */
  var Q119 = [
    '唇が紫色、顔色が明らかに悪い',
    '息が苦しそう(激しいせき・ゼーゼー)、息が弱い',
    '呼びかけても返事がない、もうろうとしている',
    'けいれんが止まらない、止まっても意識がもどらない',
    '強く頭をぶつけて、血が止まらない・意識がない・けいれんがある',
    '物がのどに詰まって息が苦しい、意識がない',
    '痛みのひどいやけど、広い範囲のやけど',
    '溺れた、高い所から落ちた、交通事故で強い衝撃を受けた',
    '赤ちゃんで、いつもと様子がちがう'
  ];
  var TEL = {
    q8000: ['#8000', 'tel:%238000', '子供の健康相談室(東京都)', '看護師などが電話で相談にのります。平日は夜6時〜翌朝8時、土日・祝日・年末年始は朝8時〜翌朝8時。'],
    q7119: ['#7119', 'tel:%237119', '東京消防庁 救急相談センター', '救急車を呼ぶか、病院に行くか迷ったとき。24時間。'],
    chu: ['072-727-2499', 'tel:0727272499', '大阪中毒110番', '何かを飲みこんだ・口に入れたとき。24時間(つくば 029-852-9999 も)。'],
    sos: ['0120-0-78310', 'tel:0120078310', '24時間子供SOSダイヤル', '子どもも、保護者も相談できます。夜や休日も。'],
    i189: ['189', 'tel:189', '児童相談所 相談ダイヤル', '子育てのつらさを、ひとりで抱えこまないために。']
  };
  /* 場面。cat: ko = 子育て / ka = からだ・けが。by: 年齢ごとの「まずこれ」、all: どの年齢にも。
     kyu: すぐ119番(からだ・けが)、soudan: こんな時は相談、tel: 出す電話、az: 預け先(病児保育)へのボタン */
  var SC = [
    {id:'naku', cat:'ko', ic:'😢', t:'泣きやまない・夜泣き', kw:'ホワイトノイズ 胎内音 水の音 音楽 spotify 泣く なく 泣きやまない 夜泣き よなき ぐずる 抱っこ 寝ない', ages:['a0','a1'],
      lead:'赤ちゃんが泣くのは自然なことで、だれかが悪いわけではありません。泣くのが強くなる時期があることも知られています。',
      by:{a0:['おなか・おむつ・暑さ寒さ・眠さを、ひとつずつ確かめる', '抱っこで歩く、静かな音を流す、外の空気にふれるなど、いくつか試してみる', 'それでも泣きやまないときは、あおむけで安全な場所に寝かせて、少しその場をはなれて深呼吸してもかまいません', '寝かせるときは、1歳になるまではあおむけで'],
        a1:['夜中に起きたら、明かりは暗いまま、静かな声で短く声をかける', '朝は決まった時間にカーテンを開けて、光をあびる', '休みの日も、起きる時間を大きくずらさない']},
      warn:'どんなに疲れていても、泣きやませようと強くゆさぶるのはやめてください。赤ちゃんの脳に重い影響が出るおそれがあります。',
      soudan:['いつもとちがう泣き方で、顔色が悪い・ぐったりしている → 下の「からだ・けが」の目安へ', '親がつらいとき → 「親がイライラ・つらいとき」も見てください'],
      tel:['q8000'], src:['sbs','sids','sl']},
    {id:'nenai', cat:'ko', ic:'😴', t:'寝ない・寝かしつけ', kw:'ホワイトノイズ 雨音 水の音 音楽 spotify アプリ 寝ない ねない 眠らない 寝かしつけ 寝つき 昼寝 夜ふかし 早起き 起きない 朝起きない 睡眠', ages:ALL,
      lead:'必要な眠りの長さは、年齢で変わります。毎朝だいたい同じ時間に起きて光をあびることが、夜の寝つきにつながります。',
      by:{a0:['眠りの目安(昼寝をふくむ): 0〜3か月は14〜17時間、4〜11か月は12〜16時間', '朝は同じ時間にカーテンを開ける', '寝かせるときは、1歳になるまではあおむけで'],
        a1:['眠りの目安は、昼寝をふくめて11〜14時間', '起きる時間と寝る時間を、毎日だいたいそろえる', '朝ごはんを食べると、体のリズムが整いやすい', '家族みんなで早寝早起きを目指すと、子どももそろいやすい'],
        a3:['眠りの目安は、昼寝をふくめて10〜13時間', '4〜5歳ごろから、昼寝がいらなくなる子もいます。夜なかなか寝つけないなら、昼寝をやめてみるのも一つ', '寝る前の1時間は、はげしい遊びをひかえる'],
        as:['眠りの目安は9〜12時間', '1日60分以上は体を動かし、画面を見るのは1日2時間まで', 'スマホやゲームは寝室に持ちこまず、別の部屋で充電する', '休みの日も、起きる時間を大きくずらさない']},
      soudan:['いびきがひどい、眠りが浅い日が続くなど気になるときは、健診や小児科で相談できます'],
      src:['sl','who','sids']},
    {id:'tabenai', cat:'ko', ic:'🍚', t:'食べない・好き嫌い・遊び食べ', kw:'食べない 好き嫌い 遊び食べ 離乳食 ごはん 偏食', ages:['a0','a1','a3'],
      lead:'食べる量や好みには、子どもごとの個性があります。進め方がみんな同じである必要はありません。',
      by:{a0:['離乳食は、子どもの様子を見ながら、無理をさせずに進める', '9か月ごろからの手づかみ食べは、「自分で食べたい」気持ちの表れ。床にシートをしくなど、汚れてもいい準備をしておくと気が楽です'],
        a1:['家族でいっしょに食卓を囲んで、会話を楽しむ', '「ひと口だけ食べてみる?」「どっちから食べる?」と、子どもが選べる形で声をかける', '大人がおいしそうに食べるところを見せる'],
        a3:['盛りつけや野菜洗いなど、できることをいっしょにやってみる', '「ひと口だけ食べてみる?」と選べる形で声をかけ、食べられたらすぐほめる', '家族でいっしょに食卓を囲んで、会話を楽しむ']},
      soudan:['食べる量や体の大きさが心配なときは、健診や区の保健センターで相談できます', '水分がとれずにぐったりしているとき → 「からだ・けが」の目安へ'],
      src:['ri','t1']},
    {id:'iyaiya', cat:'ko', ic:'😤', t:'イヤイヤ・かんしゃく', kw:'イヤイヤ かんしゃく 泣きわめく 言うことを聞かない 反抗', ages:['a1','a3'],
      lead:'「イヤ」という気持ちがあること自体は、悪いことではありません。まず気持ちを受けとめてから、どうするかをいっしょに考えます。',
      all:['「イヤだったんだね」と、気持ちを言葉にして返す', '「青と赤、どっちの服にする?」のように、2つから選んでもらう', '「走らない!」より「歩こうね」と、してほしいことを短く、落ち着いた声で伝える', '気持ちが切りかわらないときは、少し時間をおく、場所を変える', '触ってほしくない物や危ない物は、先に手の届かない所へしまう'],
      by:{a3:['できたこと、がんばったことを、その場で具体的にほめる']},
      soudan:['親がつらいとき → 「親がイライラ・つらいとき」も見てください', '区の子育て相談窓口・保健センターで相談できます'],
      src:['t1']},
    {id:'shitaku', cat:'ko', ic:'⏰', t:'朝の支度が進まない', kw:'支度 したく 朝 遅刻 着替え 準備', ages:['a3','as'],
      lead:'「早く支度して」は、子どもにはやることが大きすぎることがあります。小さく区切ると動きやすくなります。',
      all:['「支度して」より、「くつ下をはく」「カバンを持ってくる」と1つずつ伝える', 'できたら、すぐに具体的にほめる', '「時計の長い針が6になったら出るよ」と、先に予告しておく', '朝ごはんを食べて朝の光をあびると、体が起きやすい'],
      by:{as:['持ち物は前の晩にいっしょにそろえて、玄関に置いておく']},
      src:['t1','sl']},
    {id:'toire', cat:'ko', ic:'🚽', t:'トイレ・おむつはずれ', kw:'トイレ おむつ トイトレ おしっこ うんち', ages:['a1','a3'],
      lead:'始める時期は、子どもによってちがいます。体の準備ができてからの方が、親子ともに楽に進みやすいです。',
      all:['始めどきのサイン: おしっこの間隔が1〜2時間あく、出る前後にそわそわしたり教えたりする', '大人の側に、時間と気持ちの余裕がある時期を選ぶ', 'おむつがぬれたら早めに替えて、かわいた感じを覚えていく', '起きたあとや食事のあとなど、出やすい時間にトイレにさそう。座るのは短い時間から', 'できたとき、がんばったときは、たくさんほめる。あせらず、おおらかに'],
      soudan:['うんちが出にくい日が続く、おしっこのときに痛がるなどのときは、小児科で相談できます'],
      src:['tt']},
    {id:'onesho', cat:'ko', ic:'🌙', t:'おねしょ', kw:'おねしょ 夜 おもらし', ages:['a3','as'],
      lead:'あせらず、子どもを責めないことが大切です。生活の工夫で変わることもあります。',
      all:['寝る2〜3時間前からは、飲み物をひかえめにする', '夕ごはんの塩分や、カフェインの入った飲み物をとりすぎない'],
      soudan:['5歳をすぎて、月に1回以上のおねしょが3か月以上続くときは、小児科で相談できます', '昼間ももれることが多いときも、小児科で相談を'],
      src:['on','t1']},
    {id:'shiburi', cat:'ko', ic:'🎒', t:'登園・登校をしぶる', kw:'行きたくない 登園 登校 しぶり 不登校 保育園 学校', ages:['a1','a3','as'],
      lead:'行きたくない日は、大人にもあります。まずは気持ちを聞くところから。',
      all:['「行きたくないんだね」と受けとめる。理由を急いで聞き出そうとしなくて大丈夫', '朝の流れを毎日同じにして、やることを1つずつ区切る', '園や学校の先生に、家と園・学校での様子を伝えあって、いっしょに考える'],
      by:{as:['続くときや、いじめなど心配なことがあるときは、学校に相談。夜や休日は「24時間子供SOSダイヤル」(子どもも保護者も)']},
      tel:['sos'], src:['t1','sos']},
    {id:'kyodai', cat:'ko', ic:'🤝', t:'きょうだいげんか', kw:'きょうだい 兄弟 姉妹 けんか たたく 取り合い', ages:['a1','a3','as'],
      lead:'けんかは、気持ちの伝え方を学ぶ場でもあります。まず安全、それから話を聞きます。',
      all:['たたく・かむなど危ないときは、まず体をはなして安全にする', '落ち着いてから、それぞれの言い分を聞く。どちらが悪いと急いで決めない', '「『貸して』って言おうね」と、してほしい言い方を短く伝える', '物の取り合いが多いなら、順番や置き場所を先に決めておく', '上の子のがんばっていることも、具体的にほめる'],
      src:['t1']},
    {id:'sumaho', cat:'ko', ic:'📱', t:'スマホ・動画がやめられない', kw:'スクリーンタイム ファミリーリンク タイマー スマホ 動画 YouTube テレビ ゲーム タブレット 画面', ages:ALL,
      lead:'年齢ごとに、画面を見る時間の目安があります。やめさせるより、切りかえやすくする工夫を。',
      by:{a0:['1歳未満は、画面を見せる時間はすすめられていません(WHO)'],
        a1:['1歳は、座って画面を見る時間はすすめられていません。2歳からは1日1時間まで、少ないほどよい(WHO)'],
        a3:['3〜4歳も、1日1時間まで、少ないほどよい(WHO)'],
        as:['画面を見るのは1日2時間までが目安。スマホは寝室に持ちこまない', '使う時間や場所のルールを、家族で話しあって決める']},
      all:['「あと1本で終わりね」と、終わりを先に予告する', '見終わったあとの楽しみ(外遊びやおやつなど)を用意して、切りかえやすくする', '大人もいっしょにルールを守る'],
      src:['who','sl','t1']},
    {id:'ofuro', cat:'ko', ic:'🛁', t:'お風呂に入らない・いやがる', kw:'お風呂 おふろ 風呂 入浴 シャンプー 髪 洗う いやがる 入らない', ages:ALL,
      lead:'遊びを途中でやめたくない、シャンプーがこわいなど、いやがる理由はいろいろです。楽しく切りかえる工夫から。',
      by:{a0:['赤ちゃんは大人が先に浴室に入り、赤ちゃんを先に出す。大人が髪を洗うときは、赤ちゃんを浴槽から出しておく', '入ったあとは浴槽のお湯を抜く。浴室には一人で入れないよう、外に鍵やベビーゲートを'],
        a1:['「あと1回遊んだらお風呂ね」と、先に予告する', '「アヒルとコップ、どっちを持っていく?」と、持っていくおもちゃを選んでもらう', '大人は子どもより先に入って、子どもを先に出す。大人が髪を洗うときは、子どもを浴槽から出す'],
        a3:['「あと1回遊んだらお風呂ね」と、先に予告する', '「アヒルとコップ、どっちを持っていく?」と選んでもらう', 'お風呂でしか遊べないおもちゃや、数を数える遊びなど、楽しみを用意する', '入れたら、すぐに具体的にほめる'],
        as:['入る時間を家族で決めて、時計で見えるようにしておく', 'ゲームや動画の区切りのよいところで声をかける。「このあとお風呂ね」と先に伝えておく']},
      all:['入ったあとは、小さい子がいるうちは浴槽のお湯を抜いておく'],
      warn:'小さい子は、少しの水でも溺れることがあります。入浴中は、短い時間でも子どもだけにしないでください。',
      src:['t1','ba']},
    {id:'katazuke', cat:'ko', ic:'🧸', t:'片づけない', kw:'片づけ かたづけ 片付け おもちゃ 散らかす 出しっぱなし', ages:['a1','a3','as'],
      lead:'「片づけなさい」より、いっしょにやってみせる方が伝わりやすいです。',
      all:['「いっしょに片づけよう」と、大人がお手本になる', '「車はこの箱」と、しまう場所を決めて、絵や写真をはっておく', '「赤いのを先に入れよう」と、やることを小さく区切る', 'できたら、すぐに具体的にほめる'],
      src:['t1']},
    {id:'wasure', cat:'ko', ic:'📝', t:'忘れ物が多い', kw:'忘れ物 わすれもの 宿題 持ち物', ages:['as'],
      lead:'責めるより、しくみを変える方が減りやすいです。',
      all:['持ち物リストを作って、見える所にはる', '大事な物は、玄関の目立つ所に置く', '「どうしたら忘れないかな」と、いっしょに方法を考える', 'できた日は、具体的にほめる'],
      src:['t1']},
    {id:'oya', cat:'ko', ic:'🫶', t:'親がイライラ・つらいとき', kw:'イライラ つらい 疲れた 怒ってしまう 限界 相談', ages:ALL,
      lead:'イライラするのは、あなたがダメだからではありません。疲れや忙しさ、ひとりで抱えていることが重なっていることも多いです。',
      all:['「いま、いらだっている」と、自分の気持ちに気づく', '深呼吸する、ゆっくり5つ数える、窓を開けて外の空気を吸う', '少しでも休む時間をつくる。一時預かりやファミリー・サポートも使えます', '区の子育て相談窓口や保健センターに、話してみる'],
      tel:['i189'], az:'ichiji', src:['t1']},

    {id:'netsu', cat:'ka', ic:'🌡️', t:'熱が出た', kw:'熱 発熱 ねつ 38度 ぐったり', ages:ALL,
      lead:'熱のときに見ておきたいのは、体温の数字だけでなく、顔色・息・呼びかけへの反応などの様子です。',
      kyu:[0,1,2,3,8],
      ie:['体温と時刻、飲んだ量、おしっこの回数、食べた量をメモしておくと、電話相談や受診のときに伝えやすい'],
      soudan:['受診するか迷ったら #8000(子供の健康相談室)へ', '「こどもの救急」で、様子から受診の目安を調べられます(生後1か月〜6歳)', '薬の使い方や量は、この画面では書いていません。医師や薬剤師に確かめてください'],
      tel:['q8000','q7119'], az:'byoji', qq:true, src:['fd','k8','qq']},
    {id:'haku', cat:'ka', ic:'🤢', t:'吐いた・おなかをこわした', kw:'吐く はく 嘔吐 下痢 げり 腹痛 おなか', ages:ALL,
      lead:'吐いたり下痢をしたりしたときは、水分がとれているか、おしっこが出ているかを見ておきます。',
      kyu2:['はげしい下痢や吐くのが続いて水分がとれず、意識がはっきりしない', 'はげしくおなかを痛がる', '吐くのが止まらない', 'うんちに血がまじる'], kyu:[2,8],
      ie:['吐いた回数と時刻、うんちの回数と様子、飲めた量、おしっこの回数をメモしておく', '吐いた物をかたづけるときは、使い捨ての手袋などを使うと安心'],
      soudan:['受診するか迷ったら #8000 へ', '「こどもの救急」で、様子から受診の目安を調べられます(生後1か月〜6歳)'],
      tel:['q8000','q7119'], az:'byoji', qq:true, src:['fd','k8','qq']},
    {id:'atama', cat:'ka', ic:'🤕', t:'頭を打った・転んだ・落ちた', kw:'頭 ぶつけた 打った 転んだ 落ちた 転落 けが', ages:ALL,
      lead:'打ったあと、すぐ泣いていつも通りに動けているかなど、様子をよく見ます。',
      kyu:[4,2,3,7],
      ie:['打った時刻、どこから落ちたか、そのあとの様子をメモしておく', '打ったあとの様子の見方は、「こどもの救急」の「頭を強くぶつけた」で確かめられます'],
      soudan:['救急車を呼ぶか迷ったら #7119、子どものことで迷ったら #8000 へ'],
      tel:['q7119','q8000'], qq:true, src:['fd','k8','qq']},
    {id:'goin', cat:'ka', ic:'🔋', t:'何かを飲みこんだ・のどに詰まった', kw:'誤飲 飲みこんだ 電池 磁石 たばこ 薬 洗剤 詰まった 窒息', ages:ALL,
      lead:'飲みこんだ物によって、すること・してはいけないことがちがいます。飲んだ物や容器は、受診のときに持っていきます。',
      kyu:[5,2,3],
      kyu2:['のどをおさえる、声が出ない、急に顔色が青白くなった'],
      what:[['ボタン電池', '何もなさそうでも受診を。無理に吐かせず、受診まで何も飲ませない'], ['磁石', '何もなさそうでも受診を'], ['たばこ', '水を飲ませない(早く吸収されるため)'], ['薬', '無理に吐かせない。お薬手帳があれば持っていく'], ['洗剤', '無理に吐かせない。口に入ったら水ですすぐ'], ['灯油・除光液・殺虫剤など', '急いで、中毒110番か119番へ']],
      ie:['のどに詰まったときの手当て(赤ちゃんは背中をたたく・胸を押す、1歳からはおなかを突き上げる)は、政府広報の出典のページで、くわしいやり方を確かめておくと安心です', 'ふだんから: 手の届く高さ(1歳は約90cm、2歳は約110cm、3歳は約120cm)に置かない。直径4cmより小さい物に気をつける。電池のふたはテープで止める'],
      soudan:['受診するか迷ったら、中毒110番(24時間)や #8000 へ'],
      tel:['chu','q8000'], src:['go','jp','fd']},
    {id:'yakedo', cat:'ka', ic:'🔥', t:'やけど', kw:'やけど 火傷 熱湯 アイロン 炊飯器', ages:ALL,
      lead:'やけどは、すぐに冷やすことがいちばん大切です。',
      kyu:[6],
      ie:['すぐに流水で20〜30分冷やす。水の勢いは弱めに', '服の上からやけどしたら、無理に脱がさず、服の上から水をかける', '顔や頭など水をかけにくい所は、ぬらしたタオルなどをあてる', '冷やしながら、皮膚科か形成外科を受診する'],
      soudan:['救急車を呼ぶか迷ったら #7119、子どものことで迷ったら #8000 へ'],
      tel:['q7119','q8000'], qq:true, src:['yk','fd']}
  ];

  /* よく使われる工夫(公的な出典のある目安ではなく、家やアプリですぐ試せる工夫)。chui: 安全のための注意(csrc が出典) */
  var SND = '音量は小さめに。スマホやスピーカーは子どもの顔から離して、寝床の中には置かない';
  var KU = {
    naku:{by:{a0:['音楽アプリ(Spotify・YouTube Music・Apple Musicなど)で「ホワイトノイズ」「胎内音」「雨の音」「川や水の音」と検索して、小さな音で流す', 'ドライヤーや換気扇のような「ザー」という音で落ち着く子もいます。同じ音を録音したアプリもあります', '抱っこしたまま、部屋の中をゆっくり歩く。ベランダや玄関に出て、景色と空気を変える', '寝る前に毎回同じ曲を流して、「眠る合図」にする'],
        a1:['夜中に起きたら、ホワイトノイズや水の音を小さく流して、明かりはつけずに背中をトントン', '寝る前に毎回同じ曲や同じ絵本にして、「これが終わったら寝る」と覚えてもらう']},
      all:['夜の担当を、夫婦で曜日や時間で分ける。担当でない方は別の部屋や耳栓で休む', '泣き声がつらいときは、片耳だけイヤホンで好きな曲を聞きながら抱っこしてもいい(赤ちゃんの様子は見える状態で)'],
      chui:[SND, '寝かせるときは、1歳まではあおむけで。顔のまわりに、ぬいぐるみ・タオル・まくらなど口や鼻をふさぐ物を置かない'], csrc:['ns']},
    nenai:{by:{a0:['ホワイトノイズや雨・水の音を、小さな音で流す。アプリのタイマーで30分〜1時間で止まるようにしておくと安心', '寝る部屋は暗く。遮光カーテンや、足元だけの暗い常夜灯を使う'],
        a1:['ホワイトノイズや水の音を、小さな音で流す(Spotifyなどで「ホワイトノイズ」「雨音」と検索)', '寝る前の流れを毎日同じに: お風呂 → パジャマ → 歯みがき → 絵本1冊 → 電気を消す。絵や写真で貼っておく', '遮光カーテンで部屋を暗く。常夜灯は暗めのオレンジ色に', '昼間に外でたくさん体を動かす(下の「遊び場さがし」で近くの公園や児童館を探せます)'],
        a3:['寝る前の流れを、絵カードやホワイトボードで見えるようにして、終わったら自分でチェック', '「あと10分で寝る時間」を、キッチンタイマーやスマートスピーカーで知らせる', '寝る前は動画ではなく、読み聞かせの音声や静かな音楽に', '昼間に外でたくさん体を動かす(下の「遊び場さがし」で近くの公園や児童館を探せます)'],
        as:['スマホやゲームは、寝る1時間前になったらリビングの充電場所へ。家族みんなで同じルールに', '目覚ましは、スマホではなく目覚まし時計に', '寝る前は、静かな音楽や読書の時間にする']},
      chui:[SND, '0歳は、かための布団に、あおむけで。顔のまわりに物を置かず、掛け布団は軽い物に'], csrc:['ns'], asobi:true},
    tabenai:{all:['小さなお皿に少しだけ盛る。食べきれたら「おかわりできたね」と声をかける', 'おにぎりを小さく丸める、型抜きで星やハートにするなど、見た目を楽しく', '苦手な野菜は、細かく刻んでハンバーグやカレー、おやきに混ぜる', '食事は20〜30分くらいで区切って片づける。おやつの時間と量を決めておく', 'キッチンばさみを1本用意しておくと、麺やお肉をその場で食べやすく切れる'],
      chui:['豆やナッツなど、かたくてかみくだく必要のある物は、5歳以下には食べさせない', 'ミニトマトやぶどうなど、丸くてつるっとした物は小さく切る', '座って、食べることに集中できるように。口に物を入れたまま走ったり、泣いているときに食べさせたりしない'], csrc:['fs','go']},
    iyaiya:{all:['キッチンタイマーやスマホのタイマーで「ピピッと鳴ったらおしまい」。終わりを音に任せると、親が悪者になりにくい', '「よーいドン」「どっちが早いか競争」と、遊びにしてしまう', 'お店では「にんじんを探してね」と役目を頼む', 'ひっくり返って泣いたら、安全な場所で少し待つ。人の多い所では、抱えて静かな場所へ移る', '落ち着いたら、気持ちの絵本や顔のイラストで「どんな気持ちだった?」と話す']},
    shitaku:{all:['朝やることを、絵や写真のカードにして貼る。終わったらマグネットを動かす', '服は前の晩に、着る順に上から重ねて置いておく', '好きな曲を「支度の歌」に。1曲終わるまでに着替える(Spotifyなどで短いプレイリストを作る)', 'テレビや動画は、支度が終わってから'],
      by:{as:['スマートスピーカーや時計アプリで「7時半です」と声で知らせる']}},
    toire:{all:['できたら好きなキャラクターのシールを貼れる表を、トイレに貼る', '補助便座と足台を置く。足が床や台につくと、力を入れやすい', 'トイレに、好きな絵本やポスターを置いて、行きたくなる場所に', '出かける前・帰ってきたとき・お風呂の前など、決まったタイミングでさそう', '薄着の季節に始めると、洗たくが楽。トレーニングパンツも使える'],
      chui:['足台や補助便座から落ちないよう、そばで見守る']},
    onesho:{all:['防水シーツやおねしょパッドを敷いて、夜中や朝の片づけを楽にする', '寝る前にトイレに行く習慣をつける', '替えのパジャマとシーツを枕元に置いておく', 'できた日はカレンダーにシール。できなかった日は何もつけない']},
    shiburi:{all:['「帰ってきたら公園に行こうね」など、帰ったあとの楽しみを約束する', '別れぎわは短く、笑顔で「いってらっしゃい、お迎えに来るね」', '朝は少し早めに家を出て、急がせなくてすむようにする', '前の晩に、明日の予定をカレンダーで見せながら話す'],
      by:{as:['連絡帳や学校のアプリで、先生と様子を伝えあう']}},
    kyodai:{all:['取り合いになるおもちゃは、タイマーで「鳴ったら交代」', 'よく取り合う物は、色ちがいで2つ用意する', '一人ひとりに「自分の箱」を作って、自分の物を入れる場所を決める', '上の子だけと過ごす時間を、寝る前の10分などで作る', 'けんかが増えやすい夕方は、おやつや外遊びで気分を変える']},
    sumaho:{all:['スマホの機能で時間を決める: iPhoneは「スクリーンタイム」、Androidは「ファミリーリンク」、YouTube Kidsはタイマー', '見る前に「2本だけね」と決めて、自動で次の動画が始まる設定を止めておく', 'タイマーが鳴ったら、次にやること(おやつ・お風呂・外遊び)をすぐ始める', 'スマホやタブレットの充電場所を、リビングに決める', '代わりの遊びを手の届く所に: お絵かき、ブロック、パズル、公園(下の「遊び場さがし」で探せます)'], asobi:true},
    ofuro:{all:['お風呂用のおもちゃ、お風呂で使えるクレヨンやシール、泡で遊ぶ', '入浴剤でお湯の色を変える(肌に合う物を)', 'シャンプーハットを使う、上を向く練習をする', '「10数えたら出ようね」と、数える遊びにする', '大人が先に入って、楽しそうに呼ぶ', 'どうしても入れない日は、体をふくだけの日があっても大丈夫'],
      chui:['入浴剤や小さなおもちゃを、口に入れないよう注意。浴槽のふたに乗らない', '熱すぎるお湯に注意。大人が手で確かめてから'], csrc:['ba']},
    katazuke:{all:['大きめのかごや箱を置いて、「ポイッと入れるだけ」にする', '片づけの曲を流して、1曲の間に片づける', '「何個入れられるかな」と数えながら', 'おもちゃを減らして、残りはしまっておく。ときどき入れかえる', '夕ごはんの前や寝る前など、毎日同じタイミングで']},
    wasure:{all:['持ち物を写真入りのリストにして、玄関のドアに貼る', 'ランドセルや体操着の「置き場所」を決める', '時間割は、カレンダーや学校のアプリで前の晩に一緒に見る', '親は最後に「ハンカチ持った?」と一言だけ']},
    oya:{all:['5分だけ別の部屋で、イヤホンで好きな曲を聞く', '夫婦で「いま限界」の合図を決めておいて、すぐ交代する', '家事を減らす: 冷凍食品、ミールキット、ネットスーパー、食洗機やロボット掃除機', '話せる人に、ひと言メッセージを送る']}
  };

  var K = 'hoikatsu-simple-konna-v1';
  function g(){ try{ return JSON.parse(localStorage.getItem(K) || '{}') || {}; }catch(e){ return {}; } }
  function p(o){ try{ localStorage.setItem(K, JSON.stringify(o)); }catch(e){} }
  var st = g(); if(!st.age) st.age = 'a1'; if(!st.cat) st.cat = 'ko';
  var cur = '', q = '';

  var css = document.createElement('style');
  css.textContent = ''
    + '#knView{position:fixed;inset:0;z-index:9001;background:var(--bg,#eef7fb);overflow-y:auto;-webkit-overflow-scrolling:touch}'
    + '#knView[hidden]{display:none}'
    + '.kn-top{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:8px;padding:10px 12px;background:var(--surface,#fff);border-bottom:1px solid var(--line,#d6e6ee)}'
    + '.kn-top button{min-height:40px;padding:6px 12px;border-radius:12px;font-weight:700}.kn-top b{font-size:16px}'
    + '.kn-in{max-width:640px;margin:0 auto;padding:12px 12px 40px}'
    + '.kn-card{background:var(--surface,#fff);border:1px solid var(--line,#d6e6ee);border-radius:16px;padding:14px;margin:0 0 12px;box-shadow:var(--shadow,none)}'
    + '.kn-card h3{margin:0 0 8px;font-size:16.5px;line-height:1.45;color:var(--fg,#1f3340)}'
    + '.kn-hero{background:linear-gradient(135deg,#fff3dc,#e6f6ef);border:1.5px solid #f0dcb0;color:#3a2a08}'
    + '.kn-hero b{display:block;font-size:18px;line-height:1.45}.kn-hero small{display:block;margin-top:4px;font-size:13px;line-height:1.6;color:#5b4a22}'
    + '.kn-try{display:inline-block;margin:8px 0 0;padding:2px 10px;border-radius:999px;background:#fff;border:1px solid #f0dcb0;font-size:12px;font-weight:800;color:#8a5a00}'
    + '.kn-sos{background:#fff5f4;border:1.5px solid #f2b8b0}.kn-sos h3{color:#b3261e}'
    + '.kn-sos details summary{cursor:pointer;font-weight:800;font-size:14.5px;color:#b3261e;min-height:40px;display:flex;align-items:center}'
    + '.kn-sos ul{margin:6px 0 0;padding-left:1.2em;font-size:14px;line-height:1.7}'
    + '.kn-telrow{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 0}'
    + '.kn-tel{flex:1 1 140px;display:block;text-decoration:none;min-height:48px;padding:8px 10px;border-radius:12px;background:#fff;border:1.5px solid var(--line,#d6e6ee);color:var(--fg,#1f3340)}'
    + '.kn-tel b{display:block;font-size:16px;color:var(--accent,#0f8a7a)}.kn-tel small{display:block;font-size:11.5px;line-height:1.45;color:var(--muted,#5a7080)}'
    + '.kn-tel.r b{color:#b3261e}'
    + '.kn-h4{margin:12px 0 0;font-size:13.5px;font-weight:800;color:var(--fg,#1f3340)}.kn-h4:first-of-type{margin-top:0}'
    + '.kn-seg{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:6px 0 0}.kn-seg button{min-height:52px;padding:4px 2px;border-radius:12px;font-size:14px;font-weight:800;line-height:1.2;background:var(--field,#f5fafc);border:1.5px solid var(--line,#d6e6ee);color:var(--fg,#1f3340)}.kn-seg button small{display:block;font-size:11px;font-weight:600;opacity:.8;margin-top:2px}'
    + '.kn-seg button[aria-pressed="true"],.kn-cat button[aria-pressed="true"]{background:var(--accent,#0f8a7a);border-color:var(--accent,#0f8a7a);color:#fff}'
    + '.kn-cat{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:6px 0 0}.kn-cat button{min-height:46px;border-radius:12px;font-size:14.5px;font-weight:800;background:var(--field,#f5fafc);border:1.5px solid var(--line,#d6e6ee);color:var(--fg,#1f3340)}'
    + '.kn-q{display:flex;gap:6px;margin:10px 0 0}.kn-q input{flex:1;min-width:0;min-height:44px}'
    + '.kn-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0 0}'
    + 'body:not(#_):not(#_) .kn-grid button{min-height:64px;padding:8px 8px;border-radius:14px;text-align:left;display:flex;gap:8px;align-items:center;font-size:14px;font-weight:800;line-height:1.35;background:#fff;border:1.5px solid var(--line,#d6e6ee);color:var(--fg,#1f3340)}'
    + '.kn-grid button i{font-style:normal;font-size:26px;flex:none}.kn-grid button[aria-pressed="true"]{border-color:var(--accent,#0f8a7a);background:#e3f3ef}'
    + '.kn-grid button.ka{border-color:#f2c9c2}'
    + '.kn-det{border:2px solid var(--accent,#0f8a7a)}.kn-det.ka{border-color:#e6867a}'
    + '.kn-det h3{font-size:18.5px}.kn-det h3 small{display:block;font-size:12.5px;font-weight:700;color:var(--muted,#5a7080);margin-top:2px}'
    + '.kn-lead{margin:0 0 8px;padding:10px 12px;border-radius:12px;background:var(--field,#f5fafc);font-size:14px;line-height:1.7}'
    + '.kn-list{margin:6px 0 0;padding:0;list-style:none}.kn-list li{position:relative;padding:8px 10px 8px 34px;margin:0 0 6px;border-radius:12px;background:#f3faf7;font-size:14.5px;line-height:1.65}'
    + '.kn-list li::before{content:"✓";position:absolute;left:12px;top:8px;font-weight:900;color:var(--accent,#0f8a7a)}'
    + '.kn-list.r li{background:#fff2f0}.kn-list.r li::before{content:"!";color:#b3261e}'
    + '.kn-list.k li{background:#fff8e6}.kn-list.k li::before{content:"💡";font-size:13px;left:10px;top:9px}'
    + '.kn-kunote{margin:4px 0 0;font-size:12px;line-height:1.6;color:var(--muted,#5a7080)}'
    + '.kn-list.c li{background:#f5f7ff}.kn-list.c li::before{content:"☎";font-size:12px;top:10px;color:#3b55a0}'
    + '.kn-warn{margin:8px 0 0;padding:10px 12px;border-radius:12px;background:#fff2f0;border:1.5px solid #f2b8b0;font-size:14px;font-weight:700;line-height:1.65;color:#7a1d15}'
    + '.kn-what{width:100%;border-collapse:collapse;margin:6px 0 0;font-size:13.5px;line-height:1.55}.kn-what th,.kn-what td{padding:7px 6px;border-top:1px solid var(--line,#d6e6ee);text-align:left;vertical-align:top}.kn-what th{white-space:nowrap;width:7.5em;font-weight:800}'
    + '.kn-act{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 0}.kn-act a,.kn-act button{flex:1 1 150px;min-height:44px;display:flex;align-items:center;justify-content:center;text-decoration:none;border-radius:12px;font-size:14px;font-weight:800;padding:6px 10px}'
    + '.kn-src{font-size:12px;line-height:1.65;color:var(--muted,#5a7080);margin:10px 0 0}.kn-src a{color:inherit}'
    + '.kn-note{font-size:12px;line-height:1.65;color:var(--muted,#5a7080);margin:8px 0 0}'
    + '.kn-empty{font-size:14px;margin:10px 0 0}'
    + '.kn-search{border:2px solid var(--accent,#0f8a7a)}'
    + '.kn-chips{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 0}body:not(#_):not(#_) .kn-chips button{min-height:34px;padding:2px 12px;border-radius:999px;font-size:13px;font-weight:700;background:#fff;border:1.5px solid var(--line,#d6e6ee);color:var(--fg,#1f3340)}'
    + 'body:not(#_):not(#_) .kn-chips button[aria-pressed="true"]{background:var(--accent,#0f8a7a);border-color:var(--accent,#0f8a7a);color:#fff}'
    + '.kn-hit{font-size:13.5px;margin:10px 0 0}';
  document.head.appendChild(css);

  var view = document.createElement('div'); view.id = 'knView'; view.hidden = true; view.setAttribute('role', 'dialog'); view.setAttribute('aria-label', '子どものこんな時どうする');
  document.body.appendChild(view);
  new MutationObserver(function(){ if(view.hidden) document.documentElement.style.overflow = ''; }).observe(view, {attributes:true, attributeFilter:['hidden']});

  function ageLb(a){ for(var i = 0; i < AGES.length; i++) if(AGES[i][0] === a) return AGES[i][1]; return ''; }
  function sc(id){ for(var i = 0; i < SC.length; i++) if(SC[i].id === id) return SC[i]; return null; }
  function hira(x){ return String(x).replace(/[\u30a1-\u30f6]/g, function(c){ return String.fromCharCode(c.charCodeAt(0) - 0x60); }).toLowerCase(); }
  var CHIPS = ['寝ない', 'お風呂', 'ホワイトノイズ', '夜泣き', 'イヤイヤ', '食べない', 'スマホ', '熱', '吐く', '電池', 'やけど'];
  function list(){
    var t = hira(q.trim());
    return SC.filter(function(s){
      if(t) return t.split(/[\s　]+/).every(function(w){ return hira(s.t + ' ' + s.kw).indexOf(w) >= 0; });
      return s.cat === st.cat && s.ages.indexOf(st.age) >= 0;
    });
  }
  function telBtn(k){ var x = TEL[k]; return '<a class="kn-tel' + (k === 'chu' ? ' r' : '') + '" href="' + x[1] + '"><b>📞 ' + esc(x[0]) + '</b><small>' + esc(x[2]) + '。' + esc(x[3]) + '</small></a>'; }
  function lis(a, cls){ return '<ul class="kn-list' + (cls ? ' ' + cls : '') + '">' + a.map(function(s){ return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>'; }
  function srcs(ids){ return '<p class="kn-src">出典: ' + ids.map(function(k){ var s = SRC[k]; return '<a href="' + s[1] + '" target="_blank" rel="noopener">' + esc(s[0]) + '</a>'; }).join(' / ') + '(確認日 ' + CHECKED + ')</p>'; }

  function detail(s){
    var ka = s.cat === 'ka', a = s.ages.indexOf(st.age) >= 0 ? st.age : s.ages[0];
    var h = '<section class="kn-card kn-det' + (ka ? ' ka' : '') + '" id="knDet"><h3>' + s.ic + ' ' + esc(s.t) + '<small>' + (ka ? 'からだ・けが' : '子育ての場面') + ' ・ ' + esc(ageLb(a)) + 'のとき</small></h3>';
    h += '<p class="kn-lead">' + esc(s.lead) + '</p>';
    if(ka){
      var k = (s.kyu2 || []).concat((s.kyu || []).map(function(i){ return Q119[i]; }));
      h += '<h4 class="kn-h4">🚑 こんな様子なら、すぐ119番</h4>' + lis(k, 'r');
      if(s.what) h += '<h4 class="kn-h4">🔎 飲みこんだ物ごとに</h4><table class="kn-what"><tbody>' + s.what.map(function(w){ return '<tr><th>' + esc(w[0]) + '</th><td>' + esc(w[1]) + '</td></tr>'; }).join('') + '</tbody></table>';
      if(s.ie) h += '<h4 class="kn-h4">🏠 家でできること</h4>' + lis(s.ie);
    } else {
      var t = ((s.by && s.by[a]) || []).concat(s.all || []);
      h += '<h4 class="kn-h4">✅ まずは、こうしてみる</h4>' + lis(t);
      if(s.warn) h += '<p class="kn-warn">⚠ ' + esc(s.warn) + '</p>';
      var ku = KU[s.id];
      if(ku){
        var kt = ((ku.by && ku.by[a]) || []).concat(ku.all || []);
        if(kt.length) h += '<h4 class="kn-h4">💡 よく使われる工夫(家やアプリですぐ試せる)</h4><p class="kn-kunote">公的な目安ではなく、多くの家庭で試されている工夫です。合わなければ、無理に続けなくて大丈夫です。</p>' + lis(kt, 'k');
        if(ku.chui) h += '<h4 class="kn-h4">🛡 安全のために</h4>' + lis(ku.chui, 'r') + (ku.csrc ? srcs(ku.csrc).replace('出典:', '安全の注意の出典:') : '');
        if(ku.asobi) h += '<div class="kn-act"><button type="button" data-kn="asobi">🧸 遊び場さがしを開く</button></div>';
      }
    }
    if(s.soudan) h += '<h4 class="kn-h4">💬 こんなときは相談</h4>' + lis(s.soudan, 'c');
    if(s.tel) h += '<div class="kn-telrow">' + s.tel.map(telBtn).join('') + '</div>';
    var act = [];
    if(s.qq) act.push('<a class="btnlike" href="https://kodomo-qq.jp/" target="_blank" rel="noopener">🩺 こどもの救急で目安を見る</a>');
    if(s.az === 'byoji') act.push('<button type="button" class="primary" data-kn="az" data-v="byoji">🤒 病児保育を探す</button>');
    if(s.az === 'ichiji') act.push('<button type="button" class="primary" data-kn="az" data-v="ichiji">🧸 一時預かりを探す</button>');
    if(act.length) h += '<div class="kn-act">' + act.join('') + '</div>';
    if(ka) h += '<p class="kn-note">この画面は、公的機関などの目安を紹介するものです。病気を見分けたり、診断したりするものではありません。迷ったときは、ためらわずに相談・受診してください。</p>';
    else h += '<p class="kn-note">子どもによって合う方法はちがいます。うまくいかない日があっても大丈夫です。</p>';
    h += srcs(s.src) + '</section>';
    return h;
  }

  function gbtn(x){ return '<button type="button" data-kn="sc" data-v="' + x.id + '" class="' + x.cat + '" aria-pressed="' + (x.id === cur) + '"><i aria-hidden="true">' + x.ic + '</i><span>' + esc(x.t) + '</span></button>'; }
  function resHtml(){
    if(!q.trim()) return '';
    var L = list();
    return L.length ? '<p class="kn-hit"><b>' + L.length + '件</b>見つかりました(年齢・種類に関係なく出しています)</p><div class="kn-grid">' + L.map(gbtn).join('') + '</div>' : '<p class="kn-empty">「' + esc(q) + '」に合う場面がありませんでした。ほかのことばで試してください。</p>';
  }
  function render(){
    var s = cur ? sc(cur) : null;
    var h = '<div class="kn-top"><button type="button" data-kn="close">‹ もどる</button><b>子どものこんな時どうする</b></div><div class="kn-in">';
    h += '<section class="kn-card kn-hero"><b>困ったときの「まず、これ」</b><small>0歳から小学生まで、年齢と場面を選ぶと、試しやすいことと相談の目安が出ます。厚生労働省や消防庁などが公開している内容を、短くまとめています。</small><span class="kn-try">お試し版 ・ いまは全部見られます</span></section>';
    h += '<section class="kn-card kn-search"><h3>🔎 ことばでさがす</h3><div class="kn-q" style="margin:0"><input id="knQ" type="search" enterkeyhint="search" placeholder="例: 寝ない、お風呂、熱、電池" value="' + esc(q) + '"><button type="button" data-kn="qx">消す</button></div>'
      + '<div class="kn-chips">' + CHIPS.map(function(c){ return '<button type="button" data-kn="chip" data-v="' + esc(c) + '" aria-pressed="' + (q === c) + '">' + esc(c) + '</button>'; }).join('') + '</div>';
    h += '<div id="knRes">' + resHtml() + '</div></section>';
    h += '<section class="kn-card kn-sos"><h3>🚑 急ぎのとき</h3><details><summary>すぐ119番する目安(子ども) ▼</summary>' + '<ul>' + Q119.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '<li>そのほか、いつもとちがう、様子がおかしいと感じたとき</li></ul></details>'
      + '<div class="kn-telrow">' + telBtn('q8000') + telBtn('q7119') + '</div>' + srcs(['fd','k8']) + '</section>';
    h += '<section class="kn-card"><h3>👶 年齢と場面から選ぶ</h3><h4 class="kn-h4">① 子どもの年齢</h4><div class="kn-seg" role="group" aria-label="年齢">'
      + AGES.map(function(a){ return '<button type="button" data-kn="age" data-v="' + a[0] + '" aria-pressed="' + (st.age === a[0]) + '">' + a[1] + '<small>' + a[2] + '</small></button>'; }).join('') + '</div>'
      + '<h4 class="kn-h4">② どんなこと?</h4><div class="kn-cat" role="group" aria-label="種類">'
      + '<button type="button" data-kn="cat" data-v="ko" aria-pressed="' + (st.cat === 'ko') + '">😣 子育ての場面</button><button type="button" data-kn="cat" data-v="ka" aria-pressed="' + (st.cat === 'ka') + '">🩹 からだ・けが</button></div>';
    var L2 = SC.filter(function(x){ return x.cat === st.cat && x.ages.indexOf(st.age) >= 0; });
    h += L2.length ? '<div class="kn-grid">' + L2.map(gbtn).join('') + '</div>' : '<p class="kn-empty">この年齢の場面は、まだありません。</p>';
    h += '</section>';
    if(s) h += detail(s);
    else h += '<p class="kn-note" style="text-align:center">上のボタンから場面を選んでください。</p>';
    h += '</div>';
    view.innerHTML = h;
  }

  function open(id){ cur = id && sc(id) ? id : ''; if(cur){ var s = sc(cur); st.cat = s.cat; if(s.ages.indexOf(st.age) < 0) st.age = s.ages[0]; } render(); view.hidden = false; view.scrollTop = 0; document.documentElement.style.overflow = 'hidden'; if(cur) jump(); }
  function close(){ view.hidden = true; document.documentElement.style.overflow = ''; }
  function jump(){ setTimeout(function(){ var d = document.getElementById('knDet'); if(d) view.scrollTop = d.offsetTop - 60; }, 30); }
  function toAzuke(m){
    close();
    var b = document.createElement('button'); b.type = 'button'; b.dataset.go = 'account'; b.dataset.target = 'tabAzuke'; b.hidden = true; document.body.appendChild(b); b.click(); b.remove();
    setTimeout(function(){ var x = document.querySelector('[data-azm="' + m + '"]'); if(x) x.click(); }, 350);
  }
  window.HKKONNA = {open: open, close: close};
  window.addEventListener('popstate', function(){ if(!view.hidden) close(); });
  view.addEventListener('input', function(e){
    if(e.target.id !== 'knQ') return;
    q = e.target.value; var r = document.getElementById('knRes'); if(r) r.innerHTML = resHtml();
    [].forEach.call(view.querySelectorAll('[data-kn=chip]'), function(c){ c.setAttribute('aria-pressed', String(c.getAttribute('data-v') === q)); });
  });
  view.addEventListener('keydown', function(e){ if(e.target.id === 'knQ' && e.key === 'Enter'){ e.preventDefault(); e.target.blur(); } });
  view.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-kn]'); if(!b) return;
    var a = b.getAttribute('data-kn'), v = b.getAttribute('data-v');
    if(a === 'close'){ close(); return; }
    if(a === 'age'){ st.age = v; p(st); if(cur && sc(cur).ages.indexOf(v) < 0) cur = ''; render(); return; }
    if(a === 'cat'){ st.cat = v; p(st); if(cur && sc(cur).cat !== v) cur = ''; render(); return; }
    if(a === 'qx'){ q = ''; render(); var i = document.getElementById('knQ'); if(i) i.focus(); return; }
    if(a === 'chip'){ q = q === v ? '' : v; render(); return; }
    if(a === 'sc'){ cur = v; var s = sc(v); if(s.ages.indexOf(st.age) < 0){ st.age = s.ages[0]; } st.cat = s.cat; p(st); render(); jump(); return; }
    if(a === 'az'){ toAzuke(v); return; }
    if(a === 'asobi'){ close(); var ab = document.getElementById('abRm'); if(ab) ab.click(); }
  });

  /* 入口: トップの「そのほか」(遊び場さがしのすぐ下)と、下のメニュー(遊び場さがしと設定のあいだ) */
  function entry(){
    var r = document.querySelector('#uxHome .ux-roadmap');
    if(r && !document.getElementById('knRm')){
      var b = document.createElement('button'); b.type = 'button'; b.id = 'knRm'; b.className = 'rm-azuke rm-ninsho rm-konna';
      b.innerHTML = '<b aria-hidden="true">＋</b><em class="rm-ill" aria-hidden="true" style="font-style:normal;font-size:26px;display:grid;place-items:center">💡</em><span><strong>子どものこんな時どうする</strong><small>0歳〜小学生。夜泣き・イヤイヤ・熱・けがなど</small></span><span class="sp-pill">お試し</span><i aria-hidden="true">›</i>';
      b.addEventListener('click', function(e){ e.preventDefault(); e.stopPropagation(); open(); });
      var ab = document.getElementById('abRm');
      if(ab) ab.after(b); else r.appendChild(b);
    } else if(r){
      var me = document.getElementById('knRm'), ab2 = document.getElementById('abRm');
      if(me && ab2 && ab2.nextSibling !== me) ab2.after(me);
    }
    var nv = document.querySelector('.ux-nav');
    if(nv && !nv.querySelector('[data-navx=konna]')){
      var set = [].slice.call(nv.querySelectorAll('button[data-go=account]')).filter(function(x){ return !x.dataset.target; })[0];
      var n = document.createElement('button'); n.type = 'button'; n.setAttribute('data-navx', 'konna');
      n.innerHTML = '<span class="nv-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 00-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0012 3z"/></svg></span><span class="nv-lb">こんな時</span>';
      n.addEventListener('click', function(e){ e.preventDefault(); open(); });
      if(set) set.before(n); else nv.appendChild(n);
    }
  }
  var tm; new MutationObserver(function(){ clearTimeout(tm); tm = setTimeout(entry, 180); }).observe(document.body, {childList:true, subtree:true});
  entry(); setTimeout(entry, 1000);
  try{ var m = /[?&]konna=([a-z0-9]+)/.exec(location.search); if(m) setTimeout(function(){ open(m[1] === '1' ? '' : m[1]); }, 1100); }catch(e){}
})();
