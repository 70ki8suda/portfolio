# Spotify 音楽グラフ

`/knowdes?media=music` は所有者がSpotify接続後に聴いて蓄積された直近180日以内の音楽メタデータを、アーティスト／アルバム／曲の粒度を選んで表示する（既定はアーティスト）。記事グラフとは別schemaで、Spotifyに記載された収録とクレジットの関係だけを線にする。聴いた順や曲調の近さから線を作らない。AI分析、再生回数・人気度等の派生統計、音楽再生は行わない。

操作は記事グラフに合わせてある。「音楽グラフを操作」を押すまでは地図は触れず、押すとパン・ピンチ・ホイール拡縮、「−」「＋」「全体」、背景クリックでの選択解除が使える。「ページ操作へ」かEscapeで戻る。粒度の切り替え（アーティスト／アルバム／曲）は地図の上にあり、地図に入らなくても押せる。一覧から選ぶボタンと詳細ポップアップの内容は従来どおり。

トップページ `/` にも同じ部品（`src/music/HomeMusic.tsx` が `MusicGraph` を再利用）を記事グラフの下に置く。画面の近くへ来るまで取得も描画もせず、離れると外す。「グラフを操作」を押すまではホイール・一本指の縦スクロールはページのもの。トップは見出し「衆妙音 — Recently Listening To」、粒度の切り替え、地図だけにしてあり、説明文・一覧ボタン・音楽ページへのリンクは置かない（上限で切り捨てた時だけ件数を一行出す）。Spotifyロゴ（幅70px以上）とデータ説明へのリンクは地図の右上隅に常時出す。公開範囲と詳細ポップアップは `/knowdes?media=music` と同じ。

## 接続前の設定

1. 所有者がSpotify Developer Dashboardでログインし、Premium要件と開発用アプリ作成可否を確認する。2026年Development Modeの新規制限は開発者あたり1 Client ID、利用者5人。別用途アプリを勝手に転用しない。
2. 専用アプリのWeb APIを選択。redirect URIは `https://70ki8suda.com/admin/music/callback` と完全一致。PKCEを使い、client secretは不要。scopeは `user-read-recently-played` だけ。
3. Cloudflare Accessで `/admin/music` とその配下を所有者だけに許可する。Worker自身も署名、issuer、audience、有効期間、固定owner subjectを検証する。アクセスできた最初の人を所有者にしない。
4. Cloudflare Configuration RuleのDisable RUMを `(http.request.uri.path eq "/admin/music" or starts_with(http.request.uri.path, "/admin/music/"))` に設定し、実配信にbeaconがないことを確認する。既存EU除外・QA除外は維持。
5. Worker設定 `SPOTIFY_CLIENT_ID`, `MUSIC_ORIGIN=https://70ki8suda.com`, `MUSIC_ACCESS_ISSUER`, `MUSIC_ACCESS_AUD`, `MUSIC_OWNER_SUB` を用意する。`MUSIC_TOKEN_KEY` は暗号学的乱数32bytesをbase64urlで生成し、Wrangler secretへ標準入力で渡す。値をチャット・repo・ログに出さない。RUM除外確認後だけ `MUSIC_ADMIN_PRIVACY_READY=1`。
6. 所有者が管理ページで公開範囲に同意しSpotifyへ接続する。一般閲覧者には接続変更権限がない。未設定時はfail closed。実ログイン・許可は本人操作。

## 保存と更新

SQLite Durable Object `MusicStore` 一つが暗号化トークン、OAuth一時状態、蓄積した音楽メタデータを保存する。

### 蓄積（`MusicState.library`、非公開）

- 対象は接続後に確認できた再生と、接続時点でSpotifyが返す直近の再生。再接続・切断・停止系の失敗では蓄積を消す。
- 同期は1時間ごと、1回の同期は最大4リクエスト（`SYNC_PAGES`）。`recently-played?limit=50` の最新ページを読み、応答の `cursors.before` で古いページへ進む。接続ごとに一度だけ（`backfilled` が立つまで）、ページが満杯でなくても古いカーソルが返る限り、空のページかカーソルなしになるまで上限内で遡る。それ以後は、前回取り込んだ最新再生（`cursor`）より新しい再生がまだ残っていそうな場合だけ遡る。429はその同期を失敗として扱い、Retry-Afterを守る。
- 公式リファレンスが定めるのは `limit` の最大50と `before`／`after` カーソルだけで、何件・何日前まで返すかは書かれていない。実際に返る範囲は同期ごとの件数（下記）で測るもので、全履歴も180日分の遡及も保証しない。短時間に多く聴いた分、同期が止まっていた間の分は欠けることがある。
- 直近の同期の件数だけ（リクエスト数、各ページの件数、表示できる再生数、別々の曲数、新規分、保存中の曲数、返ってきた再生のうち24時間以内・7日以内の件数、さらに古いカーソルの有無）を `stats` に残し、Workerログ `music_sync` と所有者専用の管理画面に出す。曲名・ID・時刻は含めない。
- 曲ごとに1件へまとめる。保存するのは公開用に許可した項目（名前、URL、ジャケットURL、アルバムのクレジットと曲のクレジット）と、最後に聴いた時刻 `seen`（非公開。並べ替え・期限・期間絞り込みにだけ使う）。再生回数は数えない。
- 同じ曲を聴き直すと、その時点でSpotifyが返した内容に置き換える。個別の再取得APIは使っていないので、聴き直さない曲のメタデータは最後に聴いた時点のまま。その古さの上限が保持期間になる。
- 保持は「最後に聴いてから180日」（`RETENTION_DAYS`）かつ最大240曲（`LIBRARY_TRACKS`）。超えた曲と、参照されなくなったアルバム・アーティストは同期のたびに削除する。180日はこのサイトの運用値で、Spotify規約が定める数値でも、規約適合を保証する値でもない。規約（Developer Terms Section IV「古いデータを削除する」「無期限に保存しない」、Section V・Developer Policy I「必要な期間だけ保存し、切断時に削除する」）に沿わせるための上限として置いている。短くする場合は定数を変える。

### アーティスト写真

- 出所は `GET /v1/artists/{id}` の `images` だけ（先頭＝最も幅の広いもの）。アルバムのジャケットをアーティストの画像として使わない。`recently-played` の応答にはアーティスト画像が無いので、別に問い合わせる。scope は `user-read-recently-played` のまま、再接続も不要。
- Development Mode ではまとめ取り `GET /artists?ids=` が削除されているため、1人につき1リクエスト。履歴の保存が終わった後に、1回の同期で最大5件（`PHOTO_BATCH`）。未取得のアーティストを新しく聴いた順に、次に答えが7日（`PHOTO_REFRESH_DAYS`）より古いものを古い順に選ぶ。
- 保存するのは `artists[id].photo = { url?, at }`。画像ファイルは保存しない。`photo` が無い＝未取得、`url` が無い＝問い合わせ済みで画像なし（画像なし・404・想定外の応答はこれにして、更新期限まで聞き直さない）。答えが30日（`PHOTO_DAYS`）より古い写真は表示せず、同期のたびに削除する。同じアーティストを聴き直して名前を置き換えても写真は残す。
- 7日・30日はこのサイトの運用値。Developer Terms Section IV は「メタデータとカバーアートの一時的なキャッシュ」「最新のデータを表示し古いデータを削除する」「無期限に保存しない」と定めるが日数は示していないので、規約が保証する値ではない。
- 写真の問い合わせが失敗しても、その同期で保存した履歴と表示状態は変えない。その回の残りは打ち切り、次に試せる時刻 `photoRetry` を決める: 429 は Retry-After の時刻（アプリ全体への制限なので次の履歴同期もそこまで待つ）、解釈できない429と403は30日、それ以外は1時間・2時間・4時間…（上限24時間）。401 は次の同期でトークンを更新してやり直す。`photoRetry` と失敗回数は個人データではなく、再接続しても引き継ぐ。
- 答えを書き込むときに接続の世代（`epoch`、`credentialVersion`）を照合し、切断・再認可の後に届いた答えは捨てる。剪定で消えたアーティストは答えで復活させない。切断すると蓄積ごと消える。
- 公開APIでは、アーティストのノードに `image` が付くことがある（写真があり、30日以内に確かめたものだけ）。閲覧やクリックから Spotify への問い合わせは起きない。
- 画面はアーティストのポップアップにだけ出す。元の縦横比のまま（最大260px、切り抜かない、角丸4px）、Spotifyの該当アーティストへのリンク付き。写真が無い、または読み込みに失敗したときは、その場所に何も出さない。
- 同期ごとの件数（問い合わせ数、画像あり、これから問い合わせる数、失敗の有無）を `stats.photos` に残し、ログと管理画面に出す。名前・ID・URLは含めない。

### 表示（公開API）

- `/api/music?view=artist|album|track`（既定・不正値は `artist`）。期間は常に保持期間の全体（180日）で、期間の切り替えはない。
  - `artist`: アーティストだけ、最大96（`DISPLAY_ARTISTS`）。線は「同じ曲、または同じアルバムに一緒にクレジットされている」組だけ。該当がなければ線なしで単独に置く。
  - `album`: アルバム最大60（`DISPLAY_ALBUMS`）と、そのクレジットアーティスト。線はアルバム→クレジットアーティスト。
  - `track`: 曲最大36（`DISPLAY_TRACKS`）と、そのアルバム、アーティスト。線は曲→収録アルバム、アルバム→クレジットアーティスト、アルバムにクレジットのない参加アーティストは曲→アーティスト。
- どの粒度も新しく聴いたものを優先し、応答の `total` にその粒度の全件数を入れる。画面は「N件のうち、新しく聴いたM件を表示」と書くので、上限で黙って切り捨てない。
- 応答は allowlist schema のみ、`no-store`。画像はアルバム・曲のジャケットと、アーティスト自身の写真（上記）だけ。`seen`、再生回数、カーソルは出さない。ノードはID順に並べ、聴いた順序も出さない。180日以内に聴いたこと自体と、粒度ごとの件数は分かる。
- 閲覧からSpotify同期は起動しない。最後に同期が成功してから24時間を超えたら、蓄積があっても表示しない（古い内容を最新として見せない）。
- 一時的な失敗では蓄積は残し、表示だけ止める。次に同期が成功すれば再表示する。

更新は原則1時間。alarmは外部通信の前に次回予約を保存し、切断・再認可後に旧通信結果が戻っても世代照合で破棄する。失敗時は古い表示を隠す。正常な0件、未設定、切断、更新中、再認可待ち、429、通信不正を分ける。429はRetry-Afterを守り、解釈不能・過大値では同期を停止する。token失効は無限再試行しない。

管理画面の切断はalarm・有効認証情報・一時認可・蓄積した履歴（`library`、`cursor`）・公開メタデータを消す。再認可でもquota待ちを回避しないため非個人のcooldownは保持する。Spotifyの許可自体の取消しは本人のSpotifyアプリ管理で行う。

CloudflareのSQLite復旧コピーは最大30日残る場合がある。即時物理消去と称さない。MusicStoreを過去へ復元してはならない。災害復旧は新しい空のオブジェクト/暗号鍵・停止状態から開始し、本人の新規OAuthを必要とする。

## 開発・検証

`MUSIC_GRAPH_PREVIEW=1 npm run dev` の明示的なローカルserveだけで合成データを使用する。127.0.0.1の `/api/music` に限定し、production build/previewには合成レスポンスを入れない。`tests/music-graph.spec.ts` も同環境変数で実行する。通常起動の未接続状態を偽の音楽で置き換えない。

実Spotifyの曲名、画像、履歴をAIモデル・レビュー用スクリーンショットへ渡さない。UI検証は合成データ、実接続検証は所有者本人のブラウザと、内容を出さないschema/状態/リンク形式の機械検査に分ける。実機でなければemulationと記録する。本番QAは初回requestから `X-Site-QA: 1`（詳細は [Web Analytics](web-analytics.md)）。

公式ロゴ `public/spotify-logo.svg` はSpotifyの[配布デザイン素材](https://developer.spotify.com/documentation/design)の黒いフルロゴを無加工で使用。アートはトリミングせず、名称とSpotifyへのリンクを維持する。

参照: [Recently Played](https://developer.spotify.com/documentation/web-api/reference/get-recently-played)、[Policy](https://developer.spotify.com/policy)、[2026 migration](https://developer.spotify.com/documentation/web-api/tutorials/february-2026-migration-guide)、[PKCE](https://developer.spotify.com/documentation/web-api/tutorials/code-pkce-flow)、[Quota modes](https://developer.spotify.com/documentation/web-api/concepts/quota-modes)。公開前に現行要件とDashboardで利用可否を再確認する。

### 停止と障害時の運用

設定フラグを外すだけでは、既に予約したDO alarmの停止にはならない。通常停止は設定が有効なうちに管理画面で切断し、公開状態がdisconnectedになったことを確認してから設定を外す。設定破損で管理画面が使えない場合は、所有者認証を復旧して切断するまで「同期停止済み」と報告しない。

解釈不能・30日超のRetry-Afterで永続停止した場合、通常の再接続では解除しない。Spotifyの制限状態と指示を所有者が確認し、待機期限が不明なら再試行しない。根拠ある再開指示を受けた場合のみ、旧DOを復元せず新しい停止状態のstore identityで再構成し、旧store切断の確認後に新しいOAuthを行う。制限回避のためにstoreを切り替えてはならない。
