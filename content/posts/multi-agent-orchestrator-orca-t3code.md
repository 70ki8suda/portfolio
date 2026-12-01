---
title: "OrcaとT3 Codeのコードから読み解く、マルチエージェント・オーケストレーターの設計と実像"
date: "2026-12-01"
updatedAt: "2026-12-01"
description: "Claude CodeやCodexのような独立したコーディングエージェントを束ねるオーケストレーターは、内部でどう動いているのか。Erwin Wu氏の設計分解を出発点に、Orca（stablyai/orca）とT3 Code（pingdotgg/t3code）の実装コードを照合し、耐障害性の設計差、通信と宛先の持ち方、能力注入、コンテキスト引き継ぎのトレードオフを整理します。"
tags: [AIエージェント開発, 検証とテスト]
category: engineering
lang: ja
draft: false
graph: false
---

Claude CodeとCodexを同じリポジトリ上で並べて動かし、実装とレビューを分担させると、開発体験は大きく変わります。しかし、異なるプロバイダーのコーディングエージェントを外側から束ねるオーケストレーターを実装しようとすると、難所はプロンプトの工夫ではなくなります。プロセス喪失時の状態復旧、遅延報告の遮断、メッセージ配送、異種モデル間のセッション引き継ぎといったシステム設計の課題が中心になります。

Erwin Wu氏は解説記事「[How to Build a Multi-Agent Orchestrator from Scratch](https://x.com/i/article/2126531226655936512)」で、オーケストレーターを「能力注入」「エージェント間通信」「状態永続化と耐障害性」「コンテキスト引き継ぎ」の四つの層に分解し、OrcaとT3 Codeを対比させました。ところが、[Orca（stablyai/orca）](https://github.com/stablyai/orca) と [T3 Code（pingdotgg/t3code）](https://github.com/pingdotgg/t3code) の実際の実装コードを突き合わせると、概念図どおりの単純な二項対立ではなく、実運用ならではの緻密な境界設計が見えてきます。

## 目次

- [ハーネスとオーケストレーターの役割分担](#harness-vs-orchestrator)
- [耐障害性の実像：再実行しないOutboxと、Dispatch IDによるフェンシング](#fault-tolerance)
- [通信と宛先：T3 Codeのキュー・割り込み制御と、Orcaのコーディネーター宛メールボックス](#communication)
- [能力注入：MCPスキーマとCLI＋Skillのトレードオフ](#capability-injection)
- [モデル切替時のコンテキスト引き継ぎ：2層スレッドとトークン上限](#context-handoff)
- [設計を選ぶときの目安](#choosing)
- [参考資料](#sources)

## ハーネスとオーケストレーターの役割分担 {#harness-vs-orchestrator}

Erwin Wu氏は、混同されやすい「エージェント・ハーネス」と「オーケストレーター」を明確に分けています（ハーネス・ループ・グラフの整理は[別の記事](/knowdes/harness-loop-graph-engineering)でも扱いました）。

Erwin氏の整理によれば、Claude CodeやCodexはモデルの周囲にツール群・プロンプト形式・実行ループを提供する「ネイティブ・ハーネス」であり、モデルは自身のネイティブ・ハーネスの手順に合わせて事後学習されているため、単体の性能を引き出すにはそのハーネスをそのまま使うのが有利になります。OpenCodeのように一つのハーネス内で複数モデルを切り替えられる仕組みも、同じツールセットと単一ループを共有する点では単一ハーネスの枠内です。

これに対してOrcaやT3 Codeは、互いに存在を知らない独立したハーネス同士を外側から包み、仕事を割り当てて協調させる「オーケストレーター」の層に位置します。ここからは、Erwin氏が挙げた四つの設計課題について、実際のコードでどう実装されているかを確認します。

## 耐障害性の実像：再実行しないOutboxと、Dispatch IDによるフェンシング {#fault-tolerance}

オーケストレーターの実装で最も興味深い差が出るのは、クラッシュやタイムアウトへの備え方です。Erwin氏はT3 Codeを「実行前の確実な配信（Transactional Outbox）」、Orcaを「実行後の古い書き込み遮断（Task/Dispatch分離）」として対比し、本番では両方の併用が必要だと述べています。コードを読むと、実像はさらに踏み込んだ設計になっています。

### T3 Code：副作用を「再実行安全」と「プロセス束縛」に型で分ける

T3 Codeの [EffectOutbox.ts](https://github.com/pingdotgg/t3code/blob/75d3e797622afca4c65833f42f0a76e48d5ca941/apps/server/src/orchestration-v2/EffectOutbox.ts) は、確かにSQLiteトランザクションで状態更新と外部副作用コマンドを結びつけるOutbox構造を持っています。しかし、`reconcileAfterProcessLoss` の実装を見ると、サーバープロセスが落ちたあとにすべてのコマンドを再実行するわけではありません。

- `REPLAY_SAFE_EFFECT_TYPES_AFTER_PROCESS_LOSS`（`provider-session.detach`、`checkpoint.capture`、各種cleanupなど）：プロセス喪失後に再キューイングして安全にやり直す。
- `PROCESS_BOUND_EFFECT_TYPES`（`provider-turn.start`、`provider-turn.interrupt`、`provider-turn.steer`、`provider-turn.restart` など）：実行中や待機中であっても再実行せず、**cancelled（取り消し）**にする。

つまりT3 Codeは、ターンの開始を無条件に再試行して重複ディスパッチを招くのではなく、「再実行して安全な副作用」と「元のプロセスに縛られた副作用」を型レベルで切り分け、後者を再実行しないことで重複を防いでいます。

### Orca：TaskとDispatchを分離し、古い報告を理由付きで拒否する

並列Git worktree上で多数のワーカーを走らせるOrcaでは、タイムアウト後に再割当てしたあと、遅れて返ってきた旧ワーカーの完了報告がTaskの決着記録を壊すレースコンディションが問題になります。

OrcaのSQLiteスキーマ（[create-graph-tables-sql.ts](https://github.com/stablyai/orca/blob/7faff5db852673b359b883b521b800b5797a795b/src/main/runtime/orchestration/db/schema/create-graph-tables-sql.ts)）では、論理的な仕事である `tasks`（`pending`/`ready`/`dispatched`/`completed`/`failed`/`blocked`）と、個々の実行試行である `dispatch_contexts`（`task_id` と `retry_of_dispatch_id` を保持）が分離されています。報告を受理する経路（[worker-report-settlement.ts](https://github.com/stablyai/orca/blob/7faff5db852673b359b883b521b800b5797a795b/src/main/runtime/orchestration/db/dispatch-context/worker-report-settlement.ts#L151)）では現在の有効なDispatch IDと照合し、古い試行からの報告は黙って捨てるのではなく `action: 'rejected', code: 'stale_dispatch'`（すでに別試行が進行中や決着済みなら `inactive_dispatch`）と理由付きで返します。

なお、このフェンシングが守っているのは「Taskの決着記録の整合性」であり、ファイル編集の衝突防止自体は各ワーカーに割り当てるGit worktreeの分離が担っています。

## 通信と宛先：T3 Codeのキュー・割り込み制御と、Orcaのコーディネーター宛メールボックス {#communication}

エージェント同士は直接通信できず、常にオーケストレーターが仲介します。Erwin氏はT3 Codeを「RPC実行ツリー型」、Orcaを「ワーカー間P2Pも可能な永続メールボックス型」と対比しましたが、両者の最新コードを読むと、実態はこの二分法より近い位置にあります。

### T3 Codeは純粋なRPCではない

T3 CodeのMCP契約（[orchestratorMcp.ts](https://github.com/pingdotgg/t3code/blob/75d3e797622afca4c65833f42f0a76e48d5ca941/packages/contracts/src/orchestratorMcp.ts)）を見ると、単なる委譲のほかに `t3_thread_send`（mode: `auto`/`queue`/`steer`/`restart`）、`t3_thread_wait`、`t3_thread_interrupt`、`t3_thread_read` といった `t3_` 接頭辞付きの操作群が用意されています。委譲の既定は非同期（`async`）で、委譲時の `mode: "wait"` は最大45秒でタイムアウトしても子ワーカー自体は止まらず、質問や承認要求が来れば待ちが終了し、完了時には親を起こす契約になっています。キューイング・割り込み・起床を備えているため、「呼び出して結果を待つだけの純粋なRPC」ではありません。

### Orcaのメールボックスは「コーディネーター宛」の非同期質問と起床制御

OrcaはSQLiteの `messages` テーブル（[create-core-tables-sql.ts](https://github.com/stablyai/orca/blob/7faff5db852673b359b883b521b800b5797a795b/src/main/runtime/orchestration/db/schema/create-core-tables-sql.ts)）に `status`、`dispatch`、`worker_done`、`escalation`、`handoff`、`decision_gate`、`question`、`heartbeat` などの種別を持ち、`deliveries` テーブルで配信状態（`outstanding`/`acknowledged`/`fenced`）を管理します。

一方で、参照したコミットのOrca実装では、ワーカーの `ask` コマンドの宛先は**コーディネーター**です（[skill-guides/orchestration.md](https://github.com/stablyai/orca/blob/7faff5db852673b359b883b521b800b5797a795b/skill-guides/orchestration.md) L23）。ワーカー端末は自分のTask宛てのメールだけを読む設計になっており、Erwin氏がOrcaの特徴として挙げた「親を挟まないワーカー間P2P」は、この時点のOrca実装では確認できません。

それでもメールボックス型の運用コストは実装に表れています。参照した時点の最新コミット（`#53560`）は「statusメールや情報通知で不要にコーディネーターを起こさない」という修正でした。どの種別のメッセージで誰を起こすかの境界を誤ると、不要な起床連鎖でトークンと時間を浪費する点は、非同期メールボックス特有の難しさです。

両者の実態を比べると、違いは「RPCかメールボックスか」という単純な二分ではなく、「スレッドハンドル単位の制御（T3 Code）か、アドレス付き受信箱とSQLite配信台帳によるライフサイクル管理（Orca）か」という宛先の持ち方と永続化粒度の違いと言えます。

## 能力注入：MCPスキーマとCLI＋Skillのトレードオフ {#capability-injection}

配下のエージェントにオーケストレーション操作を教える手段は、Erwin氏の整理どおりMCP方式とCLI＋Skill方式に大きく分かれます。

- **MCP方式（T3 Code）**：オーケストレーターがMCPサーバーを提供し、配下のハーネスがツールのJSON Schemaをモデルへ渡します。`orchestratorMcp.ts` には再試行時の冪等性キー（`OrchestratorMcpClientRequestId`）や入力制約がスキーマ層で定義されています。Erwin氏は「ネイティブのツール呼び出し機構に乗るため誤呼び出しが少ない」点を強みに挙げる一方、使わないターンでも全ツールのスキーマがコンテキストを消費し、複数ステップの合成に毎回の往復が要る点を弱みとしています。
- **CLI＋Skill方式（Orca）**：システムプロンプトからSkillマニュアルを参照させ、必要なときだけエージェントが読んで `orca orchestration ...` CLIをシェル実行します。ターミナルが使えるコーディングエージェントなら追加プラグインなしで参加でき、通常時のコンテキスト消費が少なく、1回のシェル呼び出しで複数ワーカーを一括起動できるのが利点です。反面、モデルがシェル文字列を手書きするリスクを運用ルールで抑え込む必要があり、Orcaのガイド内では「複数行テキストはファイルに書いて `--body-file` で渡し、heredoc（`<<`）はシェルがハングすることがあるため禁止」「失敗時に自分で再実行せずCLIの指示に従う」「ポーリングせずOrcaの起床を待つ」といったガードが細かく書かれています。

## モデル切替時のコンテキスト引き継ぎ：2層スレッドとトークン上限 {#context-handoff}

異種モデルを1本の会話内で切り替えるとき（たとえばCodexで実装し、Claude Codeで設計を見直し、再びCodexへ戻す）、戻ったときに新しいセッションを開いて全履歴を流し直すと、プロンプトキャッシュの無効化と、ツール呼び出しで読み込んだファイル記憶の喪失が起きます。

T3 Codeの [ContextHandoffService.ts](https://github.com/pingdotgg/t3code/blob/75d3e797622afca4c65833f42f0a76e48d5ca941/apps/server/src/orchestration-v2/ContextHandoffService.ts) は、ユーザー向けの会話台帳（`AppThread`）と、各プロバイダーのネイティブセッション対応表（`ProviderThread`）を2層に分け、各セッションがどこまで同期済みか（`coveredRunOrdinals`）を追跡します。

元のプロバイダーへ戻るときは、`delta_since_target_last_seen` 戦略で「最後に受け取ったrunより後のrun」だけを履歴テキストとして描画し、元のネイティブセッションへ渡します。実装を見ると、引き継ぎテキストには既定16,000トークンの上限があり、溢れた項目は `omittedItems` に記録されます。また、切り替え先に再利用できるネイティブセッションが存在しない場合は `full_thread_summary` 戦略へフォールバックします。なお、プロバイダー側のプロンプトキャッシュにはTTL（数分〜1時間程度）があるため、長時間別モデルで作業したあとに戻ればキャッシュ自体は切れている前提で見積もる必要があります。

## 設計を選ぶときの目安 {#choosing}

ここまでの一次コードの確認を踏まえると、四つの層の選択は次のように整理できます。

| 設計層 | 単純さ・型安全を優先する選択 | 柔軟性・並列性を優先する選択 |
| :--- | :--- | :--- |
| 能力注入 | MCP（スキーマ検証・冪等性キー） | CLI＋Skill（低コンテキスト・シェル合成） |
| 通信と宛先 | スレッドハンドル制御＋キュー/割り込み（T3 Code） | アドレス付き受信箱＋SQLite配信台帳（Orca） |
| 耐障害性 | 副作用の型分離（プロセス束縛はcancel、安全なものだけrequeue） | Task/Dispatch分離＋`stale_dispatch`拒否＋worktree分離 |
| モデル切替 | 新規セッションへ要約渡し（`full_thread_summary`） | 2層スレッド＋トークン上限付き差分同期（`delta_since_target_last_seen`） |

最初から全層を作り込む必要はありません。単一ハーネスのサブエージェントで足りる範囲から始め、異種モデルの往復コストや並列ワーカーのクラッシュ・遅延報告が実際に痛みになった層から、Outboxの副作用分離、Dispatch IDフェンシング、2層スレッド引き継ぎを順に足していくのが現実的です。

## 参考資料 {#sources}

- Erwin Wu (`@ErwinWu000`), [How to Build a Multi-Agent Orchestrator from Scratch](https://x.com/i/article/2126531226655936512)（X Article、2026年11月30日 / [告知投稿](https://x.com/ErwinWu000/status/2127418399672463751)）
- `stablyai/orca`（参照コミット `7faff5db852673b359b883b521b800b5797a795b`：[skill-guides/orchestration.md](https://github.com/stablyai/orca/blob/7faff5db852673b359b883b521b800b5797a795b/skill-guides/orchestration.md)、[create-core-tables-sql.ts](https://github.com/stablyai/orca/blob/7faff5db852673b359b883b521b800b5797a795b/src/main/runtime/orchestration/db/schema/create-core-tables-sql.ts)、[create-graph-tables-sql.ts](https://github.com/stablyai/orca/blob/7faff5db852673b359b883b521b800b5797a795b/src/main/runtime/orchestration/db/schema/create-graph-tables-sql.ts)、[worker-report-settlement.ts](https://github.com/stablyai/orca/blob/7faff5db852673b359b883b521b800b5797a795b/src/main/runtime/orchestration/db/dispatch-context/worker-report-settlement.ts#L151)）
- `pingdotgg/t3code`（参照コミット `75d3e797622afca4c65833f42f0a76e48d5ca941`：[orchestratorMcp.ts](https://github.com/pingdotgg/t3code/blob/75d3e797622afca4c65833f42f0a76e48d5ca941/packages/contracts/src/orchestratorMcp.ts)、[EffectOutbox.ts](https://github.com/pingdotgg/t3code/blob/75d3e797622afca4c65833f42f0a76e48d5ca941/apps/server/src/orchestration-v2/EffectOutbox.ts)、[ContextHandoffService.ts](https://github.com/pingdotgg/t3code/blob/75d3e797622afca4c65833f42f0a76e48d5ca941/apps/server/src/orchestration-v2/ContextHandoffService.ts)）
