# 70ki8suda.com

[**70ki8suda.com →**](https://70ki8suda.com/)

**Where spirit meets technology.**

自然とテクノロジー、思索と日々の暮らしが交わる場所。ソーラーパンク的な未来の風景を描きながら、AIと一緒に問いを深め、そのつながりを育てています。

## サイトの中にあるもの

- **KNo(w)des — Knowledge + Nodes**：社会哲学・未来構想を中心に、経済、エンジニアリング、仏教、生き方、戦略と意思決定を考える[記事](https://70ki8suda.com/knowdes)。主要な主張の関連をグラフでたどり、記事の中から別の記事の該当箇所へ移れます。
- **衆妙音 — Recently Listening To**：Spotifyで聴いた音楽を、アーティスト・アルバム・曲のつながりとして眺めるグラフ。
- **夢と行動基準・カードデッキ**：望む暮らしを言葉にし、日々の行動へつなげるカード。
- **済生利民 — 未来の風景**：植物工場、田園都市、暮らしのイラストを集めたギャラリー。
- **動く風景**：WebGLによる植物工場のメインビジュアル、背景をクリックすると咲く花畑、ページ遷移の演出。

## つくり方

React・TypeScript・TanStack Startで構成し、StyleXでスタイルを管理しています。Cloudflare WorkersがSSRと静的アセットを配信します。

記事は `content/posts/` のMarkdownで管理し、正規URLは `/knowdes/<slug>`。旧 `/blog` は対応するURLへリダイレクトします。カテゴリーとグラフへの参加は別々に管理し、グラフは社会哲学・未来の社会構想に接続する記事を中心にしています。

記事には引用コメント、Xへの共有、匿名のいいねがあります。管理者はフッターからGitHubでログインし、本文を選んで全読者に共有されるマーカーを付けられます。いいねと共有マーカーはCloudflare D1、音楽の保存はDurable Objectsを使います。

## 保守の入口

実行コマンドの正本は [package.json](package.json)、Cloudflareの構成は [wrangler.jsonc](wrangler.jsonc) です。Node.jsは22.13.0以上を使用します。

| 対象 | ドキュメント |
| --- | --- |
| ローカル開発・非公開情報の置き場所 | [管理者向け開発手順](docs/local-development.md) |
| ビルド・公開・復旧 | [Cloudflareへの公開](docs/deployment.md) |
| 記事のカテゴリー | [カテゴリーの方針](docs/content/blog-categories.md) |
| 関連グラフ・記事更新時の処理 | [グラフ運用](docs/content/paragraph-graph.md) |
| 一覧に出さない補足記事 | [サブ記事](docs/content/subarticles.md) |
| 引用コメント | [GitHubコメント](docs/content/github-comments.md) |
| 管理者認証・共有マーカー・いいね | [記事インタラクション](docs/article-interactions.md) |
| Spotify接続・履歴の保持 | [音楽グラフ](docs/spotify-music.md) |
| アクセス計測・動作確認の除外 | [Web Analytics](docs/web-analytics.md) |

記事の執筆は [日本語執筆スキル](.agents/skills/blog-japanese-writing/SKILL.md)、イラストは [承認済みの表現方針](.agents/skills/site-illustration-style/SKILL.md) を参照します。AIとの共同作業は [Orcaの担当分担](.agents/skills/orca-model-routing/SKILL.md) にまとめています。

変更した箇所に応じて単体テスト、型検査、ブラウザ確認を選びます。ビルドはグラフ更新も含むため、記事や分類を変えた場合は生成物まで確認してから公開します。認証情報、個人データ、生成されたテスト出力はコミットしません。
