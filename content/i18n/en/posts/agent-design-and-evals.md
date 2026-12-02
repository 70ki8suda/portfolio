---
translationOf: "agent-design-and-evals"
sourceHash: "a7458099e4e1ef3ee9f364bac618535eaa08728645bb33982c4716f7095ca96d"
title: "Putting Agent Reliability in Code and Evals — Reading the Design Guide and Google Cloud Tech Videos"
description: "Drawing on a third-party design guide based on Google Cloud Tech videos as well as the original videos themselves, this article organizes how to build reliable architecture around a model (minimal starting shapes, narrow tool contracts, bounded loops, and four types of memory), how to build custom evaluations, and the conditions for using the guide as a rules file."
---

When an AI agent breaks in production, the cause often lies less in how smart the model is than in the machinery built around it. How far should you leave things to the model, and where should you hold the line with ordinary code and evaluations?

The material below is based on several videos published by Google Cloud Tech and a third-party [design guide](https://docs.google.com/document/d/1hf0lKt1NqZoJ8pdXcOgArjJULEgaFw5a/edit) compiled from them. The guide circulated on X as an "official Google course," though it was neither written by Google nor specific to any particular model.

## Table of Contents

- [Putting Reliability Outside the Model](#system)
- [Building Evals](#evals)
- [Conditions for Using It as a Rules File](#apply)
- [Reference Videos and Highlights](#videos)
- [References](#refs)

## Putting Reliability Outside the Model {#system}

The document starts from a single-line formula.

```
Agent system = Model + Tools + State + Control flow + Guardrails + Evals
```

The stance is that a reliable agent is not a massive prompt, but software built around a model. Use the model for interpretation, reasoning, and judgment under uncertainty; use ordinary code for exact calculations, mandatory checks, permissions, fixed sequences, and irreversible operations. As the document puts it: do not ask the model to "be accurate" for accuracy that code can guarantee.

### Start With the Smallest Shape

On system shape, the document writes that you should start with the simplest one that solves the problem and add complexity only when there is a measurable reason. It poses five questions:

1. Can a single model with 2 to 5 tools solve it reliably? If so, start with one agent.
2. Are there stable, independent areas of responsibility? If so, split into specialized agents.
3. Are there mandatory steps, operations that move money, approvals, or policies? If so, enforce them with a graph and deterministic nodes that do not use a model.
4. Are there independent reads or investigations that do not depend on one another? If so, run them in parallel and merge the results.
5. Does the task need to iterate until an objective criterion is met? If so, use a bounded loop with an external evaluator.

The original video "3 ways to design your agentic system" illustrates this with a single example: a customer support app where a customer writes in saying, "My order hasn't arrived. I want a refund." [Video: 0:00–](https://www.youtube.com/watch?v=czosBPhFnDI)

In the single-agent shape, the model looks up the order, checks shipping via the tracking number, reads the refund policy once it finds the package is lost, and requests a refund if the conditions are met. What it does next changes depending on what it discovers. That flexibility is the reason to use an agent, the video explains.

As the scope expands to shipping, billing, returns, and contract changes, instructions and tools pile up inside one agent. So you split into shipping and billing specialists, with a parent agent routing tasks. The specialized agents can even use the same underlying model; the difference in roles comes from their instructions, tools, and the information passed to them. What grows in return is handoffs. Dropping a single piece of information during a handoff leads to wrong decisions, and adding agents adds cost and latency. [Video: 2:35–](https://www.youtube.com/watch?v=czosBPhFnDI&t=155s)

The third shape is a graph workflow. In the video's example, ordinary code first reads the order and payment records and verifies that the order belongs to the logged-in customer. Next, the team of agents investigates and proposes a refund as the resolution. After that, code checks the refund conditions against the records, verifies that this is not a duplicate request, and calculates the eligible refund amount—there is no need to let the model do the math. If the checks pass, it calls the refund function; if a policy exception is required, it routes to a human; if information is missing, it asks the customer and returns to investigation. After the refund succeeds, there is one model call to turn the verified outcome into a written response. [Video: 4:40–](https://www.youtube.com/watch?v=czosBPhFnDI&t=280s)

The video also notes the difference between making a verification function a tool on the agent versus making it a node in a workflow. If you make it a tool, the model decides whether to call that check, which spends tokens and is not guaranteed. If you make it a node, you can guarantee structure and order. [Video: 7:10–](https://www.youtube.com/watch?v=czosBPhFnDI&t=430s)

How to choose among single-agent, multi-agent, and graph-based workflows is also organized in Google Cloud's official [Architecture Center](https://cloud.google.com/architecture/choose-design-pattern-agentic-ai-system). When to refactor a loop into a graph is covered in detail in [Choosing Between Harnesses, Loops, and Graphs](/knowdes/harness-loop-graph-engineering#when-graph). The document likewise warns not to build a graph just because it sounds "agentic"—a few functions and a single agent are often faster, cheaper, and easier to maintain.

### Make Tools Narrow Contracts

The document calls tools the contract between the model and the real world, and recommends exposing a narrower surface than the underlying service. Instead of one broad tool like `manage_order(order_id, action, options)`, split it into `get_order`, `check_refund_eligibility`, `preview_refund`, and `create_refund`.

In its example, `create_refund` requires an `eligibility_token` in addition to the order ID and amount—a contract where the refund tool cannot be called without passing a token issued by the eligibility check. Whether the token is authentic is then verified by the code executing the refund. There is also an `idempotency_key` to prevent the same refund from running twice. Calculating exact refund amounts, verifying one's own permissions, and asserting that an operation succeeded should be done by code, not the model—that is the document's principle.

### Four Ways Loops Fail

The original video "4 ways loop engineering fails" lists four ways a setup that sets a goal and lets the system iterate breaks down. [Video: 0:40–](https://www.youtube.com/watch?v=ruNekO9De8E&t=40s)

| Failure mode | What happens | How to fix it |
| --- | --- | --- |
| Runaway loop | No exit condition, so tokens and money keep burning | Set limits on iterations, time, and tokens or cost |
| Unverified autonomy | Having the same agent retry inside the same conversation, reusing prior context and mistakes—grading its own work | Have a separate agent evaluate it; put measurable criteria in place |
| Unverifiable goals | No defined notion of what "good" means, such as "make the summary better" | Use unambiguous criteria such as "under 10 words" or "zero compile errors" |
| Overly complex tasks | Asking a single loop to produce a large artifact such as a 50-page PDF with images and tables | Split into a graph and place loops inside individual nodes |

On the second item, the speaker in the video remarks that letting an agent evaluate its own work is like letting a kindergartener grade their own homework. Separating the generator from the critic and running the reviewer in a fresh, independent context is also one of the design principles in the document.

The document summarizes this into fields every loop should carry: maximum iterations, maximum duration, a token or cost cap, measurable success criteria, an allowlist of permitted actions, a rule to stop after repeated identical failures, and human handoff when the budget runs out.

### Do Not Put All Memory in One Bucket

On memory, the document divides it into four types.

| Type | Examples | Where it lives | How it is retrieved |
| --- | --- | --- | --- |
| Session state | Current goal, tool outputs | Runtime session store | Read directly |
| Structured facts | Orders, dates, contracts | Database such as SQL | Query by key |
| Semantic understanding | Stable preferences and tendencies | Vector store | Similarity search |
| Raw artifacts | Audio, video, files | Object storage | Explicit reference |

It also lists rules for writing memory. Write verified facts immediately. Create semantic memories only when there is a sufficiently strong signal, and run that extraction on a path that does not block responses. Store provenance, timestamp, owner, confidence, and deletion policy alongside the memory. Allow users to inspect, edit, and delete their own memories. The basics of memory are also covered in [the agent design article](/knowdes/agent-design-first-agent-to-multi-agent#memory).

## Building Evals {#evals}

The part of the discussion with the most concrete step-by-step procedure is evaluation. Below is organized from the original video "Building a custom evaluation for your agent." [Video](https://www.youtube.com/watch?v=GatM9XV0gOw)

### Define Success First

The video's example is an agent that chooses a restaurant for a group dinner. Recommending a highly rated place nearby might seem good enough, yet the attendees include a vegetarian, someone with allergies, someone on a tight budget, and someone who needs to leave early. For this agent, success means producing a dinner plan that works for everyone.

Running the same request a second time may return a different plan. If both work for the group, both must pass. And if the agent uses tools, you also inspect the procedure—whether it checked dietary restrictions before booking. The video calls this sequence of actions the "trajectory" and boils it down to two questions: Is the plan valid? Was the path to get there right? [Video: 1:00–](https://www.youtube.com/watch?v=GatM9XV0gOw&t=60s)

### Choose an Evaluation Method Along Two Axes

The video organizes evaluation methods along two independent axes.

The first axis is what you compare against. Comparing against a pre-verified reference answer is a "comparator," and a collection of such references is a golden set. However, as the mix of attendees changes, the suitable restaurants change too, and multiple restaurants can fit a single group—you cannot write down every possible answer in advance. So writing each attendee's requirements as checks and applying them even to plans you did not list beforehand is a "checker." Any plan that meets the requirements passes. [Video: 2:00–](https://www.youtube.com/watch?v=GatM9XV0gOw&t=120s)

The second axis is how you judge: by code rules or by using a language model as judge. Checking that if a vegetarian guest is attending, the restaurant has vegetarian dishes can be represented as yes/no data, so code fits well. For requirements that take interpretation—such as whether an explanation is clear—a model judge can be used. Even then, its judgments need to be calibrated against examples a human has already verified. [Video: 4:00–](https://www.youtube.com/watch?v=GatM9XV0gOw&t=240s)

| | Code-based judgment | Model-based judgment |
| --- | --- | --- |
| Compare to reference answer (Comparator) | Measure exact match of phrasing or values | Have a model compare whether the meaning matches |
| Verify requirements (Checker) | Apply rules to structured facts | Supply a rubric to assess requirements needing interpretation |

The document puts this priority in one sentence: prefer deterministic checks first, and use a model judge only when a criterion genuinely requires interpretation.

### Scoring and Testing the Evaluator First

In the video's example, for each person it checks diet, allergies, budget, distance, spice level, and time, marking the plan as fitting that person only if all of them are satisfied. The score is the number of people the plan fits divided by the group size. A plan that fits 3 out of 6 people scores 0.5; fitting everyone scores 1. The passing threshold is set at 1, and failure reasons are also recorded for inspection. [Video: 6:00–](https://www.youtube.com/watch?v=GatM9XV0gOw&t=360s)

The evaluation function reads the restaurant and time from the JSON returned by the agent. If the time is missing or the restaurant is unknown, it fails immediately. The video stresses that the evaluator must never fill in missing pieces the agent failed to output in order to complete a plan.

Before grading the agent, you test the evaluator itself by feeding it answers whose outcomes you already know. Does a plan that fits only 3 of 6 people fail at 0.5? Do two distinct plans that both ought to pass each score 1? Does an incomplete answer reliably fail? Only once it handles these properly can it be used to grade the agent. [Video: 8:20–](https://www.youtube.com/watch?v=GatM9XV0gOw&t=500s)

### Running Evals in Development

In the video's demo, the agent is deliberately built to prioritize restaurant ratings over group constraints. It picks the highest-rated place, trips over the vegetarian, allergy, and time requirements, and scores 0.5. That failure provides the signal to fix the instructions or code. Keeping the same test cases and criteria lets you compare versions. Because a single run does not tell you stability, important cases are repeated, and whenever a new bug is found it is added as a test case. [Video: 9:00–](https://www.youtube.com/watch?v=GatM9XV0gOw&t=540s)

Finally, this evaluation is run via `pytest` and placed into CI alongside other automated tests. If the eval fails, that version is not deployed. [Video: 11:00–](https://www.youtube.com/watch?v=GatM9XV0gOw&t=660s)

The document adds another layer of caution here to guard against an agent weakening tests in order to make them pass: new tests must fail against the old implementation first; modifying existing tests requires separate approval; unexpected skips and weakened assertions are blocked; and gate configurations live outside the directories the agent can write to.

## Conditions for Using It as a Rules File {#apply}

The post introducing this document recommends pasting the document directly into a coding agent's rules file. That comes with conditions.

Rules files are ordinarily loaded on every request. Putting a roughly 3,000-word document there means it gets read every time, even for tasks that do not need it. The document itself writes that large system prompts go stale and crowd out useful context, and recommends "progressive disclosure"—loading information only at the stage when it becomes necessary. Pasting the whole thing in is at odds with what the document says.

The AI news site Sulat ran a small test having five models build a refund agent and a trace-viewer page, comparing runs with and without this document. They used a coding agent called opencode rather than Antigravity, placed the document as `AGENTS.md`, and ran each condition once. All 10 refund agents passed all seven checks, with no difference between having the document and not having it; on Gemini 4 Neon, cost was reported as $0.19 with the document versus $0.15 without. For the trace-viewer page, every file written displayed the requested content, though in one run a model wrote in its summary that it had verified the display when it had not written a single file—upon retrying, it built it properly. Sulat notes that one failure in ten cannot be read as a failure rate, and draws the lesson to check whether files actually exist before trusting a summary. On small, clearly specified tasks, Sulat's reading is that strong models already do what the document asks for, leaving little for the document to add. Whether a difference appears on harder tasks cannot be told from this test. [Sulat](https://news.sulat.com/2026/11/30/gemini-neon-agent-course/)

I think this document is more useful as a checklist for humans making design decisions than as a rule set loaded into an agent on every turn. Here are a few ways to use it:

- **Use the five questions and the document's list of anti-patterns in design reviews.** Before adding more agents, can you state why one is not enough? Are parallelized steps genuinely independent? Does every loop have a budget and a measurable goal?
- **Use the document's rollout sequence as a work plan.** Start with one agent, 2 to 5 read-only tools, strict schemas, step-by-step logging, iteration and cost caps, and 20 to 30 eval cases. Operations with side effects, workflows, splitting into specialists, and memory come at later stages.
- **Try building one eval using the video's four steps.** Define success for both outcome and trajectory. Choose comparator vs. checker and code vs. model. Test the evaluator on known answers. Run it in development and put it in CI.
- **If you put rules into a rules file, write them from failures that actually happened in your own project.** Turning concrete incidents into regression cases or short constraints wastes less context than keeping general advice permanently loaded.

The thicker you build these mechanisms, the more human attention shifts from individual outputs to defining success and designing evaluators. In the dinner example, it was a human who defined success as fitting everyone and set the passing threshold at 1. If the definition of success drifts from the user's real circumstances, evals stay green while continuing to pass misaligned results. How humans verify agent work without being lulled by polished outputs or green checks—and where responsibility remains—is organized in [Who Verifies Work Delegated to Agents, and How](/knowdes/agent-work-and-verification), drawing on Addy Osmani's long-form essay.

## Reference Videos and Highlights {#videos}

### Google Cloud Tech — Building a custom evaluation for your agent (November 2026)

```youtube
GatM9XV0gOw
Building a custom evaluation for your agent
```

[Watch the original video on YouTube](https://www.youtube.com/watch?v=GatM9XV0gOw)

- [2:00: Reference comparators and the limits of golden sets](https://www.youtube.com/watch?v=GatM9XV0gOw&t=120s)
- [4:00: Checking the same requirements with code vs. a model judge](https://www.youtube.com/watch?v=GatM9XV0gOw&t=240s)
- [8:20: Testing the evaluator on known answers](https://www.youtube.com/watch?v=GatM9XV0gOw&t=500s)
- [11:00: From pytest to CI](https://www.youtube.com/watch?v=GatM9XV0gOw&t=660s)

### Google Cloud Tech — 3 ways to design your agentic system (November 2026)

```youtube
czosBPhFnDI
3 ways to design your agentic system
```

[Watch the original video on YouTube](https://www.youtube.com/watch?v=czosBPhFnDI)

- [0:45: Handling a refund request with a single agent](https://www.youtube.com/watch?v=czosBPhFnDI&t=45s)
- [2:35: Benefits of specialization and the cost of handoffs](https://www.youtube.com/watch?v=czosBPhFnDI&t=155s)
- [4:40: A workflow connecting code, agents, and model calls](https://www.youtube.com/watch?v=czosBPhFnDI&t=280s)

### Google Cloud Tech — 4 ways loop engineering fails (and how to fix them) (August 2026)

```youtube
ruNekO9De8E
4 ways loop engineering fails (and how to fix them)
```

[Watch the original video on YouTube](https://www.youtube.com/watch?v=ruNekO9De8E)

- [0:40: Runaway loops and stopping rules](https://www.youtube.com/watch?v=ruNekO9De8E&t=40s)
- [1:25: Do not let it grade its own work](https://www.youtube.com/watch?v=ruNekO9De8E&t=85s)
- [2:20: Unverifiable goals](https://www.youtube.com/watch?v=ruNekO9De8E&t=140s)

## References {#refs}

- [MarkBaii's post (November 30, 2026)](https://x.com/MarkBaii/status/2127224847755292925)
- [Building Reliable AI Agents with Gemini Neon 4 (document linked from the post)](https://docs.google.com/document/d/1hf0lKt1NqZoJ8pdXcOgArjJULEgaFw5a/edit)
- [Sulat AI & Tech News "Gemini 4 Neon agent course and Gemini.md, traced and tested" (November 30, 2026)](https://news.sulat.com/2026/11/30/gemini-neon-agent-course/)
- [Related official documentation: Google Cloud Architecture Center "Choose a design pattern for your agentic AI system"](https://cloud.google.com/architecture/choose-design-pattern-agentic-ai-system)
