---
translationOf: "agent-operating-system-seven-parts"
sourceHash: "477127456f84a3ca38894f05b43f5e2e6815a899c1d4df6af820dc80532b4dc0"
title: "What Separates Results on the Same AI Model Is the Files and Evals Around It — A Seven-Part Setup for Briefs, Memory, Skills, Evals, and Parallel Agents"
description: "An analysis of Greg Isenberg's practical guide to moving beyond chat windows through seven components—briefs, plain-text memory, skills, evals with self-improvement loops, taste.md, parallel agents, and scheduled routines—along with operational limits."
---

Many people use AI every day yet stop at typing a one-line prompt into a chat box and accepting a passable answer. In a December 2026 practical guide, entrepreneur and investor Greg Isenberg argues that top users rely on the exact same models; their advantage comes from the working setup built around the model, which he breaks into seven concrete parts.

## Pick a Home First, and Keep Assets in Plain Files

Isenberg divides agent tools into two camps: local folder-based tools (such as Claude Code, Codex, Hermes Agent, and OpenClaw) where files live in Git and can be pointed at any model, and cloud-hosted bots (such as Grok Bot) that stay online when your laptop is closed and collaborate in group chats.

Whichever option you choose, the key rule is to **keep your memory, skills, and evals as plain text files in your own folder**. Because the leading model changes every few months, plain files ensure your setup outlives any single tool.

## 1. Brief the Agent Like a New Hire

One-line prompts produce average outputs not because models are weak, but because they lack context. Isenberg recommends a reusable five-part brief plus one closing line:

- **Goal**: What you want and why it matters
- **Context**: Who it is for, existing background, and files to read first
- **Done looks like**: Exact output, format, and length
- **Avoid**: Past mistakes and ideas you already tried and rejected
- **Check your work**: Self-verification steps before showing you the result
- **Closing line**: "Before you start, ask me up to five questions about anything unclear."

That final line catches gaps in your thinking while they are still cheap to fix. Isenberg also recommends dictating briefs by voice (which naturally captures far more context than typing), explicitly asking the agent to disagree with your plan, and fixing the brief itself rather than only hand-editing a weak output.

## 2. Build Memory and Handoffs With Plain Text Folders

Memory does not require a complex database—just a `brain/` folder of concise Markdown files:

- `AGENTS.md` (or `CLAUDE.md` in Claude Code): rules loaded every session (never delete, date new facts, flag contradictions, ask instead of guessing)
- `me.md`, `voice.md`, `facts.md`, `decisions.md`, `people/`, `projects/`, and `inbox.md`

To bootstrap it, have the agent interview you with 25 questions and extract `voice.md` from sent emails or past writing. Keep each file around one page so details are not missed, and run a weekly cleanup to catch stale or conflicting facts.

Inside a single session, long histories cause "context rot." Isenberg recommends one session per task, writing a one-page `handoff.md` (decisions, remaining work, key files, failed attempts) before starting fresh, and delegating mid-task research to subagents so only summaries enter the main context.

## 3. Turn Repeated Jobs Into One-Page Skills

A skill is a one-page plain-English instruction file for a single recurring job. Rather than writing it from scratch, do the job once with the agent, correct it until it is right, and ask the agent to save the workflow, checks, and mistakes to avoid into `skills/[name]/SKILL.md`.

Carefully write the top `description` using the exact phrases you say aloud (since the agent chooses skills from that line), include the *reason* behind rules so the agent can generalize, and test the skill in a brand-new session with zero prior chat history.

## 4. Replace Gut Feel With Evals and Self-Improving Loops

Isenberg calls evals the most important—and most skipped—step. His process:

1. Read the last 30 real runs end to end, marking pass/fail and one line on what went wrong to surface the 4–5 recurring failure modes.
2. Collect roughly 20 real cases (at least a third hard or past failures), storing input and ideal output per folder.
3. Grade with 3–6 strict PASS/FAIL questions rather than a 1–5 scale, using a *different* model as judge and calibrating it against 10 hand-graded runs.
4. Run each case three times to inspect variance, log cost and latency, and keep 5 held-out cases untouched to guard against overfitting.

Once the eval is trustworthy, you can let an agent run an automated improvement loop (up to 20 iterations, stopping at 95%): edit only `SKILL.md`, run the eval, keep improvements, revert regressions, and verify on the held-out cases at the end. Locking the cases and grader prevents the agent from gaming the test.

## 5. Codify Taste With `taste.md` and Build Agency With an Annoyance List

When everyone uses the same models, taste (telling great work from average) and agency (choosing which problems to solve) become the differentiators.

Taste can be written down in `taste.md`—five examples you love, five you hate, Always/Never rules, and one sentence added every time you reject an output. Handing `taste.md` to a reviewer agent tasked with flagging rule violations without rewriting anything scales your standard.

Agency can be practiced by keeping a running list of daily work annoyances and having an agent fix the costliest one each week. Listing in `AGENTS.md` which reversible actions an agent can take autonomously versus which irreversible ones (spending money, messaging customers, deleting data) require approval prevents constant bottlenecks.

## 6. Run Parallel Agents and 7. Connect Tools on a Schedule

Once the foundation works, run two or three independent tasks in parallel using separate `git worktree` checkouts or folders, reserving the strongest model for planning and review while using faster, cheaper models for execution. Review progress in batches twice a day so constant pings do not fragment your attention.

Finally, connect external tools one at a time via MCP or plugins—starting read-only with email and calendar—and schedule recurring routines such as a draft-only morning briefing and a nightly review ("dreaming") that reads the day's sessions and writes proposed memory or skill updates to `brain/proposed/` for morning approval. Keep new routines in draft mode until you agree with ten consecutive outputs.

## Assumptions and Limits of This Guide

Isenberg's seven-part setup turns tacit knowledge into plain files backed by verification loops.

Two practical limits deserve attention. First is **setup and maintenance effort**: reading 30 past logs, curating 20 gold cases, and running weekly memory cleanups require disciplined human work; skipping them risks amplifying stale memory and weak rubrics inside automated improvement loops.

Second are **security and permission boundaries**: connecting agents to email, calendars, and scheduled triggers exposes real-world systems to prompt injection and unintended actions. While Isenberg notes storing credentials in vaults and requiring approval for irreversible actions, team deployments require stricter technical guardrails such as sandboxing and audit logs.

Even so, starting with Isenberg's minimal recommendation—creating a `brain/` folder today—offers a concrete first step from one-off chats toward a compounding personal or team system.

## References

- Greg Isenberg, [How to get dangerously good with AI agents (Claude, Grok Bot, Gemini etc)](https://x.com/gregisenberg/status/2128546860163879229) (X Article, December 3, 2026)
