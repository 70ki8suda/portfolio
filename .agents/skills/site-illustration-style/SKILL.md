---
name: site-illustration-style
description: 70ki8suda.com向けのイラストを生成・編集するときに、ユーザー承認済みの明るい絵画的な質感を適用する。記事本文や一般のUI実装には適用しない。
---

# サイトのイラスト表現

2026-11-29にユーザーが承認した画風。最新の個別指定を優先する。
生成時は利用可能な画像生成ツールを使い、以下の基準と参照画像を渡す。

## 基準画像

[承認済みの明るさ・筆致](references/approved-painterly-light.png)。被写体をコピーするためではなく、色・光・絵具の質感の参照に使う。
この参照にある室内の大木と自然の川は、その後ユーザーが修正を希望した旧構成。室内では現実的な鉢植えと、独立した防水水盤・循環設備のある人工滝に置き換える。

## 共通の画風

- シネマティックで半写実的なアニメイラスト。輪郭線で囲むより、重なる色の面で形を作る。
- 不透明な絵具の層、ドライブラシ、かすれ、不均一な筆跡、細かな粒子。同じ色面にも色相の揺らぎを残す。
- 描き込む箇所と省略する箇所、鋭い境界と溶ける境界を混在させる。全領域を均等に精密化しない。
- 彩度は控えめ。アイボリー、青灰色、アッシュグリーン、砂色、淡いラベンダー、木の茶色。朱色は少量のアクセント。
- 明るい柔らかな昼光、暖かい中間色、色味のある影。暗い灰色の膜や廃墟感を避け、穏やかで希望のある生活を感じさせる。
- マットな素材と抑制されたハイライト。過剰な光沢、プラスチック感、滑らかなエアブラシ、人工的な縁の発光、均一な線画、過密な装飾を避ける。
- 特定の現役作家名を模倣指示として使わず、上記の視覚的特徴で指定する。

## 未来像を描く場合

無機質で合理的な白い構造・半導体工場的な精密設備と、有機的で不規則な生命の形を共存させる。植物・動物を小分けのケージに閉じ込めない。人は普段着。室内の植物は大きさ・鉢・採光・動線が現実的な観葉植物にする。工場、都市、個人の部屋の要素を無関係な記事画像へ強制しない。

## 再利用する英語プロンプト

以下に対象・構図・今回の変更点を付け加える。

> A cinematic, semi-realistic anime illustration with rich tactile painterly textures: opaque layered pigments, dry-brush strokes, subtle scumbling, irregular brush marks and fine surface grain. Build forms through overlapping color masses rather than clean outlines. Complex chromatic variations within patches; a mixture of sharp and lost edges, selective detail and deliberately unfinished areas. Muted ivory, cool blue-grey, ash green, dusty beige and faded lavender, with restrained warm accents. Bright soft daytime light, warm luminous midtones and airy colored shadows. Matte materials and restrained highlights. Quiet, welcoming and hopeful, never gloomy or abandoned. Preserve breathing room and a deliberate visual hierarchy. Avoid glossy CGI, excessive saturation, plastic surfaces, smooth airbrushed gradients, artificial rim lighting, uniform outlines and uniformly dense detail.

## 仕上がりの確認

出力を見て、明るさと筆致の両立、被写体の指定、素材の区別、室内設備の現実性を確認する。参照画像や以前の版を上書きしない。画像生成だけの依頼をサイト掲載・公開の承認とみなさない。
