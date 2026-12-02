---
translationOf: "agent-work-and-verification"
sourceHash: "9fb764b8279bdce2d3b1147356098e667d83f3818788095efe91f7dcfdbcb040"
title: "Who Verifies Work Delegated to Agents, and How — Checking Less as Things Go Well, and Habits of Verification"
description: "When tests pass on code written by an AI agent and the summary says 'Done,' what has a human actually verified? Drawing on Addy Osmani's arguments, this post organizes the problem of verification fading as models improve—along with cognitive surrender, comprehension debt, intent debt, verification habits, how to read diffs, and the accountability that remains on the human side."
---

Tests pass on code written by an agent, and the summary says "Done." Having read that, what has a person actually verified?

As models improve, obvious mistakes become rarer. Most of the output is well written, mostly right, and gives no reason to look twice. What stops us from checking is not when things go wrong, but when things go well.

## Contents

- [Checking Less as Things Go Well](#surrender)
- [Questions Before Asking and After Receiving](#questions)
- [What a Green Check Proved](#verification)
- [Agent Decisions Beyond the Diff](#review)
- [Understanding Shown in Prompts and "Intent Debt"](#intent)
- [Accountability Cannot Be Handed Off](#accountability)
- [Bringing This Into Daily Workflow](#practice)
- [References](#refs)

## Checking Less as Things Go Well {#surrender}

No matter how many agents you line up, you still have only one pair of eyes to look at their output. And because this way of working feels comfortable, it is easy to let your guard down. Addy Osmani addresses this problem head-on in "[Critical thinking when agents do the work](https://x.com/addyosmani/status/2117512471930167377)." He is a supporter of agents and is not saying not to use them. His position is that precisely because delegation has become so easy, we need to deliberately build thinking back into our day.

Osmani describes delegation in three stages:

- **Offloading**: You hand the work to AI, but continue to own the outcome as yours. He says you can do this all day long.
- **Deferral**: The tool's output becomes your next input as-is. The result is no longer treated as a hypothesis.
- **Cognitive surrender**: Before you realize it, the AI's output becomes your own thinking, and you feel no need to check it.

"Cognitive surrender" is a term from Steven Shaw and Gideon Nave at Wharton. Each step down the ladder is small and looks reasonable. The previous answer was good, so next time you skim. The time after that, you only check the outline. Then someone asks about a particular line, and you cannot explain it even with the agent's help.

When this happens in code, Osmani describes it as "comprehension debt"—a term he attributes to Jeremy Twei. The code is clean and the tests pass. When a change becomes necessary, you discover that no one actually understands it.

Still, Osmani is not asking for the impossible. You cannot hold an entire large codebase in your head, and he notes that even the Claude Code team rebuilds understanding on demand by having Claude explain the relevant parts as needed. What matters is not keeping the whole thing in mind all the time, but being able to reconstruct understanding locally when required—and knowing what you do not hold.

His criterion for what to hand off is concrete as well. Osmani writes that he left the choice of a recording venue among three similarly rated hotels entirely to AI, because being wrong is cheap. He does not hand off decisions about how to spend money, what to build, which changes affect which users, or whether something is safe to ship. Where mistakes are cheap, hand it over; where other people will bear the consequences, keep the thinking in your own hands.

## Questions Before Asking and After Receiving {#questions}

Osmani asks himself six questions:

1. **Did I form a hypothesis before asking?** For anything non-trivial, write down what you expect the answer to look like beforehand. It is fine if you turn out to be wrong. Once you read a well-written response, it becomes much harder to imagine other possibilities.
2. **Am I asking for help thinking, or handing off the thinking itself?** Either can be fine, as long as you know which one you are doing.
3. **If this were wrong, what would have to be true?** Go check that. An actual test you can run is worth far more than a model's self-reported confidence.
4. **Have I heard counterarguments from another angle?** When taking a strong stance on a question with no single right answer, have multiple models argue the opposite side, read them, and then form your own view.
5. **Would I feel confident presenting this to whoever ends up maintaining it?**
6. **What have I stopped practicing?** If you are going to let something go, let it go intentionally.

## What a Green Check Proved {#verification}

At the center of this is verification. Osmani sees the bottleneck as having shifted from writing code to verifying that it is right. If you give an agent ways to check its own work, it will make changes, run tests, read the output, and iterate—all before a human ever looks at it. Human work shifts from reading line by line to building these loops and inspecting the evidence.

Even so, Osmani goes on to warn that verification itself can be surrendered. "Is there evidence supporting this conclusion?" quietly turns into "Did the checks turn green?" Because agents can generate tests cheaply in bulk, plenty of green checkmarks pile up. If a test is written under the same misconception as the feature, even broken functionality will pass. A green check only reports on one property, yet it is easy to assume it covers everything.

The habits that follow from this are:

- When a check turns green, ask what it proved. Then ask what it did not prove.
- Decide what "verified" means beforehand. Afterward, you can rationalize almost any result.
- Draw the line for "done" using tangible artifacts: passing tests, screenshots, logs, or traces.
- When a completion notice arrives, look at the commands that were run and their output before reading the summary.
- Build self-critique by a subagent running in a separate context into the loop so it runs every time, not just when you happen to remember.
- Ask at the end: "What am I missing?"

The same applies outside of code. If an agent summarizes 50 customer calls, check two or three of the source transcripts. Take one figure behind a proposal and verify the math.

As a rule of thumb for how deeply to look, Osmani quotes a line from the Claude Code team's write-up on code review: if you cannot articulate what the checks might miss, ask for a real review rather than a quick stamp. [claude.dev](https://claude.dev/blog/solving-code-review-at-anthropic/)

## Agent Decisions Beyond the Diff {#review}

A 600-line pull request arrives; you skim the structure, the variable names look reasonable, the tests pass, so you approve it. Yet buried in the middle is a subtle reordering inside a transaction boundary, or a flipped default for an edge case you had not considered. Osmani writes that this may count as reviewing, but you are only looking for things you already knew you might find.

What he recommends is reading the diff as if an AI did not write it, and looking at the decisions behind the diff. Over a long session, an agent makes dozens of small decisions: defaults, things left out of scope, which requirement got reinterpreted when two clashed. Since none of that shows up in an "everything went fine" summary, have the agent list the decisions it made and the assumptions it relied on. Then test yourself. Pick a few lines at random and ask what this line is doing. For a document, close it and try writing down the main argument from memory.

Osmani is also blunt about volume. He calls the gap between how much agents can produce and how much you can responsibly put your name on "the orchestration tax." If finished work is piling up faster than you can review it, adding more sessions will not solve it. Either tighten your checks to reduce what needs human review, or slow down.

## Understanding Shown in Prompts and "Intent Debt" {#intent}

Human brainpower has shifted from the middle of the work to the beginning and the end. At the beginning is the prompt.

Previously, if you made a vague request, someone would ask a clarifying question and make you realize you had not thought it through yet. Agents usually do not push back. They fill in the blanks and hand back something that looks finished. Osmani calls this "intent debt"—a state where artifacts keep piling up while the goals, constraints, and rationale behind them are never written down anywhere. No one else can pay down this debt for you, because intent can only come from you.

As a practical habit, he suggests writing a brief for your request in your own words before asking for help: who the audience is, what is out of scope, and what "done" looks like. If two rounds of tweaks do not get you there, stop patching around the edges and rewrite the request. If you are not sure what is unclear, have the agent interview you.

He also warns against passing inputs secondhand. When each agent only receives the previous agent's summary, the third agent has never read the original document.

You also need to hold your own standard for output. Everything comes back cleanly formatted and confident in tone, so polish is no longer a useful signal. Osmani writes that he will not ship anything he would hesitate to put his name on. When something falls short of the bar, he encodes why into shared configuration, hooks, or tests so the same mistake does not happen twice.

## Accountability Cannot Be Handed Off {#accountability}

Osmani raises the counterargument he expects readers to have: in a year or two, models will catch everything you can catch anyway, so what is the point of maintaining those skills?

Osmani concedes that may be true for much of detection, noting that he himself has argued for pushing detection toward agents. Yet he sees two reasons it still matters. Someone still has to take final responsibility for what ships. And deciding how much to trust an agent on a given task is itself a judgment call—one that requires staying close to the work to keep calibrated, because the places where models fail keep shifting.

Here Osmani cites the "paradox of supervision" from an Anthropic report studying its own engineers and researchers: using Claude well requires supervision, and supervising Claude requires the very coding skills that over-reliance on AI may erode. [Anthropic](https://www.anthropic.com/research/how-ai-is-transforming-work-at-anthropic)

What to build, why it is worth building, who it affects, and what trade-offs are acceptable—these are not questions a better model will solve for you, Osmani says. You can hand off the work, and much of the auditing. You cannot hand off accountability.

## Bringing This Into Daily Workflow {#practice}

Among the daily habits Osmani suggests are writing code without agents once a week, listing once a month what you have stopped doing and deciding which parts are fine to let go, and scheduling dedicated time to verify machine output. He also notes that you do not have to follow all of them rigidly—just adopt what fits the way you work.

One practice he points to that you can start right away is simple: write down what you expect to happen before asking, and once the agent finishes, write down one thing the agent did not check.

Many of Osmani's habits can be moved into systems as soon as you notice them. Osmani himself recommends recording why something missed the bar in shared configuration, hooks, or tests. Because human attention cannot be parallelized simply by adding more sessions, the more you push oversights you catch once down into code and evaluations that check automatically next time, the more judgment you preserve for heavy decisions. What still cannot be pushed down into systems are the calls on what counts as success, who gets hurt when something goes wrong, and whose name goes on the outcome.

For building reliability into structures outside the model—such as tool contracts, bounded loops, custom evaluations, and CI gates—I have organized those patterns in [Putting Agent Reliability in Code and Evals](/knowdes/agent-design-and-evals), drawing on Google Cloud Tech's video and design guide.

## References {#refs}

- [Stanley's post (November 29, 2026)](https://x.com/Stanleysobest/status/2126950467368579172)
- [Addy Osmani, "Critical thinking when agents do the work" (November 3, 2026)](https://x.com/addyosmani/status/2117512471930167377)
- [Addy Osmani, "Cognitive Surrender"](https://addyosmani.com/blog/cognitive-surrender/)
- [Addy Osmani, "Comprehension Debt"](https://addyosmani.com/blog/comprehension-debt/)
- [Addy Osmani, "The Intent Debt"](https://addyosmani.com/blog/intent-debt/)
- [Addy Osmani, "The Orchestration Tax"](https://addyosmani.com/blog/orchestration-tax/)
- [claude.dev, "How the Claude Code team does code review"](https://claude.dev/blog/solving-code-review-at-anthropic/)
- [Anthropic, "How AI is transforming work at Anthropic"](https://www.anthropic.com/research/how-ai-is-transforming-work-at-anthropic)
