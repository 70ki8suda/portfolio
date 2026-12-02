---
translationOf: "agent-engineering-setup"
sourceHash: "339683cfd9e3d8907598fd49cab205ce6d05a6617bcc0e5c104f26e30f6988e3"
title: "Fixing Agent Mistakes with Checks and Structure, Not Reminders — Reading Lauren Tan's Talk and the pstack Configuration Suite"
description: "At the November 2026 AI Engineer Code Summit, Lauren Tan (poteto) discussed how to maintain code quality while having AI agents write large volumes of code. This post examines the talk's approach—turning corrections into lint rules and architecture, and having agents verify their own work with video and screenshots—alongside the workflows documented in her public configuration suite, pstack (model assignment, task routing, parallelization, and overnight runs)."
---

When you have AI agents write code, the volume increases. The problem is that humans cannot review all of that volume. In a November 2026 talk, Lauren Tan explained an approach where, instead of adding another reminder to a prompt every time an agent is corrected, you fix the codebase itself. Her public configuration suite, "pstack," sets out procedures that translate that approach into day-to-day work.

This post organizes the ideas presented in the talk alongside the procedures documented in the pstack README and guides.

The video of the talk is embedded at the [end of the article](#videos).

## Table of Contents

- [Who Gave the Talk, and What Was It About?](#talk)
- [The Inverted Pyramid of Trust](#pyramid)
- [The Codebase Is the Largest Input to the Agent](#codebase)
- [Turn Corrections into Checks](#correct)
- [Have Agents Verify Their Own Work](#verification)
- [pstack: Day-to-Day Workflow](#workflow)
- [Isolation for Running in Parallel](#parallel)
- [Running While Humans Are Away](#overnight)
- [The Numbers Shown in the Talk, and How to Read Them](#results)
- [If You Apply This to Your Own Environment](#apply)
- [References](#sources)
- [Talk Video](#videos)

## Who Gave the Talk, and What Was It About? {#talk}

The talk is titled "All Code Is Slop (Except Mine)." It was delivered at the AI Engineer Code Summit and published on the organizer's YouTube channel on November 14, 2026. It runs about seventeen and a half minutes.

The speaker, Lauren Tan, goes by the handle poteto. At the start of the talk, she introduced herself as working on Grok Bot at SpaceXSI. The organizer's lower-third lists her title as Principal Engineer. According to the pstack README, she has worked at Meta, Netflix, and Cursor, and is a member of the React core team involved in developing the React Compiler. The talk features both examples of failures she experienced at Cursor and current practices at Grok Bot.

The core argument of the talk is laid out in the first few minutes. Tan stated that in the previous month she had personally shipped around 3,000 pull requests (PRs) to production. Anyone can produce large volumes of code using agents. Therefore, in Tan's view, the job of a software engineer has become finding ways to maintain—or even raise—code quality while dramatically increasing productivity. The key to that, she says, is trust: not trusting agents blindly, but investing in the environment where agents work so that you can trust them to do the right thing. She also noted that it took six months to reach this point. ([Talk: 0:31–](https://www.youtube.com/watch?v=O_zcc6Xl12g&t=31s))

## The Inverted Pyramid of Trust {#pyramid}

Tan used an inverted pyramid diagram to show where to spend your time. The higher a layer is, the wider it is—and the earlier you should invest in it.

| Layer | Contents | Nature |
| --- | --- | --- |
| Codebase | API design, architecture, refactoring | Constraints that do not rely on judgment. Constrain agent behavior through the code itself |
| Static analysis | Lint, types, compiler, various tests | Constraints that do not rely on judgment. Mechanically block violations of rules written as checks |
| Verification | Runtime verification, formal verification | Find bugs and confirm that required properties hold |
| Prose | Rules, skills, AGENTS.md | Write down only what requires judgment |
| Human review | What remains at the end | Narrowest layer |

Tan positions the top two layers as deterministic constraints that do not rely on judgment. She explained that these two layers restrict what an agent can do, so that doing nothing special still leads to the right way of working. Written instructions are layered on sparingly, only for things that require judgment. ([Talk: 2:03–](https://www.youtube.com/watch?v=O_zcc6Xl12g&t=123s))

This reverses the order of writing an instruction document and then patching gaps by adding more text to the document. Tan's diagram places prose second from the bottom.

## The Codebase Is the Largest Input to the Agent {#codebase}

An agent's output is determined by its inputs. And one of the largest inputs is the codebase itself. From this, Tan derives how corrections should be made: when correcting an agent, before adding a line to rules or AGENTS.md, ask whether it can be turned into a deterministic check. Because if it is in code, the same result is reproducible and reliable. A slide read "code is memory." ([Talk: 3:01–](https://www.youtube.com/watch?v=O_zcc6Xl12g&t=181s))

Tan compares the codebase to a garden. In 2024, she would come into work and review around three PRs from colleagues. Now that number is around 300. Code arrives like an unbroken stream and grows like a living organism. The constraints and guardrails engineers put in place serve as the trellis supporting that growth.

Weeds also grow in a garden. Workarounds, bad patterns, outdated code, and technical debt get copied by the next agent, because they look like established patterns in that codebase. Once copied, the probability of being copied again rises further. That is why Tan's policy is to keep the codebase as clean as possible so that agents always copy good examples.

The talk gave four concrete examples.

**Ban things that require subtle judgment.** The Grok Bot team built a client framework called Dune. According to Tan, it is nothing technically novel—something like Next.js for Electron apps. What sets it apart is that lessons learned from building desktop apps are baked in as constraints and lint rules. For example, React's `useEffect` requires subtle judgment to use correctly, and agents are not good at using it well. So they banned its use in product code and allowed it only in a tiny internal part of Dune. Tan stated that this entire class of problems disappeared and no longer needed to be caught in code review. ([Talk: 5:00–](https://www.youtube.com/watch?v=O_zcc6Xl12g&t=300s))

**Communicate context through directory structure.** According to Tan, at Cursor—an Electron app—agents would frequently import main-thread code into the rendering side, causing performance degradation. At Grok Bot, they placed two directories at the top level and forbade cross-imports using dependency-graph analysis and lint rules. A slide noted that even type imports are disallowed, and shared types go into a separate directory. ([Talk: 6:00–](https://www.youtube.com/watch?v=O_zcc6Xl12g&t=360s))

**Band-aids spread.** At Cursor, agents liked to use timers such as `setTimeout` as quick fixes. Behind this was a mismatch between VS Code's imperative style and React's declarative style. According to the timeline on the slide, a single timer was added on September 9 to fix a flicker; the agent reasoned that fixing the root cause would be too large a change. By October 3 it had been copied into a shared module, and by October 17 there were 183 timers. The app became sluggish. ([Talk: 7:20–](https://www.youtube.com/watch?v=O_zcc6Xl12g&t=440s))

**Comments become an escape hatch.** Tan says the worst part of the timer example was that agents wrote lots of comments explaining why the quick fix was justified. At Grok Bot, they banned 99% of comments. There are four reasons: comments go stale quickly; humans rarely read them; they give agents a place to make excuses for avoiding the harder, correct approach; and they cannot be enforced. Leaving a note telling the next agent "don't do this" is not reliable, she pointed out. On a bar chart in the slide, the count dropped from around 66,000 on July 31 to around 1,200 by the time of the talk. Nor is this limited to comments: Tan also noted that agents write excuses into docs and rules too, and can treat minor corrections as absolute rules. ([Talk: 8:15–](https://www.youtube.com/watch?v=O_zcc6Xl12g&t=495s))

## Turn Corrections into Checks {#correct}

Tan summarized the principle common to all four examples like this: every time you correct an agent, turn that correction into a deterministic check—or change the API design or architecture so that class of problem cannot occur. Attach helpful error messages to lint rules that tell the agent to fix the root cause. Repeating this shrinks what has to be watched for in code review. Eventually, there is nothing left to watch for, and agents can merge most of their own PRs—that is the outlook. ([Talk: 9:01–](https://www.youtube.com/watch?v=O_zcc6Xl12g&t=541s))

In pstack, there is a skill called `/correct` that turns this principle into a procedure. Its underlying premise is quite pessimistic: every contributor is an agent that looks only at the file it has open, copies the nearest example, and takes the shortest path that compiles. Under that assumption, you design the repository so that a change that looks right from a single file is also right for the repository as a whole.

The procedure is as follows:

1. Read recent commits, reverted commits, review comments, agent instruction files, and comments explaining workarounds, and group mistakes into classes. Anything that has happened twice counts as a class.
2. Fix each class at the highest layer where it can take effect. From top to bottom, the layers are: architecture, types, lint or CI checks, tests, and prose.

| Layer | What to do (from `/correct`) |
| --- | --- |
| Architecture | Establish a single owner of state. Have one way to do things. Hide internals so wrong imports fail. Delete old patterns and dead code that an agent might copy |
| Types | Make bad states unrepresentable. If they still compile, add a lint or CI check. Include the name of the file or function to use instead in the error |
| Tests | Verify behavior. Fix or delete tests that pass even when behavior breaks, or fail on purely internal changes |
| Prose or rules | Last resort: write down only what requires judgment, since nothing fails if prose is skipped |

3. Starting with the most frequent class, fix one class per commit. Confirm that the new check fails on a mistake that actually happened in the past.
4. Keep a table in the agent instruction file pairing each rule with what enforces it. When corrected, fix it and add the rule. If a rule already existed without enforcement, that counts as a repeat, so fix it at the highest layer in the same change. Remove rules from the table once the mistake becomes impossible.

One of pstack's own principles states the same idea concisely: when you notice yourself writing the same instruction twice, encode it as a lint rule, runtime check, or script rather than adding more prose. If structure alone can fix it, fix it with structure alone. Prose instructions are a symptom.

For comments, there is a skill called `/no-comments`. According to the README, it strips comments before review by spawning a read-only subagent that inspects only comments. If it finds comments stating constraints—such as "do not delete" or "check with so-and-so before changing"—it proposes replacing those constraints with types, runtime checks, tests, or lint rules.

## Have Agents Verify Their Own Work {#verification}

The third layer of the inverted pyramid is verification. Tan stated that her team's code review has shrunk to inspecting verification artifacts: videos, screenshots, diagrams, and formal verification results. ([Talk: 9:40–](https://www.youtube.com/watch?v=O_zcc6Xl12g&t=580s))

### Run and Verify

The most basic form is enabling agents to run the code themselves. You give agents the same debugging tools human developers use; Tan cited the Chrome DevTools Protocol as an example.

Tan's team's verification skill has two parts.

One is a "feature map"—an inventory of the app's features from the user's perspective. Tan described it as something like a sitemap. With this in place, when you refer to "that thing in the left sidebar," the agent does not have to guess. Humans and agents can use the same vocabulary.

The other is a dedicated CLI. Rather than having agents write throwaway scripts every time to operate the app, commands are packaged into a fixed CLI. This uses fewer tokens and makes the CLI itself testable. A slide showed three example commands: clicking an element specified by name, retrieving screen state, and saving a screenshot. ([Talk: 10:02–](https://www.youtube.com/watch?v=O_zcc6Xl12g&t=602s))

In pstack, `/create-verification-skill` generates these components. According to the guide, the skill inspects the repository before asking a human any questions. It determines what users interact with, how to start the app locally, how it can be driven, and what counts as evidence of behavior, asking the human only what cannot be learned from code. The output is a verification skill placed inside the project, containing steps for startup, health checks, interaction, evidence, and cleanup, along with a feature map stating what counts as working for each feature. Before handing over the generated skill, it runs through startup to cleanup end-to-end once to verify it works; if that check fails, the output is discarded.

The guide recommends treating this verification skill as infrastructure rather than a one-off: commit it to the repository so humans and agents drive the app the same way. Because the feature map goes stale as the app changes, the workflow runs `/maintain-verification-skill` at least once a day, ideally on a schedule.

The guide also lists criteria for an agent-friendly CLI:

- A small number of composable commands
- `--dry-run` for destructive operations
- Subcommands that reveal capabilities progressively
- Error messages that state what to do instead
- Detailed `--help`
- Machine-readable output such as JSON

### Formal Verification and UI Property Testing

Tan's team has recently begun using formal verification as well. They model-check key user flows in TLA+; as an example, she mentioned notifications across multiple devices and platforms. In Lean, they prove selected algorithms—checking, for instance, that their custom virtual-scrolling library does not flicker or jitter. Tan cautioned that they are still experimenting with this: while it has already caught several bugs, they treat it not as a silver bullet, but as another layer added to the environment. For the UI, she noted they have also started property-based testing using a library called Bombadil. ([Talk: 10:50–](https://www.youtube.com/watch?v=O_zcc6Xl12g&t=650s))

The pstack guide narrows where formal verification should be used: code where bugs are costly and ordinary tests struggle to cover failure conditions, such as concurrency, retries, state machines, and parsers. `/create-formal-verification-skill` verifies a single property at a time, and demonstrates that intentionally broken code violates that property—on the grounds that a check you have never seen fail proves nothing. It also notes that passing means the property holds within the model and defined scope, not as a guarantee of the entire system.

`/statechart`, introduced in the talk, is a skill that draws user-visible state diagrams from verified models, allowing people who decide behavior to check it visually rather than reading specifications.

### Most Tokens Go to Verification

Tan quoted another engineer's post to illustrate the weight of verification. Six months earlier, that engineer had written that they could not trust agents because subtle bugs crept into AI-generated PRs. Six months later, they wrote that 70% of their daily tokens go toward verification. Tan herself said that most of her tokens are spent on verification. ([Talk: 11:51–](https://www.youtube.com/watch?v=O_zcc6Xl12g&t=711s))

What Tan emphasized is that none of the techniques used there are new. All of them are long-standing software engineering tools that were simply too expensive to understand, write, and maintain. Agents drastically lowered that cost. In Tan's view, that is why we are now entering a golden age of testing and verification.

## pstack: Day-to-Day Workflow {#workflow}

From here on, the steps come from the pstack README and guides. pstack is distributed as a plugin for Cursor under the MIT license; the version at the time of reading was 0.15.42. The README also includes instructions for using it in Claude Code, noting that some skills live in separate plugins and steps using Cursor-only features are skipped in Claude Code.

### Installation and Model Assignment

According to the README, installation in Cursor is running `/add-plugin pstack` in chat. In Claude Code, you add the marketplace with `/plugin marketplace add cursor/plugins` and install it with `/plugin install pstack@cursor-plugins`. Because Claude Code prefixes plugin commands, `/poteto-mode` becomes `/pstack:poteto-mode`. This matches Claude Code's official documentation, which specifies adding third-party marketplaces first and installing with `/plugin install plugin-name@marketplace-name`.

The README states there are only two things to do after installation: pick your models with `/setup-pstack`, and prefix rigorous tasks with `/poteto-mode`.

`/setup-pstack` inspects available models, asks about your reasoning budget, and assigns which model is used for each role—including coding subagents, judgment calls, review panels, and parallel workers. The results are written to a small rule file read by every skill in pstack. The guide advises starting a new chat afterward so the configuration takes effect. The README explains that because different models have different strengths and weaknesses, pstack is built to combine multiple models.

At the end of setup, `/setup-pstack` checks whether the project has a way to verify itself and, if not, offers once to generate the verification skill described in the previous section. The guide recommends accepting if it is your first time: an agent that can verify its own work keeps going until checks pass, whereas an agent that cannot dumps everything back on a human to check by hand.

There is also a note on cost. pstack spends extra tokens on subagents and review panels. To keep costs down, it suggests lowering the budget, assigning cheaper models to roles, reducing panel size, and skipping `/poteto-mode` for small, obvious edits.

### One Entry Point: `/poteto-mode`

`/poteto-mode` reads a request and selects the matching playbook from 23 available playbooks. The steps of the chosen playbook are copied straight to the top of the to-do list. Even if a step is skipped, it remains in the list with the reason it was skipped—making what was left undone visible.

The playbooks cover investigation, bug fixing, performance issues, feature additions, refactoring, prototyping, matching visual appearance, opening a PR, babysitting a PR until it is mergeable, verifying and merging, running long work without stopping, resuming prior work, and pausing safely.

The guide lists five things to include in a good prompt:

| What to include | Example (guide description) |
| --- | --- |
| Goal | What is broken, or what you want |
| Done criteria | Something verifiable as pass or fail. "Make it better" or "work for an hour" are not criteria |
| Evidence to see | Real command output, video of interaction, saved values, before-and-after numbers |
| Known facts | Symptoms, reproduction steps, a log line |
| Real constraints | "Reproduce first," "don't edit code yet," "don't change behavior at all" |

Conversely, there are two things better left out. One is the "how": state what to achieve and leave the path to the agent. Also avoid listing skills in sequence by hand, because playbooks already define the ordering and manual sequences usually drop steps. The other is your own guess about the cause: stating a guess up front narrows where the agent looks.

When handing over a complex report, make the first step a restatement: have the agent restate the problem in its own words without touching code yet. Misreadings surface at the restatement stage, and fixing them costs a single message rather than a botched implementation.

The README also explains why there is no planning skill: Tan personally does not believe in plans, taking the stance that the best spec is the code. Plans are not forbidden—you can combine pstack with Cursor's plan mode or ask `/poteto-mode` for a plan—and one of pstack's principles is to build two or three prototypes side by side before committing.

### Handling Context and Memory

Long chats accumulate context from earlier work. The guide recommends saying "new task" when changing topics; otherwise, an agent partway through adding a feature tends to treat a new question as the next step in that feature.

For the context window, there is a "protect the context window" principle: offload high-volume work to subagents and keep only summaries—not raw output—in the main chat.

The mechanism for recalling past work is `/recall`. As this skill explains, memory lives in two records: your own chat history (what you did and decided), and shared records across source control, issue trackers, chat, and error tracking (recurring symptoms reported by users, shipped fixes that were reverted). `/recall` runs cheap-model subagents in parallel to search both, actually verifies the current state of any PRs or branches it finds, and returns a short status summary tagging each item as merged, PR open, in progress, reverted, and so on.

Past context is reconstructed on demand from chat history and shared records including docs, rather than piling it all into instruction files. Rules meant to hold permanently are turned into checks, as described earlier. The two serve separate roles.

## Isolation for Running in Parallel {#parallel}

The README describes pstack's payoff as "parallelize without fear." The order matters: once you trust a single agent deeply to write good, verifiable code, you can feel comfortable running several side by side.

Parallelization presupposes isolation. According to the guide, running multiple agents in one repository on one machine causes them to collide over the working tree, ports, and build outputs. The cleanest isolation is cloud subagents, each with its own virtual machine and branch where it can install dependencies, run the app, and record video. Locally, you separate each task into its own branch and worktree. Because worktrees accumulate, there is also a playbook that checks whether they are merged and whether uncommitted work remains, deleting only the safe ones.

There are three patterns for parallel use:

| Skill | Pattern (README and skill descriptions) |
| --- | --- |
| `/arena` | Run multiple attempts at the same problem side by side and take the best parts of each |
| `/swarm` | Split work across multiple workers and synthesize into one report, defining done criteria and deliverables up front |
| `/interrogate` | Have different models try to break a change; keep only findings proven by running code, without reporting formatting, naming, or future concerns |

The third pattern clearly reflects the verification mindset: even review findings are not accepted without execution output as evidence.

There are also rules for dividing roles. The chat that receives `/poteto-mode` owns the playbook, the to-do list, and spawning subagents. Delegates use dedicated agent types and read pstack's principles before starting work. At merge time, the agent that wrote the change and the agent that judges it must always be different. In the guide's words, green (all checks passing) is not the same as safe: a fresh agent runs and verifies each PR one by one, and only verified PRs are merged from the bottom up.

## Running While Humans Are Away {#overnight}

The second half of the guide covers making progress while humans sleep. Four prerequisites are listed before doing so:

- You have done the task by hand at least once, or watched an agent do it, and know what a good result looks like
- The agent has the tools and signals you would use yourself (verification skills, profilers, logs)
- Every step can prove its own work and stop the flow if it falls short of the bar
- You have read through several run logs and turned recurring failures into tools, skills, or checks

Until all four are in place, the guide instructs running loops only while you are watching—because an untrusted loop just produces unverified artifacts faster.

A prompt for an overnight run includes four parts: goal, done criteria, permissions, and an escape hatch. In the guide's example, a few lines specify working in a new worktree, defining done as zero legacy callers and passing tests, logging decisions, not asking for confirmation before committing, and stopping with a written reason if truly stuck after several hours. Repeated invocation is described as using Cursor's built-in `/loop`.

There is also a warning that time is not a done criterion. If you ask an agent to "work for four hours," it has nothing to verify against, and what remains in the morning is four hours of motion.

The loop itself is simple: check the done criteria; make the smallest reasoned change; verify against the real thing; commit if it advanced, discard if it did not; log one line explaining the decision; repeat. If stuck, change strategy rather than quietly loosening the done criteria to declare success.

For morning review, `/show-me-your-work` keeps a decision log. It writes one line per entry to a tab-separated file recording timestamp, step, decision, reasoning, evidence location, and outcome. In the morning, you read the decision list rather than an entire night's transcript. Before returning the summary, a model from a different family reads the log and flags items that warrant human attention.

On permissions, the principle is "don't block on humans." Reversible actions (writing code, branching) proceed without asking for confirmation, show the result, and get fixed by a human later if needed. Irreversible actions (force-pushing, deleting production data, sending things externally) require confirmation. Product direction stays with humans.

For nights when work is a queue rather than a single item, there are three playbooks: one that carries a stack of independent PRs all the way to merge, one that leaves verified PRs unmerged for a human in the morning, and one that puts a multi-day plan in the hands of a single coordinator chat. The coordinator decides which agent does what, verifies artifacts, and writes no code itself.

At the end of the talk, Tan offered one glimpse of what comes next: every time a new version is cut, Grok Bot automatically kicks off a run, uses the app like a real user to hunt for bugs, opens a fix PR for each bug it finds, and merges it automatically. Tan explained that this works because the codebase is good enough that PRs become good by default. ([Talk: 16:05–](https://www.youtube.com/watch?v=O_zcc6Xl12g&t=965s))

What Tan stressed was order: fix the inner loop before building the factory. When correcting an agent, start by improving the codebase. Stop new occurrences with lint rules, and clean up old ones. Make verification solid. If the inner loop produces slop, automating it only produces more slop faster—and no amount of tokens will be enough. Once the foundation is there, building automation on top is not hard, Tan concluded. ([Talk: 15:11–](https://www.youtube.com/watch?v=O_zcc6Xl12g&t=911s))

## The Numbers Shown in the Talk, and How to Read Them {#results}

The figures Tan presented as results are below. All come from Tan's slides and remarks. Team trends cover June to October 2026, while performance is compared against launch, so timeframes differ by item.

| Metric | Value shown by Tan |
| --- | --- |
| Tan's personal PRs | About 3,000 in October |
| PRs merged by the team | About 11,000 in October; about 800 in June |
| Stable client releases | Roughly once a day |
| People who opened 1+ PR in October | About 227 people, including core team and contributors with less context |
| Revert rate (reverted commits) | Dropped from ~1% in June and stabilized around ~0.5% |
| App performance | Startup, typing, opening chats, and switching chats are all faster than at launch |

([Talk: 13:32–](https://www.youtube.com/watch?v=O_zcc6Xl12g&t=812s))

Here are a few caveats the author would keep in mind when reading these numbers.

PR count is not a measure of quality. Tan herself writes in the pstack README that increasing line count is not the goal—quite the opposite, it is about writing less, higher-quality code. The evidence presented on the quality side in the talk is revert rate and performance. Revert rate measures the share of commits that were reverted; it does not directly measure bugs that never led to a revert, or overall quality.

These are also self-reported figures from a single team. That team built its own framework, wrote lint rules, and assembled verification tooling—and as Tan noted, it took six months to get there. Whether similar numbers would appear on another codebase cannot be told from the talk alone.

As for formal verification, Tan herself stated that it is still in an experimental stage.

## If You Apply This to Your Own Environment {#apply}

Below is a practical sequence organized by the author for smaller projects, following the order recommended by the talk and the guides.

1. **Write down recurring corrections.** Once you tell an agent the same thing twice, count it as a class—just like the first step of `/correct`.
2. **Ask whether each can be fixed at the highest layer.** Can structure make it impossible? Can types make it unrepresentable? Can a lint rule stop it? Write it in an instruction file only when none of those are possible.
3. **Put the alternative in lint error messages.** Agents read errors and fix them. State not only what is wrong, but which file and function to use instead.
4. **Build one way for the agent to run and verify its work.** Define startup steps, interaction steps, and how evidence is captured. Write down a feature list and what "working" means for each item.
5. **Include done criteria and desired evidence in your prompts.** Ask for videos, screenshots, command output, or anything else you can inspect afterward.
6. **Leave parallelization and automation for later.** Only after you trust a single agent's output should you split work across worktrees or separate machines.

Leaving a quick fix in place turns it into a model for the next agent, and it spreads. Tan's example of a single timer growing to 183 in just over five weeks shows that risk. What the author takes away from it is the order: before lecturing the agent, fix the code it uses as its example.

## References {#sources}

**Talk**

- AI Engineer, [All Code Is Slop (Except Mine) — Lauren Tan, SpaceXSI](https://www.youtube.com/watch?v=O_zcc6Xl12g) (published November 14, 2026)
- [X post introducing the talk video](https://x.com/undefinedKi/status/2121706023950090340) (November 14, 2026, third-party post)

**pstack**

- Lauren Tan, [pstack](https://github.com/cursor/plugins/tree/main/pstack) (`cursor/plugins` repository, MIT license; links below are from version 0.15.42 as read, commit on November 15, 2026)
- [README](https://github.com/cursor/plugins/blob/bf0c7cd80abdbf7fe47b634978a7d1b4071f71a7/pstack/README.md)
- Guides: [Set up pstack](https://github.com/cursor/plugins/blob/bf0c7cd80abdbf7fe47b634978a7d1b4071f71a7/pstack/docs/guide/01-setup.md), [Route work through /poteto-mode](https://github.com/cursor/plugins/blob/bf0c7cd80abdbf7fe47b634978a7d1b4071f71a7/pstack/docs/guide/02-poteto-mode.md), [Verify the result and open a PR](https://github.com/cursor/plugins/blob/bf0c7cd80abdbf7fe47b634978a7d1b4071f71a7/pstack/docs/guide/06-verify-and-ship.md), [Run work while you sleep](https://github.com/cursor/plugins/blob/bf0c7cd80abdbf7fe47b634978a7d1b4071f71a7/pstack/docs/guide/07-overnight.md)
- Skills: [/correct](https://github.com/cursor/plugins/blob/bf0c7cd80abdbf7fe47b634978a7d1b4071f71a7/pstack/skills/correct/SKILL.md), [/no-comments](https://github.com/cursor/plugins/blob/bf0c7cd80abdbf7fe47b634978a7d1b4071f71a7/pstack/skills/no-comments/SKILL.md), [/recall](https://github.com/cursor/plugins/blob/bf0c7cd80abdbf7fe47b634978a7d1b4071f71a7/pstack/skills/recall/SKILL.md), [/swarm](https://github.com/cursor/plugins/blob/bf0c7cd80abdbf7fe47b634978a7d1b4071f71a7/pstack/skills/swarm/SKILL.md), [/interrogate](https://github.com/cursor/plugins/blob/bf0c7cd80abdbf7fe47b634978a7d1b4071f71a7/pstack/skills/interrogate/SKILL.md)

**Related Documentation and Tools**

- Claude Code, [Discover and install plugins](https://code.claude.com/docs/en/discover-plugins)
- Cursor, [Skills](https://cursor.com/docs/skills), [Subagents](https://cursor.com/docs/subagents)
- Antithesis, [Bombadil](https://github.com/antithesishq/bombadil)

pstack updates rapidly, and commands or default settings change across versions.

## Talk Video {#videos}

### Lauren Tan — All Code Is Slop (Except Mine) (AI Engineer Code Summit, November 2026)

```youtube
O_zcc6Xl12g
All Code Is Slop (Except Mine) — Lauren Tan, SpaceXSI
```

[Watch original video on YouTube](https://www.youtube.com/watch?v=O_zcc6Xl12g)

- [0:31: Shipping 3,000 PRs last month and the concept of trust](https://www.youtube.com/watch?v=O_zcc6Xl12g&t=31s)
- [2:03: The inverted pyramid of trust](https://www.youtube.com/watch?v=O_zcc6Xl12g&t=123s)
- [5:00: The Dune framework and banning useEffect](https://www.youtube.com/watch?v=O_zcc6Xl12g&t=300s)
- [6:00: Directory structure and banning cross-imports](https://www.youtube.com/watch?v=O_zcc6Xl12g&t=360s)
- [7:20: Example of timers growing to 183](https://www.youtube.com/watch?v=O_zcc6Xl12g&t=440s)
- [8:15: Banning comments](https://www.youtube.com/watch?v=O_zcc6Xl12g&t=495s)
- [10:02: Runtime verification, feature maps, and CLIs](https://www.youtube.com/watch?v=O_zcc6Xl12g&t=602s)
- [10:50: Formal verification and UI property-based testing](https://www.youtube.com/watch?v=O_zcc6Xl12g&t=650s)
- [13:32: Team numbers](https://www.youtube.com/watch?v=O_zcc6Xl12g&t=812s)
- [15:11: Fix the inner loop before automating](https://www.youtube.com/watch?v=O_zcc6Xl12g&t=911s)
