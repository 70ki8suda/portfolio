# 記事のいいね、X共有、共有マーカー

記事ページの本文の下に、匿名のいいね、Xの投稿画面を開く共有リンク、管理者が付けて全読者に見える共有マーカーがある。どれもページの表示後に読み込むので、APIが止まっていても記事は読める。

## 保存先

Cloudflare D1 の `knowdes-interactions`（Workerのbinding名 `INTERACTIONS_DB`）。スキーマは `migrations/0001_article_interactions.sql`。

| テーブル | 内容 |
| --- | --- |
| `likes` | `(slug, reader_hash)` が主キー。`reader_hash` は読者Cookieの値のSHA-256で、Cookieの値そのものは保存しない |
| `markers` | 段落アンカー、開始・終了オフセット、引用文、前後32文字、作成時の記事hash。`(slug, anchor, start, end)` は一意 |
| `rate` | 書き込みの回数制限用。キーは「秘密のsalt＋IPアドレス＋分」のSHA-256で、IPアドレスは保存しない。期限切れの行は次の書き込みで消える |

migrationの適用（本番）:

```sh
npx wrangler d1 migrations apply knowdes-interactions --remote
```

## いいね

- `PUT /api/article/<slug>/like` に `{"liked": true|false}` を送る。望む状態を送る形なので、再読み込み、連打、複数タブ、再試行でも1件を超えない。
- 最初に `liked: true` を送ったとき、読者Cookie `__Host-kn_reader`（乱数、`Secure; HttpOnly; SameSite=Lax`、1年）を発行する。読み取りや取り消しだけではCookieを作らない。
- Cookieを消した場合や別のブラウザは、別の読者として数える。これ以上の識別はしない。
- 同じアドレスからの書き込みは1分に20回まで。

- 既知の境界：まだCookieのないブラウザで同じ記事を2つのタブで開き、ほぼ同時に最初のいいねを押すと、別々の識別子が発行されて2件になり、先の1件は取り消せない。読むだけの人にCookieを出さないことと引き換えの挙動である。

## X共有

`https://x.com/intent/post?text=<記事タイトル>&url=<正規URL>` へのリンクだけ。Xのスクリプトは読み込まない。

## 共有マーカー

- 管理者が `https://70ki8suda.com/admin/music/editor-session?next=/knowdes/<slug>` を開くと、Cloudflare Accessのログインのあと記事へ戻り、12時間の編集セッションが始まる。この経路は、すでにAccessで保護している `/admin/music` の配下に置いてあるので、Accessの設定は変えていない。
- Workerは `Cf-Access-Jwt-Assertion` の署名、issuer、audience、有効期間、固定のsubjectを検証する（音楽の管理画面と同じ `MUSIC_ACCESS_ISSUER` / `MUSIC_ACCESS_AUD` / `MUSIC_OWNER_SUB`）。合格したときだけ、編集セッションCookie `__Host-kn_editor`（HMAC署名、`Secure; HttpOnly; SameSite=Strict`）を発行する。
- 編集セッション中は、本文を選ぶと「マーカーを付ける」、共有マーカーをクリックすると「マーカーを外す」が出る。保存は即時で、再deployは要らない。
- マーカーは段落アンカー（段落テキストのhash）とオフセットで保存する。書き込み時にサーバーが現在の記事本文と照合し、引用文と前後の文脈が一致しなければ保存しない。本文を編集して段落が変わると、その段落のマーカーは表示されなくなる（別の場所へ移すことはしない）。編集セッション中は、配置できない件数が記事の下に出る。
- 表示はCSS Custom Highlight API（`::highlight(shared-markers)`）で行い、記事のDOMは変えない。コメントのハイライト、Reactが管理するノード、著者マーカーの `<mark>` に触れないためである。この APIがないブラウザでは共有マーカーは表示されない（コメントのハイライトと同じ扱い）。
- 照合に使う段落テキストは、ブラウザの `textContent` と同じ形（段落内の改行は1文字のまま）で、サーバーが記事のMarkdownから作る。アンカーの計算に使う空白を詰めたテキストとは別である。
- 1段落で選べるのは1,000字まで。日本語でも4KBのリクエスト上限に収まる長さにしてある。1記事200件まで。
- 「マーカーを付ける」は選択範囲の下に出る（コメントのアイコンは上）。「マーカーを外す」はEscape、ほかの場所のクリック、大きなスクロールで閉じる。
- 編集セッションは記事の下の「編集を終了」で終わる。セッションは署名だけで確かめるので、Cookieが漏れた疑いがあるときは `INTERACTIONS_SESSION_KEY` を入れ替えると、発行済みのセッションがすべて無効になる。
- frontmatterやMarkdownの `==著者マーカー==` とは別物。こちらはD1にあり、記事ファイルもgraphの生成物も変えない。

## Workerの設定

| 名前 | 種類 | 内容 |
| --- | --- | --- |
| `INTERACTIONS_DB` | D1 binding | 上のデータベース |
| `INTERACTIONS_SESSION_KEY` | secret | 編集セッションの署名鍵。32文字以上の乱数 |
| `INTERACTIONS_RATE_SALT` | secret | 回数制限のキーに混ぜる乱数 |

どれかが欠けているとAPIは503を返し、ページ側は件数を「—」と表示する。

secretの設定（値を画面に出さない）:

```sh
openssl rand -base64 48 | tr -d '\n' | npx wrangler secret put INTERACTIONS_SESSION_KEY
openssl rand -base64 48 | tr -d '\n' | npx wrangler secret put INTERACTIONS_RATE_SALT
```

## 開発サーバー

`npm run dev` ではD1もAccessも使わず、メモリ上の保存と仮の鍵で動く。`INTERACTIONS_FIXTURE_ADMIN=1` を付けて起動したときだけ、`/admin/music/editor-session` がローカルの編集者として通る。この分岐は本番ビルドには含まれない。

テスト: `npx vitest run src/interactions`、`tests/article-interactions.spec.ts`（`INTERACTIONS_FIXTURE_ADMIN=1` の開発サーバーが必要）。
