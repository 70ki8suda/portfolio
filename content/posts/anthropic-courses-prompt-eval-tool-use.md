---
title: "プロンプト評価とツール実行ループの基礎設計 — Anthropic公式コース集の実装と流用時の注意点"
date: "2026-12-01"
updatedAt: "2026-12-01"
description: "AnthropicがGitHubで公開している教育コース集（anthropics/courses）のノートブックとPythonコードから、プロンプト構造化、Promptfooを使った評価パイプライン、Tool Useの実行ループと出力分離の設計を整理します。あわせて、2024年のClaude 3世代を前提にしたコードの鮮度と、現行API（Structured Outputsなど）へ読み替える際の注意点を確認します。"
tags: [AIエージェント開発, 検証とテスト]
category: engineering
lang: ja
draft: false
graph: false
---

LLMを業務アプリや開発ツールに組み込むとき、単発のプロンプトの書き方よりも詰まりやすいのは、出力の安定化、変更前後の品質計測、そして外部ツールを呼ぶループの制御です。AnthropicがGitHubの公式アカウントで無料公開している教育コース集（[anthropics/courses](https://github.com/anthropics/courses)）には、この一連の工程をJupyter NotebookとPythonコードで実装する教材が収められています。

リポジトリの最終更新は2025年11月（外部PRのマージ）ですが、教材の中身は2024年のClaude 3および3.5世代のモデルIDを前提に書かれています。五つのコースの実装コードから、いまも設計の土台として使えるパターンと、現行のAPI機能へ読み替えるべき箇所を具体的に整理します。

## 目次

- [五つのコースの構成と、実務で効く箇所](#overview)
- [プロンプト設計：XMLタグ分離とPrefillの現在地](#prompting)
- [評価パイプライン：コード採点からPromptfooによるモデル採点へ](#evaluations)
- [Tool Use：実行ループ、Opus固有の思考露出、破壊的操作への認証](#tool-use)
- [2026年時点で流用するときの注意点とコード上の粗](#tradeoffs)
- [参考資料](#sources)

## 五つのコースの構成と、実務で効く箇所 {#overview}

`anthropics/courses` はAnthropic公式のGitHub organization配下で公開されており、Amazon BedrockやGoogle Vertex向けの派生を含めて67本のノートブックを含みます。推奨順は次の五つです。

1. `anthropic_api_fundamentals`：SDKのセットアップ、Messages形式（`user` と `assistant` の交互配置）、`max_tokens`・`stop_sequences`・`temperature`、Streaming、Visionの基礎。
2. `prompt_engineering_interactive_tutorial`：9章＋付録3章の対話型演習。XMLタグ、Prefill、思考過程の分離、Few-shot、ハルシネーション抑制、プロンプト連鎖。
3. `real_world_prompting`：医療要約、通話書き起こし要約、カスタマーサポートAIを題材に、粗い初期プロンプトを段階的に直す手順。
4. `prompt_evaluations`：Workbench上の手動確認から、コード採点、Promptfooを使った自動評価・モデル採点へ移行する実装。
5. `tool_use`：ツール定義、`tool_choice` によるJSON出力強制、Wikipedia検索の完全ワークフロー、複数ツールを持つチャットボット。

すでにLLM APIを触ったことがあるエンジニアなら、最初の二つは確認程度で足ります。現場の設計判断に直結するのは、後半の `prompt_evaluations` と `tool_use` です。

## プロンプト設計：XMLタグ分離とPrefillの現在地 {#prompting}

`prompt_engineering_interactive_tutorial` と `real_world_prompting` に一貫しているのは、モデルの推論力に頼る前に、入力データと指示の境界を構文で区切る姿勢です。

### XMLタグでデータと指示を分ける

ユーザー入力や外部文書をプロンプトへ埋め込むとき、指示文と同じ階層にベタ書きすると、文書内の表現が指示として誤認されやすくなります。コースでは `<article>` や `<transcript>` のようなXMLタグでデータ領域を囲み、指示側でタグ名を指定して参照させる型を繰り返し使っています。テンプレート化して変数だけ差し替える運用と相性が良く、入力が変わっても指示の骨格が崩れにくくなります。

### Prefill（assistant側の先頭を先に書く）と現行APIでの読み替え

`05_Formatting_Output_and_Speaking_for_Claude.ipynb` では、`messages` 配列の末尾に `assistant` ロールの短い文字列（このノートブックでは `<haiku>` や `{`、後述の評価スクリプトでは `<json>`）を置いて生成を始めさせる手法（Prefill）を扱っています。前置きを省いて機械処理しやすい形式へ誘導するためのテクニックで、後述の評価用スクリプトでも実際に使われています。

ただし、Anthropicの公式ドキュメント（Prompting best practices の「Migrating away from prefilled responses」）では、Claude 4.6以降のモデルで最後の `assistant` ターンへのPrefill自体が400エラーになることが明記されています。そのため、教材のモデルIDを現行世代へ差し替えると、後述の採点器（`custom_llm_eval.py`）で使っている `"<json>"` のPrefillもそのままでは動きません。厳密なJSONスキーマを保証したい新規実装では、Prefillや `tool_choice` による回避策ではなく、ネイティブの **Structured Outputs（`output_config.format`）** へ置き換える必要があります。

### 実務プロンプトは一度で書かない

`real_world_prompting` の医療要約（`02_medical_prompt.ipynb`）や通話要約（`04_call_summarizer.ipynb`）では、最初から完成版を出しません。意図的に粗いプロンプトを動かして抜け漏れや冗長さを確認したうえで、システムプロンプトの追加、入力の構造化、出力形式の指定、例の追加という順に1手ずつ変更します。変更のたびに差分を見る習慣が、次の評価コースへそのまま繋がります。

## 評価パイプライン：コード採点からPromptfooによるモデル採点へ {#evaluations}

プロンプトを直したとき、「良くなった気がする」という主観だけで本番へ出すと、別の入力ケースで品質が落ちる退行（リグレッション）を見逃します。`prompt_evaluations` は、段階的な評価の組み立て方をコード付きで示しています。

### 1. ルールで測れる項目はコード採点に寄せる

`03_code_graded_evals/03_code_graded.ipynb` と `04_code_graded_classification_evals` では、正解ラベルが決まっている分類・抽出タスクに対し、Pythonコードで一致率を測ります。決定論的で速く、コストもかからないため、コードで判定できる項目を先に固めるのが基本です。

### 2. Promptfooで複数プロンプトを横断比較する

後半の `05`〜`09` では、オープンソースの評価ツール Promptfoo を組み合わせています。[promptfooconfig.yaml](https://github.com/anthropics/courses/blob/f4dbb137d7b02dddaf3cc73e32e20a702d3b5e77/prompt_evaluations/09_custom_model_graded_prompt_foo/promptfooconfig.yaml) では、`basic_summarize`・`better_summarize`・`best_summarize` という3種類のプロンプトを8本の記事データに対して一括実行し、同じ基準でスコアを比較します。

### 3. モデル採点の実装は前半の技法の実例になっている

要約の読みやすさやトーンのようにコードだけでは測れない項目には、LLMを採点役にするモデル採点を使います。[custom_llm_eval.py](https://github.com/anthropics/courses/blob/f4dbb137d7b02dddaf3cc73e32e20a702d3b5e77/prompt_evaluations/09_custom_model_graded_prompt_foo/custom_llm_eval.py) の実装には、次の設計が入っています。

- 評価軸を「簡潔さ（Conciseness）」「正確さ（Accuracy）」「トーン（Tone）」に分解し、点数ごとの基準を文章で定義する。
- 良い要約と悪い要約の具体的な採点例を `<examples>` タグで与える。
- 3軸の点数と採点理由（`explanation`）をJSONで返させ、数値の平均点が閾値（既定 `4.5`）以上かで合否を判定する。
- 採点器自身のAPI呼び出しで、`assistant` ロールに `"<json>"` をPrefillし、`stop_sequences=["</json>"]` で出力を止めてから `json.loads` でパースしている。

プロンプト設計で学んだXMLタグ・Prefill・`stop_sequences` が、そのまま評価器の実装に組み込まれている点がこの教材の分かりやすいところです。

## Tool Use：実行ループ、Opus固有の思考露出、破壊的操作への認証 {#tool-use}

`tool_use` コースは、LLMを外部システムやデータベースと繋ぐときの基本構造を6本のノートブックで追います。

### ツール実行ループの責務分担

`04_complete_workflow.ipynb` と `06_chatbot_with_multiple_tools.ipynb` では、ホスト側のコードとモデル側のやり取りが明確に分かれています。

1. ホストがツール定義（名前・説明・入力JSON Schema）を添えてAPIを呼ぶ。
2. モデルの応答の `stop_reason` が `"tool_use"` であれば、レスポンス内の `tool_use` ブロックからツール名と引数を取り出す。
3. ホスト側でローカル関数（Wikipedia検索や `FakeDatabase` の参照・更新）を実行する。
4. 実行結果を `role: "user"` の `tool_result` ブロックとして `messages` 履歴に追加し、再度APIを呼ぶ。
5. `stop_reason` が `"tool_use"` 以外の通常応答になるまで繰り返す。

ツールを実際に実行するのはモデルではなくホスト側のコードであり、どの操作を許可し、失敗時にどんなエラー文を `tool_result` として返すかを制御するのはアプリケーション側の責務になります。

### Claude 3 Opus固有の思考露出と `<reply>` 抽出

[06_chatbot_with_multiple_tools.ipynb](https://github.com/anthropics/courses/blob/f4dbb137d7b02dddaf3cc73e32e20a702d3b5e77/tool_use/06_chatbot_with_multiple_tools.ipynb) の終盤（`"An Opus-specific problem"`）では、Claude 3 Opusにツールを使わせると、最終応答の前に `<thinking>` や `<reflection>` のような思考メモを自発的に出力しがちになる挙動を取り上げています。教材ではシステムプロンプトでユーザー向けの返答だけを `<reply>` タグで囲むよう指示し、ホスト側で正規表現（`extract_reply`）を使って抽出する対処を示しています。

### 破壊的操作に対する認証と本番運用上の警告

同じノートブックの末尾（Closing notes）では、このデモは教育用でありそのまま本番に出せないと明記されています。具体的には、確認メールの有無など自社仕様の前提知識が足りないとモデルが推測で答えてしまう点、あらゆる状況での徹底したテストが必要な点、そしてメールアドレスや電話番号を知っていれば誰でも他人の注文をキャンセルできてしまうため**何らかの認証（authentication）**が必要である点を挙げています。教材が挙げる認証に加えて、実務では注文キャンセルのような破壊的操作の前に権限チェックや人間の確認ステップを挟む設計も検討することになります。

## 2026年時点で流用するときの注意点とコード上の粗 {#tradeoffs}

公式の無料教材として基礎がまとまっている一方、そのまま流用する際には次の制約と粗に注意が必要です。

- **モデルIDが2024年のClaude 3 / 3.5世代のまま**：コスト抑制のため `claude-3-haiku-20240307` を中心に、`claude-3-sonnet-20240229`、`claude-3-opus-20240229`、`claude-3-5-sonnet-20240620` が指定されています。実行時は現行のモデルIDへ差し替える必要があります。
- **新しいAPI機能は範囲外**：Extended Thinking、ネイティブのStructured Outputs、MCP（Model Context Protocol）連携などは含まれていません。
- **演習コードは単一ツール前提の最小構成**：`06_chatbot_with_multiple_tools.ipynb` のコード内にも `"Naive approach assumes only 1 tool is called at a time"` とコメントがある通り、並列ツール呼び出し時の処理やリトライ、タイムアウト、認可チェックは省かれています。
- **評価ルーブリックにそのまま写すと困る粗がある**：`custom_llm_eval.py` の採点プロンプトでは、項目番号が `1, 2, 4, 5` と飛んでおり、Toneは「1〜5」と書きながら基準の説明は1・2・3の3段階しかないのに採点例では「toneは5」と記述されています。モデル採点の型として参考にする際も、ルーブリック本文は自分のタスクに合わせて書き直す必要があります。

このコース集は最新機能のカタログではなく、データと指示の境界分離、コード採点とモデル採点の組み合わせ、ツール実行ループの制御という基礎設計を手を動かして確認する教材として位置づけるのが的確です。

## 参考資料 {#sources}

- Anthropic, [anthropics/courses](https://github.com/anthropics/courses)（GitHub公式リポジトリ、参照コミット `f4dbb137d7b02dddaf3cc73e32e20a702d3b5e77`）
- Anthropic, [prompt_evaluations / 09_custom_model_graded_prompt_foo / custom_llm_eval.py](https://github.com/anthropics/courses/blob/f4dbb137d7b02dddaf3cc73e32e20a702d3b5e77/prompt_evaluations/09_custom_model_graded_prompt_foo/custom_llm_eval.py)
- Anthropic, [tool_use / 06_chatbot_with_multiple_tools.ipynb](https://github.com/anthropics/courses/blob/f4dbb137d7b02dddaf3cc73e32e20a702d3b5e77/tool_use/06_chatbot_with_multiple_tools.ipynb)
- Anthropic Docs, [Structured outputs](https://docs.anthropic.com/en/docs/build-with-claude/structured-outputs) / [Prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- ismael. (`@n0tisma`), [X投稿（2026年11月30日）](https://x.com/n0tisma/status/2127538363137749121)
