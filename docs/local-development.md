# ローカル開発・確認

サイト管理者向けの作業手順。公開・Cloudflareの構成と復旧は [deployment.md](deployment.md)、認証設定は [記事インタラクション](article-interactions.md) と [Spotify](spotify-music.md) を参照する。

Node.js 22.13.0以上を使用する。

```sh
npm ci
npm run dev
```

開発サーバーは通常 `http://127.0.0.1:5173`。実際のポートは起動ログで確認する。

```sh
npm run typecheck
npm run test:unit
npm run build
npm run preview
```

`build` はグラフ更新も実行する。AI判断を求めるrequestが出た場合は [グラフ運用](content/paragraph-graph.md) に従い、生成差分を確認する。previewはビルド済みのWorkersアプリを確認するために使う。

```sh
npx playwright install chromium
npm run test:e2e
```

変更に関係するテストだけを選んでもよい。`PLAYWRIGHT_PORT` でテスト用ポートを指定できる。WebGLの重い試験やビルドを同じマシンで重複起動しない。ブラウザのエミュレーションで通っても実機GPUの検証済みとはしない。

下書き確認は `BLOG_DRAFTS=1 npm run dev`。テスト記事は `tests/fixtures/posts/` に置き、`BLOG_FIXTURES=1` の開発環境でのみ使う。どちらも本番へ含めない。

## 公開情報とローカル情報

- `docs/`：構成、変数名、値を含まない設定手順、復旧手順をGit管理する。
- `.local-private/`：個人用メモや旧文書の退避先。Git管理対象外で、`public/` に置かない。自動バックアップではないため、必要な保管は別途行う。
- `.dev.vars` / `.env*`：ローカル設定用。Git管理対象外。秘密値の保管はパスワード管理ツールを優先し、本番へはWrangler secretsで設定する。
- トークン、Client secret、秘密鍵、Cookie、認証コードを文書・チャット・テストログに保存しない。稼働中の本番secretをバックアップ目的で取得しない。

`.gitignore` は既に追跡されているファイルや過去のcommitを消さない。公開済みの秘密値が見つかった場合は失効・再発行を先に行い、追跡解除と履歴の扱いを別途判断する。
