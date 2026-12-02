---
translationOf: "claude-code-review-at-agent-scale"
sourceHash: "9ae488041b54007e54eb27ea8b48f8ec9249952e017166152620b876e976197a"
title: "When AI Writes 90% of the Code, What Does Code Review Protect? — The Claude Code Team's Six-Layer Checks, Convergence Design, and Human Approvals"
description: "An analysis of the code review process published by Anthropic's Claude Code team: pre-PR verification, six layers of automated and human checks, convergence design to stop infinite agent loops, risk-tiered human approvals, and the limits of the approach."
---

When AI agents write roughly 90 percent of a codebase, traditional code review—where a human reads every pull request line by line—breaks down physically. In Anthropic's monorepo, daily merged changes rose from roughly 2,500 in May 2026 to over 30,000 in September. Claude Code lives in a separate repository, yet faces similar pressure: between June and September 2026, merged pull requests more than doubled.

Even so, the Claude Code team did not abandon code review. In an October 2026 engineering post by Addy Osmani, Morgan Westlee Lunt, and Qing Wang, the team reports that by automating most reading and optimizing for human time and attention, they cut the share of pull requests requiring a revert by more than 40 percent over the same period in which merged PR volume more than doubled.

## Reframing the Question From "Did Someone Read It?"

Code review serves two broad purposes: catching and fixing bugs before they ship, and building a shared understanding of the codebase across the team.

For the first purpose, the Claude Code team treats "did a human read the code?" as an imprecise proxy. The question they ask instead is: "What could go wrong with this change, and which check—automated or human—is the right one to catch it?"

Reframing the question also changes when review happens. Rather than acting as a final gate after code is written and a PR is opened, review runs continuously inside the workflow like a spellcheck while writing. Most changes are reviewed and fixed by Claude at least once before a human is asked to look.

The scarce resource the team optimizes for is human time and attention, counted on both sides of the ledger:

- Time spent reviewing code
- Time spent fixing bugs and incidents introduced by bad code

Cutting the first without cutting the second does not save human time; it only relocates it. The team therefore aims for most PRs across the Claude Code repositories (CLI, desktop, web, and mobile) to merge with at most one human in the loop—who may be the author—while tracking human approvals per PR (median and 95th percentile), human comments, and human wait time. Revert and incident rates serve as the guardrail.

## Six Layers and Rollback From Author to Production

Instead of relying on a single approval gate, the Claude Code team runs changes through six layers of checks backed by a rollback mechanism. Every layer is assumed to miss some bugs; the few that slip through all layers are undone quickly.

### 1. Pre-PR Verification and Fixing Issues at the Source

Most review happens before a PR exists. The team gives Claude something runnable—tests, a build, or a screenshot to compare against a design—and asks it to show the output rather than simply declaring the task done. A subagent with fresh context then reviews the diff.

Boris Cherny, who created Claude Code, estimates that giving Claude a way to verify its own work is the single biggest lever for quality, improving output by a factor of two to three. Verification varies by domain, from running a bash command or test suite to testing an app in a browser or device simulator.

Before opening a PR, engineers also run internal skills for bug hunting, diff simplification, end-to-end validation, and design-guideline checks. When the automated reviewer repeatedly flags the same issue, the team fixes it at the source—in a skill, a lint rule, or instructional files:

- `CLAUDE.md`: A concise project guide covering stack, conventions, goals, and non-goals. Because every review loads it, large repositories keep it brief and link out to other docs. The reviewer flags both convention violations and changes that render a line in `CLAUDE.md` out of date.
- `REVIEW.md`: Written by code owners to tell the reviewer what matters in their area. Good ones are brief and define what failure looks like in that repo (for docs, "it lies"; for config, "it misroutes"), cap nitpicks, list paths to skip, require file and line references rather than guesses, and ask for a top-level summary with a count and a plain statement when there is nothing to fix.

### 2. AI Review on Every Pull Request and Noise Reduction

Every PR receives a Claude review before a human looks. It reads the diff against the entire repository and the PR's stated intent to check whether the change solves the problem, fits the system, and avoids breaking other areas. On bug fixes, it looks for the root cause.

The public product is Code Review for Claude Code (available on Team and Enterprise plans), alongside a lighter local `/code-review` command. Since the research preview launched, the share of internal PRs receiving substantive review comments rose from 16% to 54%. Most PRs over 1,000 lines receive findings, while most small PRs come back clean. Admins can configure repositories to Quick, Standard, or Deep modes.

Before findings reach a human, multiple agents vet them:

1. Multiple agents run in parallel to hunt for bugs.
2. A separate group votes on each finding, posting only those with enough agreement.
3. Findings limited to style, diagnostics, or cleanup are filtered out (after A/B testing the filters on internal PRs).

Remaining findings appear as inline comments sorted by severity and tagged `Important`, `Nit`, or `Pre-existing` (so authors are not blamed for bugs they did not introduce). Every finding must be addressed—either fixed or resolved with a reason. Often an agent pushes a fix overnight so the author returns to a PR that has already passed another review round.

### 3. Blocking Security Review

An automated security review runs alongside bug review. A PR cannot merge while any finding from either review remains open. False positives are cleared by closing the thread with a short reason, and findings auto-close when a subsequent commit resolves the issue. Teams can replicate this setup with the open-source security review GitHub Action or `/security-review`.

### 4. Blocking CI Checks and PR Templates

Standard CI—lint, type checks, cross-platform tests, and builds—blocks merges. A typical CLI PR runs dozens of checks before anyone looks at it. The PR template asks how the change was tested and how to revert it; Claude can draft the answers, but the human who requested the change signs off on them.

### 5. Risk-Tiered Human Approval

Because a documentation fix and an auto-updater change carry different risk, required human approvals scale with risk:

| Risk Tier | Examples | Required Human Approvals |
| --- | --- | --- |
| Low | Docs, copy, internal-only features, additive changes behind a flag | None required once automated review and security checks pass |
| Medium | Ordinary product changes, and sensitive areas such as caching, the auto-updater, or system prompts | 1 person |
| High | Highest-risk code, plus a small set of paths that always require two people | 2 people |

Four design choices govern this tiering. First, the change—not the author—sets the tier. A classifier assigns the risk tier, and a second classifier checks whether a specific change still needs another human even when its tier does not. Paths marked sensitive by owners and any CI workflow file always require human approval.

Second, relaxed approval paths apply only to authors on the repository's trusted list (mostly the owning team); outside contributors need a second approver. Third, agent approvals never count as human approvals; on an agent-authored PR, the human directing the agent counts as one of the required reviewers and owns the change. Fourth, an approval covers a single commit; if an agent pushes new commits or someone resolves a merge manually, the PR must be reapproved.

### 6. Merge Queue, Staged Rollouts, and Fast Rollback

A merge queue re-runs all checks on `main` with the change applied, preventing two individually green PRs from combining into a broken `main`. New features typically ship behind feature flags to Anthropic employees first, where heavy internal usage catches regressions before external users see them. Public releases go to the `latest` channel first, with `stable` trailing behind.

For mistakes that still get through, the team relies on feature flags that disable without a deploy, a weekly on-call rotation, and revert and incident dashboards. Incident reviews ask which layer should have caught the bug. Slowing down can lower error counts, but mainly because less work is done overall; the team prioritizes getting faster at detecting and fixing problems.

## Improving the Reviewer and Designing for Convergence

The automated reviewer is treated as a system to be evaluated and improved continuously.

The team collected past incident-causing PRs along with their fix-forwards and reverts, had engineers familiar with the codebase verify each bug and its location, and turned that set into a daily evaluation benchmark. Every new incident expands the set.

Because raising recall is easy if noise is ignored, the team also measures noise by classifying how humans respond to every comment—fixed, rejected as wrong, clarified as intentional, or dismissed as unimportant—and by running the reviewer on known-clean PRs to see how often it suggests harmful changes. The stated priority is catching real bugs first and cutting review rounds second.

Noise is especially expensive when the author is an agent. A human can wave off a nit in seconds, whereas an agent tries to fix it, creating another commit and triggering another review cycle.

Left unchecked, an agent author and an agent reviewer can loop indefinitely. One CLI PR cycled more than 50 times overnight before a human stopped it manually. Running `git blame` on what the reviewer kept flagging showed that roughly 59% was code already present on the first pass: the reviewer was rarely finding new bugs, just surfacing a few more old ones each round.

The team therefore added rounds-to-pass alongside recall and changed re-review to converge:

1. **Round cap**: After three rounds, the reviewer asks the author to step back and reconsider the approach.
2. **Diff-only re-review**: After the initial passes, re-review only the newly added diff.
3. **Flag the class of bug**: Report the pattern rather than a single line so the author fixes every instance at once.
4. **No repeated findings**: Stop re-reporting issues already posted, and run review agents nightly over the existing codebase to catch old bugs before they surface in unrelated PRs.

## Five Jobs That Stay Human, and a New Way to Share Context

Even after automating routine bug hunting, five responsibilities remain firmly human:

- **Deciding whether to build it**: Direction, taste, and scope. Even teams that consider their review bottleneck solved keep human review for external changes to ask whether the work should exist at all.
- **Auditing high-risk code**: Billing, auto-updaters, CI workflows, and other areas where failure is expensive.
- **Architecture review**: Design choices that set patterns others will copy.
- **Reading the evidence**: Test output, commands run, screenshots, and reviewer comments. If you cannot articulate what the automated checks would miss, you need a real review rather than a quick approval.
- **Owning the outcome**: A person is accountable for every shipped change, regardless of who typed it.

What about code review's second job—spreading codebase understanding across the team? The Claude Code team has no formal process for it, because they do not believe anyone needs a complete mental model of the codebase in their head.

When someone wants to understand a slice of the codebase, they ask Claude to generate an explainer for that exact area. It takes minutes, reflects the current code, and some engineers have Claude build a small visualization tailored to how they learn. Reading an explainer for the module you are about to change teaches far more than reading trivial one-line diffs. Working by default in open Slack channels complements this by keeping teammates' ongoing work visible.

This culture is anchored by the norm "you land it, you own it." Because changes are small and reversible in minutes via flags or reverts, having the person with the most context fix a regression does not spiral out of control. Lower code-writing cost also lowers the emotional cost of closing a PR when someone in a channel points out a better path—provided direction changes happen early in the thread rather than as a late block on a finished PR.

## Adoption Steps, Assumptions, and Limits

The Claude Code team notes that most pieces of this workflow can be adopted with existing tools:

- **Before the PR**: List runnable checks in a short `CLAUDE.md` and run formatters and linters via hooks. Use `/code-review`, `/security-review`, or a fresh-context subagent locally, and move recurring comments into `REVIEW.md`.
- **On every PR**: Require CI and add Testing, Risk, and How to revert sections to the PR template. Roll out an AI reviewer on one repository first, tune `REVIEW.md` for a few weeks, and require all review threads to be resolved before merge. Match review depth to risk and cap review rounds.
- **Approval and post-merge**: Define change-based risk tiers starting strict and loosening with evidence. Protect auth, billing, CI, release, and installer paths with `CODEOWNERS` and branch protection, and never let bot approvals replace required human ones. Add a merge queue, feature flags, internal dogfooding, staged rollouts, one-step reverts, and incident-based evals, while tracking human time against revert and incident guardrails.

Before copying this blueprint directly, teams should account for several assumptions and limits.

First is Anthropic's own environment. As Anthropic notes in its related post on redesigning source control (Scion), the company can spend far more tokens internally than most organizations, and its entire staff heavily dogfoods Claude Code every day. Relying on internal usage to catch regressions before external launch does not transfer directly to B2B products with thin internal usage or embedded systems.

Second, key safety valves are not yet complete. The Claude Code team does not yet have automated circuit breakers that tighten approval rules when revert or incident rates rise; noticing bad merges still depends on authors and on-call engineers watching dashboards. Engineers on the team have noted they want circuit breakers before moving more changes to zero-human merges.

Third are the inherent limits and compliance constraints of AI review itself. As the Claude Code documentation explicitly states, AI review can miss bugs and security vulnerabilities, and a clean review does not guarantee error-free code. As of December 2026, hosted Code Review is also unavailable for organizations using Zero Data Retention (ZDR), HIPAA configurations, BAAs, or customer-managed encryption keys (CMEK).

In an era of high-volume agentic coding, code review is shifting from a ritual of humans reading every line to a system combining layered automated checks, converging AI review, risk-scaled human judgment, and fast rollback. Where each team draws the line between automation and human sign-off depends on its cost of failure and speed of recovery.

## References

- Addy Osmani, Morgan Westlee Lunt, Qing Wang, [How the Claude Code team does code review](https://claude.dev/blog/solving-code-review-at-anthropic/) (claude.dev Blog, October 15, 2026)
- Addy Osmani, [How the Claude Code team does code review](https://x.com/addyosmani/status/2114604912520921136) (X Article, October 26, 2026)
- Anthropic Engineering, [Redesigning source control at Anthropic](https://www.anthropic.com/engineering/redesigning-source-control) (October 13, 2026)
- Claude Code Docs, [Code Review](https://code.claude.com/docs/en/code-review)
- Boris Cherny, [Claude Code verification tip](https://x.com/bcherny/status/2007179861115511237) (X, January 2, 2026)
