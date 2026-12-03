# 暮らしのアルカナ（/life-cards/）

78枚（大アルカナ22・小アルカナ4組×14）と「今日の三枚」の静的ページ。日本語 `/life-cards/`、英語 `/en/life-cards/`。

## データと生成

- `content/life-cards/deck.json`: カード本文・位置文・連結文・関係文（日英）。正本は Fable の制作物（`build_deck.py` で検証・生成）で、ここでは書き換えない。直すときは Fable 側で再生成し、sha256 を確かめて差し替える。
- `content/life-cards/glyphs.json`: 線画（大アルカナは個別、小アルカナは持ち物×段＋小道具、人物札）。
- `content/life-cards/legacy-glyphs.json`: 元の16枚の手描き線画（`legacyId` ごと）。元の16枚はこの絵のまま。
- `content/life-cards/roadmap.json`: 「月と年の道すじ」の本文。カードは番号でなく `data-legacy`（legacyId）と札名で指す。
- `scripts/life-cards/reading.js`: 日付＋端末の種から重複のない三枚を決める処理と、統合リーディング `compose`（`build_deck.py` の `compose()` と同じ結果）。
- `scripts/life-cards/page.js` / `page.css`: ページの動きと見た目。

`npm run life-cards:build` が `public/life-cards/index.html` と `public/en/life-cards/index.html` を生成する（各言語のデータだけを埋め込み、読み込み後に追加の通信はない）。`--check` は生成物が最新かだけを見る。`src/lifeCards/deck.test.ts` も同じ検査をする。

`deck.json` を差し替えたら、`src/lifeCards/__fixtures__/compose-reference.json` を Fable の `build_deck.py` の `compose()` で作り直す（`reading.test.ts` が JS と Python の一致を確かめる）。元の16枚の文面は `src/lifeCards/__fixtures__/legacy-16.json` に固定してあり、変わればテストが止まる。

## 今日の三枚

- 端末のローカル日付（`YYYY-MM-DD`）と、初回に作る端末ごとの種（`localStorage` の `life-cards-seed`）から決める。同じ日は同じ三枚、引き直しはない。三枚は重複しない。
- 位置は 足場・影・一手。影の位置では、そのカードの「偏りの気づき」を「やりすぎの合図」として読む。
- 引く前の三行、三つの問いへのメモ、日ごとの三枚は `localStorage`（`life-cards-days`、最大400日）にだけ保存する。サーバーへは何も送らない。「この端末の記録を消す」で消える。
- 保存できないブラウザでは日付だけから三枚が決まり（同じ日は同じ三枚）、メモは残らないと表示する。
- ホームのカードから来た `?draw=1` は、その日の三枚を開く。
