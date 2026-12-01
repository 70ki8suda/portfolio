# ブログの一覧カテゴリー

記事の一覧上の分類は任意のfrontmatter `category` で指定する。話題タグ（`tags`）や段落グラフの概念タグ、graph編集分類とは別の情報。

| category | 一覧表示 | URL |
| --- | --- | --- |
| `future-research` | 社会哲学・未来構想 | `/knowdes` |
| `current-economy` | 時事経済 | `/knowdes?category=current-economy` |
| `engineering` | エンジニアリング | `/knowdes?category=engineering` |
| `strategy-and-decisions` | 戦略と意思決定 | `/knowdes?category=strategy-and-decisions` |
| `self-development` | 自己啓発 | `/knowdes?category=self-development` |
| `buddhism` | 仏教 | `/knowdes?category=buddhism` |

「社会哲学・未来構想」は既定の一覧で、未来社会の制度・労働・分配・共同体・暮らしの構想を扱う。「仏教」は、仏教の教えや典籍の読解、心の実践を扱う。未来社会の構想に直接つながらない仏教の記事はここに置く。一覧のカテゴリーと段落グラフへの参加は別々に決める（[段落グラフ](paragraph-graph.md)）。

「戦略と意思決定」は、株の売買、麻雀、ポーカーのように、不確かな状況で情報と相手を読み、リスクを考えて選ぶ営みを扱う。

「自己啓発」は、個人の習慣、学び方、関心の生かし方、人との関わり方など、自分の暮らしと仕事をどう組み立てるかを扱う。

新しい技術記事の下書き例:

```yaml
category: engineering
draft: true
graph: false
```

`category`未指定の記事は従来の所属を維持する。graph-editorialのcategoryが`current-affairs`なら時事経済、それ以外は社会哲学・未来構想。明示した一覧カテゴリーはこの互換処理より優先する。既存記事をタグ・単語・日時だけで再分類しない。

一覧は時事経済のみ公開日を表示し、それ以外のカテゴリーでは省略する。詳細は時事経済が公開日、ほかは記録された`updatedAt`のみを表示する。更新日がなければ公開日を更新日と偽って表示しない。SEOの公開日・更新日は別々に保持する。

カテゴリー指定でgraph参加を決めない。下書きはどのカテゴリーでも非公開で、公開前には[通常の本文分類と鮮度更新](paragraph-graph.md)を実行する。技術記事にも長期的な概念探究があれば本文に基づいて適格性を判断し、カテゴリー全体を一括除外しない。

`tag`と`category`は併用でき、旧タグURLの互換は維持する。分類変更が必要なときは本文・記事目的に基づき、分類metadataを明示して変更する。
