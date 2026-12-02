---
translationOf: "multi-agent-orchestrator-orca-t3code"
sourceHash: "82d5b3d4b8cf5bdbc425b8f2d90ece5fefd00a5bf45b192bdcfb5cdbdb5266ff"
title: "Reading Multi-Agent Orchestrator Design and Reality from the Codebases of Orca and T3 Code"
description: "How do orchestrators that coordinate independent coding agents like Claude Code and Codex actually work under the hood? Starting from Erwin Wu's architectural breakdown, this post cross-checks the implementation code of Orca (stablyai/orca) and T3 Code (pingdotgg/t3code) to examine trade-offs in fault tolerance, communication and addressing, capability injection, and context handoff."
---

Running Claude Code and Codex side by side on the same repository and splitting implementation and review between them changes the development experience markedly. Once you try to implement an orchestrator that coordinates coding agents from different providers from the outside, however, the hard part is no longer prompt craft. The central challenges become systems design problems: state recovery after process loss, blocking late reports, message delivery, and session handoff across heterogeneous models.

In his explainer "[How to Build a Multi-Agent Orchestrator from Scratch](https://x.com/i/article/2126531226655936512)," Erwin Wu broke an orchestrator down into four layers—capability injection, inter-agent communication, state persistence and fault tolerance, and context handoff—and contrasted Orca with T3 Code. Yet when you cross-check the actual implementation code of [Orca (stablyai/orca)](https://github.com/stablyai/orca) and [T3 Code (pingdotgg/t3code)](https://github.com/pingdotgg/t3code), what emerges is not the clean binary contrast of a conceptual diagram, but fine-grained boundary design forged by real operational demands.

## Table of Contents

- [Harnesses vs. Orchestrators](#harness-vs-orchestrator)
- [Fault Tolerance in Practice: A Non-Replaying Outbox and Dispatch ID Fencing](#fault-tolerance)
- [Communication and Addressing: T3 Code's Queue/Interrupt Controls vs. Orca's Coordinator-Addressed Mailbox](#communication)
- [Capability Injection: Trade-offs Between MCP Schemas and CLI + Skills](#capability-injection)
- [Context Handoff When Switching Models: Two-Layer Threads and Token Caps](#context-handoff)
- [Rules of Thumb for Choosing a Design](#choosing)
- [References](#sources)

## Harnesses vs. Orchestrators {#harness-vs-orchestrator}

Erwin Wu draws a sharp line between two concepts that are often conflated: the "agent harness" and the "orchestrator" (I also covered how harnesses, loops, and graphs fit together in [another post](/knowdes/harness-loop-graph-engineering)).

In Wu's framing, Claude Code and Codex are "native harnesses" that wrap a model with a toolset, prompt format, and execution loop. Because each model has been post-trained around the procedures of its own native harness, running it inside that harness as-is gives you the best standalone performance. Even a setup like OpenCode, which lets you switch among multiple models inside one harness, remains within a single-harness boundary insofar as all models share the same toolset and single loop.

By contrast, Orca and T3 Code sit at the "orchestrator" layer: they wrap independent harnesses that have no knowledge of one another from the outside, assigning work and coordinating them. Below, we examine how each of the four design challenges Wu raised is actually implemented in code.

## Fault Tolerance in Practice: A Non-Replaying Outbox and Dispatch ID Fencing {#fault-tolerance}

The most revealing differences in orchestrator implementations appear in how they guard against crashes and timeouts. Wu contrasts T3 Code as reliable pre-execution delivery (Transactional Outbox) and Orca as blocking stale post-execution writes (Task/Dispatch separation), noting that production systems need both together. Reading the code reveals an even more nuanced reality.

### T3 Code: Separating Side Effects by Type into Replay-Safe and Process-Bound

T3 Code's [EffectOutbox.ts](https://github.com/pingdotgg/t3code/blob/75d3e797622afca4c65833f42f0a76e48d5ca941/apps/server/src/orchestration-v2/EffectOutbox.ts) does indeed implement an outbox structure that binds state updates and external side-effect commands inside a SQLite transaction. Looking at `reconcileAfterProcessLoss`, however, it does not simply replay every command after the server process crashes.

- `REPLAY_SAFE_EFFECT_TYPES_AFTER_PROCESS_LOSS` (`provider-session.detach`, `checkpoint.capture`, various cleanup effects, etc.): safely re-queued and retried after process loss.
- `PROCESS_BOUND_EFFECT_TYPES` (`provider-turn.start`, `provider-turn.interrupt`, `provider-turn.steer`, `provider-turn.restart`, etc.): even if in-flight or pending, they are not replayed and are marked **cancelled**.

In other words, rather than blindly retrying turn starts and causing duplicate dispatches, T3 Code separates "side effects safe to replay" from "side effects bound to the original process" at the type level, preventing duplicates by refusing to replay the latter.

### Orca: Separating Tasks and Dispatches, and Rejecting Stale Reports with Explicit Reasons

In Orca, which runs many workers concurrently across parallel Git worktrees, the central race condition occurs when a task times out and is reassigned, and a late completion report from the old worker arrives and corrupts the task's settlement record.

In Orca's SQLite schema ([create-graph-tables-sql.ts](https://github.com/stablyai/orca/blob/7faff5db852673b359b883b521b800b5797a795b/src/main/runtime/orchestration/db/schema/create-graph-tables-sql.ts)), logical units of work in `tasks` (`pending`/`ready`/`dispatched`/`completed`/`failed`/`blocked`) are separated from individual execution attempts in `dispatch_contexts` (which hold `task_id` and `retry_of_dispatch_id`). Along the report-acceptance path ([worker-report-settlement.ts](https://github.com/stablyai/orca/blob/7faff5db852673b359b883b521b800b5797a795b/src/main/runtime/orchestration/db/dispatch-context/worker-report-settlement.ts#L151)), incoming reports are checked against the currently active Dispatch ID; instead of silently dropping reports from old attempts, Orca returns `action: 'rejected', code: 'stale_dispatch'` (or `inactive_dispatch` if another attempt is already running or settled) with an explicit reason.

Note that what this fencing protects is the consistency of the Task settlement record; preventing file-edit conflicts themselves is handled by isolating each worker in its own Git worktree.

## Communication and Addressing: T3 Code's Queue/Interrupt Controls vs. Orca's Coordinator-Addressed Mailbox {#communication}

Agents cannot communicate with one another directly; the orchestrator always mediates. Wu contrasted T3 Code as an "RPC execution tree" and Orca as a "persistent mailbox model that also supports worker-to-worker P2P," yet reading the latest code of both projects places them closer together than that dichotomy suggests.

### T3 Code Is Not Pure RPC

Looking at T3 Code's MCP contract ([orchestratorMcp.ts](https://github.com/pingdotgg/t3code/blob/75d3e797622afca4c65833f42f0a76e48d5ca941/packages/contracts/src/orchestratorMcp.ts)), alongside simple delegation there is a suite of `t3_`-prefixed operations: `t3_thread_send` (with modes `auto`/`queue`/`steer`/`restart`), `t3_thread_wait`, `t3_thread_interrupt`, and `t3_thread_read`. Delegation defaults to asynchronous (`async`); `mode: "wait"` on delegation times out after at most 45 seconds without stopping the child worker, exits early if a question or approval request arrives, and wakes the parent upon completion. Because it supports queueing, interruption, and wakeups, it is not a "pure RPC that just calls and waits for a result."

### Orca's Mailbox: Coordinator-Addressed Async Questions and Wakeup Control

Orca defines message types such as `status`, `dispatch`, `worker_done`, `escalation`, `handoff`, `decision_gate`, `question`, and `heartbeat` in a SQLite `messages` table ([create-core-tables-sql.ts](https://github.com/stablyai/orca/blob/7faff5db852673b359b883b521b800b5797a795b/src/main/runtime/orchestration/db/schema/create-core-tables-sql.ts)), and tracks delivery states (`outstanding`/`acknowledged`/`fenced`) in a `deliveries` table.

At the same time, in the referenced commit of Orca, the recipient of a worker's `ask` command is the **coordinator** ([skill-guides/orchestration.md](https://github.com/stablyai/orca/blob/7faff5db852673b359b883b521b800b5797a795b/skill-guides/orchestration.md) L23). Worker terminals are designed to read only mail addressed to their own Task, so the "worker-to-worker P2P bypassing the parent" that Wu highlighted as an Orca feature cannot be confirmed in Orca's implementation at this commit.

Even so, the operational cost of a mailbox architecture shows up clearly in the implementation. The latest commit at the time of inspection (`#53560`) was a fix to avoid unnecessarily waking the coordinator on `status` mail or informational notifications. Getting the boundary wrong on which message types wake whom triggers chains of needless wakeups that burn tokens and time—a difficulty specific to asynchronous mailboxes.

Comparing how both actually work, the difference is not a simple split between "RPC or mailbox," but rather a difference in addressing and persistence granularity: thread-handle-level control (T3 Code) versus lifecycle management via addressed inboxes and a SQLite delivery ledger (Orca).

## Capability Injection: Trade-offs Between MCP Schemas and CLI + Skills {#capability-injection}

The mechanism for teaching subordinate agents how to invoke orchestration operations splits cleanly, just as Wu describes, into the MCP approach and the CLI + Skill approach.

- **MCP approach (T3 Code)**: The orchestrator exposes an MCP server, and each child harness passes the tools' JSON Schemas to the model. `orchestratorMcp.ts` defines retry idempotency keys (`OrchestratorMcpClientRequestId`) and input constraints at the schema layer. Wu points to fewer malformed calls as a strength since it rides on the model's native tool-calling mechanism, while noting as weaknesses that full tool schemas consume context even on turns where they are unused, and composing multi-step workflows requires round-trips each time.
- **CLI + Skill approach (Orca)**: The system prompt points to a Skill manual that the agent reads only when needed, executing the `orca orchestration ...` CLI via the shell. Any coding agent with terminal access can participate without extra plugins, baseline context consumption is low, and multiple workers can be launched in a single shell invocation. On the flip side, the risk of the model hand-writing shell strings has to be contained through operational rules; Orca's guide spells out detailed guardrails such as writing multi-line text to a file and passing `--body-file` (forbidding heredocs `<<` because they can hang the shell), following CLI instructions on failure rather than self-retrying, and waiting for Orca's wakeup rather than polling.

## Context Handoff When Switching Models: Two-Layer Threads and Token Caps {#context-handoff}

When switching between heterogeneous models within a single conversation—say, implementing in Codex, reviewing the design in Claude Code, and switching back to Codex—opening a fresh session on return and re-feeding the entire history both invalidates the prompt cache and discards the file memory built up through earlier tool calls.

T3 Code's [ContextHandoffService.ts](https://github.com/pingdotgg/t3code/blob/75d3e797622afca4c65833f42f0a76e48d5ca941/apps/server/src/orchestration-v2/ContextHandoffService.ts) splits state into two layers—a user-facing conversation ledger (`AppThread`) and a mapping to each provider's native session (`ProviderThread`)—and tracks how far each session has been synced (`coveredRunOrdinals`).

When returning to the original provider, the `delta_since_target_last_seen` strategy renders only the runs after the last run that session received as history text and passes that delta into the existing native session. In the implementation, the handoff text has a default cap of 16,000 tokens, with overflowing entries recorded in `omittedItems`. If no reusable native session exists on the target provider, it falls back to the `full_thread_summary` strategy. Note also that provider-side prompt caches have a TTL (on the order of a few minutes to an hour), so if you spend a long time working in another model before switching back, you should budget on the assumption that the cache itself has expired.

## Rules of Thumb for Choosing a Design {#choosing}

Based on this inspection of the primary source code, the design choices across the four layers can be summarized as follows.

| Design Layer | Favoring Simplicity & Type Safety | Favoring Flexibility & Concurrency |
| :--- | :--- | :--- |
| Capability Injection | MCP (schema validation, idempotency keys) | CLI + Skill (low baseline context, shell composition) |
| Communication & Addressing | Thread-handle control + queue/interrupt (T3 Code) | Addressed inbox + SQLite delivery ledger (Orca) |
| Fault Tolerance | Typed separation of side effects (cancel process-bound, requeue only replay-safe) | Task/Dispatch separation + `stale_dispatch` rejection + worktree isolation |
| Model Switching | Pass summary to a new session (`full_thread_summary`) | Two-layer threads + token-capped delta sync (`delta_since_target_last_seen`) |

You do not need to build out every layer from day one. A practical approach is to start where single-harness subagents are enough, and then add outbox side-effect separation, Dispatch ID fencing, and two-layer thread handoff incrementally in the specific layers where cross-model round-trip costs or parallel worker crashes and late reports actually start to hurt.

## References {#sources}

- Erwin Wu (`@ErwinWu000`), [How to Build a Multi-Agent Orchestrator from Scratch](https://x.com/i/article/2126531226655936512) (X Article, November 30, 2026 / [Announcement post](https://x.com/ErwinWu000/status/2127418399672463751))
- `stablyai/orca` (referenced commit `7faff5db852673b359b883b521b800b5797a795b`: [skill-guides/orchestration.md](https://github.com/stablyai/orca/blob/7faff5db852673b359b883b521b800b5797a795b/skill-guides/orchestration.md), [create-core-tables-sql.ts](https://github.com/stablyai/orca/blob/7faff5db852673b359b883b521b800b5797a795b/src/main/runtime/orchestration/db/schema/create-core-tables-sql.ts), [create-graph-tables-sql.ts](https://github.com/stablyai/orca/blob/7faff5db852673b359b883b521b800b5797a795b/src/main/runtime/orchestration/db/schema/create-graph-tables-sql.ts), [worker-report-settlement.ts](https://github.com/stablyai/orca/blob/7faff5db852673b359b883b521b800b5797a795b/src/main/runtime/orchestration/db/dispatch-context/worker-report-settlement.ts#L151))
- `pingdotgg/t3code` (referenced commit `75d3e797622afca4c65833f42f0a76e48d5ca941`: [orchestratorMcp.ts](https://github.com/pingdotgg/t3code/blob/75d3e797622afca4c65833f42f0a76e48d5ca941/packages/contracts/src/orchestratorMcp.ts), [EffectOutbox.ts](https://github.com/pingdotgg/t3code/blob/75d3e797622afca4c65833f42f0a76e48d5ca941/apps/server/src/orchestration-v2/EffectOutbox.ts), [ContextHandoffService.ts](https://github.com/pingdotgg/t3code/blob/75d3e797622afca4c65833f42f0a76e48d5ca941/apps/server/src/orchestration-v2/ContextHandoffService.ts))
