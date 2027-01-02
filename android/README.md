# ストア版(Google Play)とグーグルの課金 ※ 試し版

ブランチ `simple-play-billing` の試し用です。本番(main)には、まだ入れていません。

## できているもの
| ファイル | 中身 |
|---|---|
| `simple/playstore.js` | ストア版のときだけ、グーグルの支払い画面で買う・購入を復元する。Stripeの購入ボタンと「Stripe」の案内を出さない |
| `simple/features.js` | ストア版のときだけ、購入ボタンをグーグル用に置きかえる(ウェブ版はそのまま) |
| `worker/index-play.js` | 今のWorker(`worker/index.js`)に、Google Playの購入を確かめる部分を足したもの。Stripeの動きは同じ |
| `tools/test_worker_play.mjs` | にせのグーグルで、上のWorkerを確かめるテスト |
| `simple/manifest.webmanifest`・`simple/play.html`・`simple/assets/icon-*.png` | アプリの名前・アイコン(アイコンは仮) |
| `android/twa-manifest.json` | Androidの包み(Bubblewrap)の設定。グーグルの課金(playBilling)を有効にしてある |
| `android/assetlinks.json` | ドメインとアプリを結びつけるファイルのひな形 |

### しくみ
1. ストア版は `hoikatsu.html?src=play` で開く。このときだけストア版になる(ウェブ版は何も変わらない)
2. 「購入する」→ グーグルの支払い画面(Digital Goods API + Payment Request)
3. 買えたら、アプリが購入トークンを Worker の `/play/claim` に送る
4. Worker が Google Play Developer API で確かめ、「受け取りました」(acknowledge)を送り、いつもの**購入コード**を返す
   → 夫婦の部屋(相手は無料)・メールのお知らせは、Stripeで買った人と同じように使える
5. 更新・解約は、Workerがときどきグーグルに聞き直して反映する(6時間ごと。期限の2日前からは30分ごと)
6. 解約ボタンは、Google Playの「定期購入」の画面を開く
7. ウェブ(Stripe)で買った購入コードも、ストア版に入れれば使える。ただしストア版からStripeの解約画面は開かない

ブラウザで見た目だけ試すときは `hoikatsu.html?playtest=1`(本番に入れたあとで使える。実際には買えない)。

### まだ試せていないこと
- Google Playの開発者アカウントがまだないので、**本物のグーグルの支払い画面での購入は、まだ一度も試していない**。
  Workerは、グーグルの答えをまねたテストで確かめただけ。
- アプリ(Androidの包み)は、まだ作っていない(署名の鍵はひろさんのパソコンで作って保管するため)。

---

## ひろさんがやる手順(Play Console)

### 1. 登録(1回だけ)
1. Play Console(play.google.com/console)で、個人の開発者アカウントを登録(25ドル、本人確認)
2. 「設定」→「お支払いプロフィール」で、売上の受取口座を登録(これがないと有料の商品を作れない)

### 2. アプリを作る
1. 「アプリを作成」: 名前「保活アプリ」、言語 日本語、「アプリ」「無料」(アプリ自体は無料で、中で定期購入を売る)
2. パソコンで Androidの包みを作る(Bubblewrap。Node.jsが要る。JavaやAndroidの道具は自動で入る)
   ```
   npm i -g @bubblewrap/cli
   mkdir hoikatsu-android && cd hoikatsu-android
   bubblewrap init --manifest=https://ponta04151207-eng.github.io/hoikatsu-app/simple/manifest.webmanifest
   ```
   - パッケージ名は `com.harikea.hoikatsu`(あとから変えられないので、変えるなら最初に。変えたら `simple/playstore.js` の `PKG` も同じにする)
   - 途中で「署名の鍵(keystore)」とパスワードを作る。**鍵とパスワードはなくさない・人に渡さない**(なくすと更新できない)
   - できた `twa-manifest.json` を、このフォルダの `android/twa-manifest.json` と同じ中身にする(とくに `"features": { "playBilling": { "enabled": true } }`)
   ```
   bubblewrap update
   bubblewrap build
   ```
   → `app-release-bundle.aab` ができる
3. 「テスト」→「内部テスト」に `.aab` をアップロード(内部テストは12人×14日のルールなし。課金の試しはここでできる)

### 3. ドメインとアプリを結びつける(assetlinks)
1. Play Console「テストとリリース」→「設定」→「アプリの完全性」→「アプリの署名」の **SHA-256 証明書のフィンガープリント** をコピー
2. `android/assetlinks.json` の「ここに…」を、そのSHA-256に置きかえる
3. GitHubに新しいリポジトリ `ponta04151207-eng.github.io` を作り、`.well-known/assetlinks.json` と空の `.nojekyll` を置いて、GitHub Pagesを有効にする
   (今のアプリは `…github.io/hoikatsu-app/` の下なので、一番上に置くための別リポジトリが要る。ここはClaudeに頼めばやります)
   → これができていないと、アプリの上にアドレスバーが出て、グーグルの課金も動かない

### 4. 定期購入の商品を作る
「収益化」→「商品」→「定期購入」→「定期購入を作成」。**商品IDはあとから変えられない**ので、この通りに。
| 商品ID | 名前 | 基本プラン | 期間 | 価格 |
|---|---|---|---|---|
| `hoikatsu_monthly` | 毎月プラン | 自動更新 | 1か月 | ¥490 |
| `hoikatsu_6months` | 6ヶ月プラン | 自動更新 | 6か月 | ¥2,450 |
基本プランを作ったら「有効にする」を押す。

### 5. Workerがグーグルに聞けるようにする(サービスアカウント)
1. Google Cloud(console.cloud.google.com)でプロジェクトを作り、「Google Play Android Developer API」を有効にする
2. 「IAMと管理」→「サービスアカウント」→ 作成 →「鍵」→「鍵を追加」→ JSON。ファイルが1つ落ちてくる(**チャットには貼らない**)
3. Play Console「ユーザーと権限」→「新しいユーザーを招待」→ サービスアカウントのメール(…@…iam.gserviceaccount.com)
   → アプリ「保活アプリ」に「財務データの表示」「注文と定期購入の管理」の権限
   (反映まで最大1日ほどかかることがある)
4. Cloudflare の Worker(hoikatsu-api)に貼る(ひろさんのOKのあと)
   - コード: `worker/index-play.js` の中身を貼って「デプロイ」(Stripeの動きは今と同じ)
   - 「変数とシークレット」: `GP_PACKAGE` = `com.harikea.hoikatsu`(テキスト)、`GP_SA_KEY` = JSONファイルの中身まるごと(**シークレット**)
5. (なくてもよい)解約をすぐ反映したいとき: Google Cloudの Pub/Sub でトピックを作り、Play Console「収益化の設定」→「リアルタイム デベロッパー通知」にトピックを入れる。
   トピックに push サブスクリプションを作り、URLは `Workerのアドレス/play/rtdn?key=合言葉`、Workerに `GP_RTDN_KEY` = 同じ合言葉(シークレット)

### 6. お金をかけずに買う試し
1. Play Console「設定」→「ライセンス テスト」に、自分のGmailを入れる(テスト購入は請求されない。毎月プランは5分ごとに更新される早回し)
2. 内部テストのテスターに自分を入れ、テスト用のリンクからアプリを入れる
3. アプリの「課金でできること」→ プランを選んで「このプランで始める」→ グーグルの画面で買う
4. 購入コードが出て、有料の機能が開けば成功。Play Consoleの「注文管理」にテスト注文が出る
5. Google Playの「定期購入」から解約 → しばらくしてアプリで「解約ずみ」になるか見る

### 7. 出す前にやること
- 利用規約・プライバシー・特定商取引法の表記に、「アプリ版はGoogle Playで支払う」を書き足す(今はStripeだけ)
- データセーフティ、コンテンツのレーティング、プライバシーポリシーのURL、ストアの説明・画面写真
- クローズドテスト(12人以上が14日続けて参加)→「製品版へのアクセスを申請」
- アイコンは仮なので、ちゃんとしたものに差しかえる
