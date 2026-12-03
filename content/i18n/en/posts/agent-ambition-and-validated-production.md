---
translationOf: "agent-ambition-and-validated-production"
sourceHash: "a22b4da3dc72361b107f94327dcead73b4bab1521c21911561ec1e44eecc0c51"
title: "An Agent's Bottleneck Starts With Human Estimates — Product Design That Backs 10x Goals With Verification, Decisions, and Killing"
description: "An analysis of essays by Addy Osmani and Felix Rieseberg on unlocking AI agent capability through higher ambition (divide-by-30 estimates, four product ambitions, IMPOSSIBLE.md) while preventing scaled slop via verification, decision speed, and killing experiments—along with the limits of the approach."
---

When you only ask an AI agent for small fixes and routine chores, it takes six months before you conclude the agent is "only good for small stuff." That ceiling, however, may reflect the tasks you handed it rather than what the model can actually do.

In a December 2026 essay, Addy Osmani—who works on Claude Code at Anthropic—argues that 10x to 100x more ambitious versions of most goals are more achievable with today's models than teams assume, and that once you push past cautious estimates, the real bottleneck shifts from execution to verifying the work, deciding what deserves to ship, and killing what does not.

## Putting an Electric Motor in a Steam-Engine Factory Changes Little

Around 1900, U.S. factories began replacing steam engines with electric motors, yet productivity barely moved. Owners kept the old multi-story layouts built around central line shafts and belts. Productivity jumped only in the 1920s, when factories were redesigned as single-story floors with one motor per machine arranged around the workflow. Economic historian Paul David used this episode in his 1990 paper *The Dynamo and the Computer* to explain why early computers also failed to show up in productivity statistics.

Osmani sees the same pattern in how teams adopt agents today. Many aim for a "3x speedup—30 days instead of 90"—while keeping the exact same plan and the same three features, handing agents intern-sized tasks and judging them on those.

Astro Teller, who leads Alphabet's moonshot lab X, has long argued that a 10x improvement is often easier than a 10% one because 10x forces a different framework. Osmani contends that in the agent era this applies to ordinary product teams as well, provided the goal is not 10x production alone, but **10x validated production**. Validation here covers three jobs:

- Verifying that the work is right
- Deciding whether it is worth shipping
- Killing it when it is not

## Getting Past Both Human and Model Underestimation

Under-ambition does not come only from humans. Because models learned what work looks like from human-written text, they often inherit cautious human estimates of how long tasks take and how large a scope is reasonable.

Teams therefore have to overcome two sets of estimates: their own and the model's. Rather than scripting every step, Osmani recommends giving the agent a larger goal, clear guardrails, and an explicit definition of done, then letting a real verification check decide whether the output holds up.

In an October 2026 essay cited by Osmani, his colleague Felix Rieseberg breaks ambition with models into four types: **Speed**, **Altitude** (moving up in abstraction toward the outcome rather than individual tasks, such as keeping an app crash-free instead of fixing one crash), **Depth** (demanding expert tools, raw data, and external judges), and **Range** (bringing in methods from other disciplines). Moving beyond Speed into Altitude, Depth, and Range uncovers capabilities that small, bounded prompts never reach.

At the same time, anything that makes getting things right cheaper also makes producing slop cheaper. Just as the printing press made both useful books and confident nonsense cheap—requiring centuries to build editors, publishers, and peer review—the bottleneck moves from production to validation. If an agent generates fifty plausible features, your real velocity is only the number you would confidently ship to production this Friday.

## The 2x-to-100x Ladder and the "Divide by 30" Exercise

Osmani frames ambition as a ladder of multipliers: 2x, 5x, 10x, and 100x. While 2x and 5x are engineering problems about getting a faster pair of hands, 10x changes the plan and 100x changes the company—making the top two rungs product problems.

Many teams operate at 2x while believing they are at 10x; because they skip the automated verification required at 10x, they conclude that AI only produces slop. Every extra zero surfaces a new bottleneck, so the practical rule is to start with the hardest version you can actually verify.

To break estimates anchored in human typing speed, Osmani suggests a simple exercise: **divide any estimate by 30**. Three months becomes three days; three weeks becomes tomorrow. Do not commit to that date—instead, list everything that would have to be true to hit it. The answers fall into three buckets:

- **Real constraints**: Dividing a one-quarter enterprise SSO project by 30 reveals that an agent can build a working test-IdP integration in a day, while security review and coordinating with customer IT admins are the real constraints.
- **Assumed constraints**: Ceremonies such as a two-round design-doc process designed for an era when prototyping was expensive.
- **Missing verification**: Lack of automated tests against real IdP sandboxes.

Even if the project still takes two weeks instead of three days, it no longer takes a quarter, and the team now knows why. Speed itself is not the goal; getting real evidence sooner so you can decide what to keep and what to kill is.

## Four Product Ambitions

Osmani outlines four ways product teams can apply lower build costs beyond faster typing.

### 1. Clear Out the Agreed-Upon Backlog

Every product team maintains a backlog of items already agreed to be worth doing, left untouched due to capacity. Asking "what would it take to ship the top fifty items in a month?" instead of "which three next?" exposes the real obstacles: fifty code reviews, vague specs, conflicting requirements, and customers' ability to absorb change—none of which is writing code. Organizing the backlog by risk and verifiability lets automated verification carry the forty-five routine items nightly while human judgment focuses on the five that need it.

### 2. Run Twenty Funnel Experiments Instead of One Debate

When a single variant took a sprint to build, spending three weeks and four meetings debating wireframes made sense. When a working prototype takes an afternoon, holding a meeting whenever build time is shorter than meeting time stops making sense. Ronny Kohavi, who ran experimentation at Amazon and Microsoft, has noted that over half of already-prioritized changes at Amazon failed to move their target metrics.

Teams without enough traffic for twenty simultaneous A/B tests can still test in a funnel using cheaper filters at each stage:

1. Build ten real code prototypes in a sandbox rather than wireframes.
2. Dogfood all ten for a day, cutting roughly half for flaws invisible in static mockups.
3. Run five-user usability tests on the remaining candidates (following Jakob Nielsen's rule, which emphasizes cheap iterations over the number five itself).
4. Validate the final two or three with fake-door or small-cohort tests, and A/B test only the final winner against the current version.

In this workflow, the prototype becomes the specification and the learning log becomes the PRD.

### 3. Build for Learning, and Kill on Schedule

Features such as a public API, a mobile app, or a competitor's integration often sit in planning docs for years because discovery used to cost almost as much as commitment. Now teams can build a working guess behind a flag, show it to the users who asked for it, and learn in a week.

Osmani pairs this with a firm warning: **code is cheap, promises are not**. Every shipped feature adds support tickets, documentation, edge cases, and security surface. Teams therefore need an explicit boundary between building to learn and building to maintain:

- Set a written threshold upfront before launch (for example, keeping the feature only if 15% of requesters use it weekly after 30 days).
- Attach a default kill date so killing is planned and cheap.
- Limit blast radius with experimental labels and small cohorts.
- Reward killing unsuccessful experiments early, as Teller's lab at X does; if killing hurts careers, nobody will run real experiments.

### 4. Prototype the Next Product That Would Replace You

In 1985, as memory chips commoditized, Intel's Andy Grove asked Gordon Moore what a new CEO hired by the board would do if they were fired. Moore answered immediately: get out of memory. Grove suggested walking out the door, coming back in, and doing it themselves—pivoting Intel to microprocessors.

Osmani applies that 100x question to today's teams. Internal tools and customer workarounds—Monday CSV exports, Zapier glue, manual data porting—often point to unbuilt products. Rather than writing a strategy deck, he suggests spending a few weeks with one or two engineers and agents prototyping the startup that would put your product out of business, and testing it against your own.

## What Actually Stops You at 10x and 100x: Three Signals and `IMPOSSIBLE.md`

As building gets cheaper, constraints move to verification, decision-making, and killing. Finished work sitting unshipped is "inventory" in lean manufacturing terms, expiring while it waits. With scarcity no longer saying "no" on a team's behalf, human judgment and discipline must take over.

Osmani recommends tracking one signal for each constraint:

- **Verification**: Revert rate (the slop meter). If adding a zero pushes revert rates up, step back and build the checks you skipped.
- **Deciding**: Time from evidence to decision.
- **Killing**: The share of missed-threshold experiments actually killed on time.

As a concrete habit, he also recommends keeping an **`IMPOSSIBLE.md`** file in the repository—recording tasks the agent failed at, along with the prompt, context, and failed check. Because models improve every few months and many "impossible" tasks are merely underspecified, rerunning `IMPOSSIBLE.md` with better inputs and checks tests both human and model estimates against reality.

## Assumptions and Limits of This Approach

Osmani's essay offers a practical bridge from "faster coding" to redesigning product plans and validation. Several limits still apply before teams adopt it wholesale.

First is token-budget reality. As Osmani himself acknowledges at the end of his essay, he writes from an AI lab, whereas most organizations operate under real token budgets. Rather than burning budget across every idea, teams need to pick one ambitious item on their existing plan that will teach them the most about their agent and their own bottlenecks.

Second, the expensive parts outside building remain hard. Osmani notes that distribution, trust, sales, support, and thousands of judgment calls on what not to build have not become cheap. Lower prototyping cost makes it easier to learn whether an idea deserves those expensive investments, not to skip them.

Third is organizational authority to kill work. A culture that shuts down experiments on schedule cannot be prompted into existence. Without clear ownership of kill decisions and evaluation systems that do not penalize cancelled experiments, cheap prototypes can easily accumulate into permanent maintenance debt.

Just as electric motors required moving the machines on the factory floor, agents require questioning plans and meetings designed when building was expensive. Raising ambition only as fast as verification, decision speed, and kill discipline can keep up is what separates validated progress from scaled-up slop.

## References

- Addy Osmani, [Your Ambition is your Agent's Bottleneck.](https://x.com/addyosmani/status/2128026328871952420) (X Article, December 2, 2026)
- Felix Rieseberg, [How to be more ambitious: A tutorial for humans with models](https://felixrieseberg.com/how-to-be-more-ambitious-a-tutorial-for-humans-with-models/) (October 13, 2026)
