---
translationOf: "harness-loop-graph-engineering"
sourceHash: "477fab59ad56cf62314a97093844df717c6bf644fcf2de5f985598dd6dd5d42b"
title: "Build a Graph Only Where a Loop Falls Short — How to Use Harnesses, Loops, and Graphs"
description: "What do 'harness,' 'loop,' and 'graph' each refer to in AI agent design? Drawing on three explainer posts on X, Google's explainer videos, and a paper examining the source code of 11 coding agents, this article lays out when to move from a loop to a graph, how to handle verification and cost, and compares those ideas against the features and limits in the official Google ADK 2.0 and Claude Code documentation."
---

In July 2026, OpenClaw creator Peter Steinberger posted a single line on X asking whether people were still talking about loops or had already shifted to graphs. Since then, explainer articles and videos titled around "graph engineering" have continued to appear.

Comparing them side by side reveals that the same word, "graph," points to different things. Some use it to mean a wiring diagram that sets the order and parallelism of work, while others use it to mean the structure of data an agent has gathered. Drawing on three widely read posts on X, Google's explainer videos, and a paper examining the source code of coding agents, this article clarifies what each of the three terms refers to and the conditions for moving from a loop to a graph.

The original videos are embedded at the [end of the article](#videos).

## Table of Contents

- [Three Terms Point to Different Layers](#layers)
- [There Are Two Kinds of "Graph"](#two-graphs)
- [Lock Down the Loop First](#loop-first)
- [When to Rework a Loop into a Graph](#when-graph)
- [Basic Shapes: Fan-Out, Join, and Router](#patterns)
- [Put the Verifier in a Separate Context](#verifier)
- [Checking Against the Tools: ADK 2.0 and Claude Code](#tools)
- [Where Graphs Break](#failures)
- [The Other Graph: Giving Shape to Memory](#memory-graph)
- [Cost and Human Oversight](#cost)
- [New Names, Old Ideas](#naming)
- [In What Order to Add Them](#order)
- [Sources](#sources)
- [Reference Videos](#videos)

## Three Terms Point to Different Layers {#layers}

In September 2026, Google released a short video titled "Graph Engineering 101." In it, Tilde Thurium and Annie Wang clarify the terminology in dialogue, explaining the three terms with a single diagram. The harness is everything around the model, including tools, memory, and guardrails. The loop is the cycle through which an agent runs inside that harness: thinking, choosing tools, observing results, and repeating until it reaches its goal. The graph is like an org chart, connecting agent nodes and deterministic function nodes ([Graph Engineering 101: 0:29–](https://www.youtube.com/watch?v=IrW0_f-w4kA&t=29s)).

A paper published in July 2026 by Paul Barbaste and colleagues defines the harness in detail. Comparing the source code of 11 coding agents—including Claude Code, Codex CLI, and Gemini CLI—the study opens with the statement that an agent is the sum of a model and a harness. The harness is everything other than the model, meaning the execution environment that connects the model to the outside world, which the paper divides into seven parts: the agent loop, model connectivity, tools, memory and context, safety and permissions, orchestration, and extensibility (Barbaste et al., Section 2).

The same paper also sorts out the relationship between harnesses and loops. What the harness builds is the inner cycle that alternates between calling the model and executing tools. The term "loop engineering" gained currency in June 2026 and refers to wrapping that inner cycle from the outside—constructing an outer loop that issues instructions to the agent, checks results, and has it retry without a person writing a prompt every time (ibid., Section 6.1).

Putting the three side by side yields the following (my own summary):

| Term | What It Designs | What It Decides |
| --- | --- | --- |
| Harness | The environment in which a single model runs | Available tools, what stays in context, permissions, how it stops |
| Loop | The cycle until a single agent finishes a single job | What carries over to the next iteration, what counts as passing, when to quit |
| Graph | Connections among multiple loops, tools, and decision points | What runs in parallel, what gets passed along, where branches happen, where humans step in |

Sumanth, who wrote "Loop vs Graph Engineering" on X, puts this relationship in one sentence: a loop is not the opposite of a graph, but a single node inside one. Likening it to the difference between one person doing a job end-to-end and a team where each member owns one stage, he explains that a team does not replace individuals—it is a small group of people with defined handoffs.

## There Are Two Kinds of "Graph" {#two-graphs}

The first thing you notice when comparing the three articles is that there are two distinct kinds of "graph."

One is a wiring diagram of work. Nodes are tasks, and edges represent dependencies such as "this task waits on the output of that task." Anatoli Kopadze's post "Graph Engineering explained" and Sumanth's post deal with this kind. This is also what Google means by "graph engineering."

The other is a structure of data. Nodes are companies, people, or documents, and edges represent relationships such as "has the same investor" or "depends on this document." This is what is commonly called a knowledge graph. The graph in Mr. Buzzoni's post "300 Agents, One Graph, and a Loop That Edits the Loop" is this kind, used as a form of memory to store what agents have found.

Google's video addresses this confusion head-on. One of the hosts remarks that upon hearing "graph engineering," she initially assumed it meant knowledge graphs. The answer acknowledges that many terms include "graph" and can be confusing, then draws the line: knowledge graphs emphasize data, whereas graph engineering emphasizes behavior—what goes in, in what order, and what happens next ([Graph Engineering 101: 3:17–](https://www.youtube.com/watch?v=IrW0_f-w4kA&t=197s)).

The video Kopadze recommended as "the best 1 hour on graph engineering by Google" features both. Its opening includes the same segment as "Graph Engineering 101." Most of the rest appears to be a hands-on session where Wang builds a Graph RAG (retrieval using a knowledge graph) agent, and what is handled there is a data graph, not a work-wiring graph.

| | Work Graph | Data Graph |
| --- | --- | --- |
| Nodes | Tasks (agents, functions, verifiers, human approvals) | Entities (companies, people, documents, skills) |
| Edges | Dependencies and handoffs | Relationships among entities |
| What Improves | Speed, visibility, failure isolation | Deciding what to investigate next, tracing evidence |
| Examples in This Article | Google ADK workflows, Claude Code dynamic workflows | Buzzoni's research workspace, Google's Graph RAG walkthrough |

Below, we look at work graphs first and turn to data graphs in a [later section](#memory-graph).

## Lock Down the Loop First {#loop-first}

The three articles and the paper all agree on the starting point: begin with a single loop.

Sumanth writes that a loop is the right starting point for most tasks—when there is one cohesive job, one agent, a clear goal, a way to verify output, and a stopping condition. Adding a graph at this stage only makes debugging harder without expanding what the system can do. He also points out that putting a broken loop into a graph does not fix the loop; it only creates a more complex system with the same problem.

Barbaste and colleagues recommend the same order in their design guidelines: start with a linear while-loop, and keep a single agent until you can point to a specific broad-exploration phase where splitting context in parallel clearly outperforms sequential search (Section 16, Recommendations 1 and 12). As part of the evidence, they cite Mini-SWE-Agent, which implements all seven parts in roughly 100 lines of code and reports benchmark results in the same range as products orders of magnitude larger—while noting that these figures are self-reported across systems using different models and evaluation dates.

What, then, makes a loop solid? Here I focus on two points: having a definite way to end, and where verification is placed. Sumanth goes as far as having a way to verify output and a stopping condition.

Buzzoni's post, written from the experience of rebuilding the same agent system four times in a year and throwing three away, puts these two points at the very start of the procedure and goes further by placing verification outside the agent. You write stopping conditions before you write prompts. "Until the research is thorough enough" is not a stopping condition; you make it numerically decidable, such as stopping after three rounds that yield zero new results. For pass/fail judgment, Buzzoni notes that an agent reading back its own output knows all the reasons it wrote it and will wave it through, so he advises placing gates outside execution. Gates also have an order: reject everything a deterministic script can catch first—malformed formats, missing fields—and run model-based verification after, because the former calls no model and spends no tokens. The step-by-step workflow—including choosing the first task, where to store procedures, gate types, and effort estimates—is laid out in the [original post](https://x.com/Mr_Buzzoni/status/2096128417108287566).

Mechanisms that handle stopping and verification outside the inner loop can also be seen in the tools themselves. Barbaste and colleagues identify verification layers wrapping the inner loop in the harnesses they studied—both are harness features, not identical to Buzzoni's out-of-execution gates. OpenHands passes a completed run to a model judge to decide whether to re-prompt or stop; Hermes lets verification reject the inner loop's attempt to terminate on its own (Section 6.1). One workflow example in the Claude Code documentation likewise follows the pattern of fixing until type checks pass or two consecutive attempts make no progress. Both the pass condition and the give-up condition are expressed in countable terms.

The idea of turning agent corrections from prose reminders into deterministic checks is examined in more detail in [our article on Lauren Tan's talk](/blog/agent-engineering-setup#correct).

## When to Rework a Loop into a Graph {#when-graph}

A loop falls short when structure emerges in the work itself. Sumanth lists three conditions:

- The work splits into parallel streams that should run concurrently rather than sequentially.
- Different agents need different contexts, memories, or permissions.
- You need explicit control flow where you can trace what decision was made where.

According to Sumanth, this choice is not made at the start of design. You push the loop forward, watch where it breaks, and use that failure to decide which node to split out next.

Kopadze proposes a simple test for whether work can be parallelized. Walk through the current workflow step by step and ask at each step: "Does this step actually need the output of the previous step?" If yes, the edge is real and order must be preserved. If not, there is no edge—waiting is wasted time, and the two tasks can run concurrently. Kopadze calls these "fake edges." His example is investigating a bug in file A and then a bug in file B: investigating B does not inspect A's result, so they are sequential only because you typed them that way.

Google's video poses a related question from another angle to help make the call: can you draw the workflow before the input arrives? If you can, draw it and build a graph. If the shape itself changes with the input—as in deep research, where you do not know upfront what the graph will look like—use a dynamic workflow where code determines the shape at runtime ([Graph Engineering with ADK: 5:20–](https://www.youtube.com/watch?v=Mzr7byMFy_4&t=320s)).

"Graph Engineering 101" also brings up agent swarms as an option when the problem is ambiguous. In a graph, the designer specifies each node, what happens at each step, and the shape of the data; in return for predictability, debuggability, and control, the problem must be strictly definable. In a swarm, you give each agent only a role and hand over the problem, allowing flexible handling of ambiguous tasks. The video summarizes the split as graphs for tasks whose steps are known upfront—like pull-request reviews—and swarms otherwise ([Graph Engineering 101: 4:19–](https://www.youtube.com/watch?v=IrW0_f-w4kA&t=259s)).

Kopadze also lists cases where you should not use a graph: small tasks like adding a single function, tasks where you want to approve every step, exploratory work where you do not yet know what you are looking for, and work whose steps genuinely depend on one another. As Kopadze puts it, graphs buy breadth, not better judgment. If the fake-edge test turns up no pair of tasks without an edge between them, what you have is a loop—and it should stay a loop.

That advice applies when your goal is speed through parallelism. Sumanth's third condition and the predictability noted in Google's video hold even with no parallel branches at all. For work where writing branches and human-approval points into code so they can be traced later is valuable in itself, there is reason to express a sequential workflow as a graph.

Anthropic notes the same boundary for its own multi-agent research system: domains where all agents need to share the same context, or where dependencies between agents are heavy, do not fit current multi-agent setups—most coding tasks, for instance, have fewer genuinely parallelizable parts than research (Anthropic, June 2025).

## Basic Shapes: Fan-Out, Join, and Router {#patterns}

Only a few shapes appear in work graphs. Google's two videos explain the same three shapes through different examples.

The example in "Graph Engineering 101" is automating pull-request reviews. First, five checks on the pull request run concurrently—this is fan-out. Next, you wait for the slowest one to finish and combine the results—this is join. Finally, you send execution to different destinations depending on the result: to a fixing agent if a check fails, or to human approval if all pass—this is a router ([Graph Engineering 101: 1:29–](https://www.youtube.com/watch?v=IrW0_f-w4kA&t=89s)).

The example in "Graph Engineering with ADK" is an agent that advises how to run a marathon. Wang first shows a version where one agent does everything in a single long prompt promising to check the weather, analyze the course, assess fitness, and build a strategy. The answer comes back confident and specific, but because neither a weather API nor course data is connected, every number is fabricated. As in this tool-less demo, when all steps sit inside a single model call, nothing is fetched, nothing can be checked, and nothing can be trusted. What needs fixing, Wang explains, is not the prompt but the architecture ([Graph Engineering with ADK: 0:30–](https://www.youtube.com/watch?v=Mzr7byMFy_4&t=30s)).

From there, the video rebuilds the graph in small pieces:

**Separate function nodes from agent nodes.** Fetching race-day conditions is a plain Python function; it makes no model call and costs zero tokens. The agent is what reads those conditions and writes advice. Wang states the principle: put deterministic work in functions, and reasoning in models ([Graph Engineering with ADK: 1:50–](https://www.youtube.com/watch?v=Mzr7byMFy_4&t=110s)).

**Run independent fetches concurrently.** Weather, course, and fitness do not depend on one another, so three edges fan out from the start ([Graph Engineering with ADK: 2:46–](https://www.youtube.com/watch?v=Mzr7byMFy_4&t=166s)).

**Leave joining to a node.** The join node waits for all three branches and collects their outputs into a single dictionary keyed by node name. You do not need to write a synthesizer agent yourself ([Graph Engineering with ADK: 3:30–](https://www.youtube.com/watch?v=Mzr7byMFy_4&t=210s)).

**Write routers deterministically whenever you can.** When varying the plan for hot, cold, or normal weather, you could ask a model to classify, but that costs tokens and can misread. Model-based routers fit free-text inputs that lack signals an `if` statement can read; when the options are closed and the signal is in the data, an `if`-statement router is more reliable and cheaper ([Graph Engineering with ADK: 3:45–](https://www.youtube.com/watch?v=Mzr7byMFy_4&t=225s)).

The resulting graph has three parallel fetches, one join, and one strategist—only a single model call, at the strategist ([Graph Engineering with ADK: 5:00–](https://www.youtube.com/watch?v=Mzr7byMFy_4&t=300s)).

What Kopadze calls the "diamond" shape adds verification to this. Work fans out, several workers investigate in parallel, something verifies their results, and everything merges into one answer. Kopadze names the stages fan-out, reduce, and synthesize: fan out to gather breadth, deduplicate and compress with plain code, and let a final agent write the answer. Not spending model calls on work like deduplication matches the principle in Google's video.

What makes these shapes work is the node contract. Kopadze lists three requirements for a node to be usable in a graph: one narrow job, a defined input, and a defined output. A node whose output is free-form prose can only be read by a human; when the output schema is fixed, the next node can consume it without guessing. Buzzoni makes the same point at scale: if dozens of agents reply in prose, the aggregator gets overwhelmed, whereas returning a fixed structure lets results be merged without judgment calls. Input/output schemas on ADK nodes and `schema` in Claude Code enforce this contract on the tooling side.

## Put the Verifier in a Separate Context {#verifier}

What separates a real graph from an expensive toy, Kopadze argues, is the verifier. Because models miss many of their own mistakes, you must never let the agent that did the work verify that work. Place a separate node on the edge whose sole job is to try to disprove the result before it advances.

There is one requirement: the verifier needs a blank context. If you pass it the same conversation history as the worker, the verifier will rubber-stamp rather than check. Kopadze writes that a graph of agents sharing a single context is just a loop in disguise—it fails the same way, only slower and at higher cost. What you check should also be a real signal—such as whether the tests actually pass—rather than whether the agent said it finished.

This pattern is used in large-scale real work. Jarred Sumner, who rewrote Bun from Zig to Rust, wrote that he placed at least two adversarial reviewers against every implementer. The reviewers' sole job, in a separate context, was to look for ways a change could introduce bugs or fail to work; implementers did not review, and reviewers did not implement. Sumner explains it like human code review: the Claude writing code wants its change accepted, while the reviewing Claude wants to find problems (Bun blog, July 2026).

Even that can fall short, Kopadze continues. No matter how many verifier or audit nodes you stack, if the numbers they check against come from the same system, everything will look consistent while nothing has actually been verified. Wiring alone cannot produce truth, so a graph needs an "anchor"—an indisputable signal such as tests that actually ran and passed, or real revenue deposited in an account. He also advises keeping the rules an optimizer would be tempted to weaken out of its reach.

The final step in Buzzoni's article arrives at the same place. Once a week, a single agent reads the run history and proposes edits to the procedures and constraints files—but its output is a diff, and a human approves it. An agent able to rewrite its own constraints unchecked will eventually delete inconvenient rules and explain why doing so was reasonable, Buzzoni writes.

## Checking Against the Tools: ADK 2.0 and Claude Code {#tools}

Let us check how the features discussed in the articles and videos are documented in the official tool docs.

### Google ADK 2.0

Google's Agent Development Kit (ADK) added graph-based workflows in version 2.0. According to the documentation, they are available in v2.0.0 for Python, TypeScript, and Go, and marked experimental in Kotlin.

A graph is defined by passing `edges` to `Workflow`. Nodes can be agents, tools, custom functions, human input, or nested workflows, and `JoinNode` is used for joining. Written in the documentation's notation, just the wiring for the marathon example looks like this (with individual node definitions omitted, so this snippet will not run as-is):

```python
from google.adk import Workflow
from google.adk.workflow import JoinNode

join = JoinNode(name="join")

root_agent = Workflow(
    name="race_plan",
    edges=[
        ("START", fetch_weather, join),
        ("START", fetch_course, join),
        ("START", fetch_fitness, join),
        (join, strategist),
    ],
)
```

Writing multiple lines from `"START"` creates parallel paths, and `JoinNode` waits for all predecessor nodes to finish before passing a dictionary of outputs keyed by node name downstream. For branching, a function node returns `Event(route=...)`, and a dictionary in `edges` dispatches to the target. Loops are written as an edge pointing back from a later node to an earlier node; a cycle made purely of unconditional edges is rejected when building the workflow.

Several other features relate to the points raised in the articles:

- **Human input.** Placing a node that returns `RequestInput` pauses the workflow until the user's reply arrives, then passes that reply to the next node. It is a non-model node.
- **Retries and timeouts.** Per node, you can configure attempt counts, backoff delays, exception types to retry, and per-attempt timeouts. The docs advise retrying only transient errors and making retried operations safe to repeat.
- **Dynamic workflows.** When the path depends on the input, instead of a static graph you can write loops and conditionals in regular code and invoke nodes directly. Completed child nodes are recorded and skipped on resume.

The docs also note caveats: every node feeding into a `JoinNode` must produce an output—if a branch finishes with no output, its value is missing at the join and the failure surfaces downstream away from the root cause. In addition, some integrations may not be compatible with graph-based workflows.

### Claude Code Dynamic Workflows

What Kopadze uses in his walkthrough is Claude Code's dynamic workflows. According to the official docs, these are JavaScript scripts that orchestrate many subagents at once, written by Claude for the task you describe and executed by the runtime in the background.

The docs explain the difference from subagents and skills in terms of who holds the plan. With subagents, Claude decides step by step what to run next and every result enters its context; with a workflow, the script holds the loops, branches, and intermediate results, so only the final answer remains in Claude's context. Kopadze's observation that moving coordination into code avoids spending context on handoffs between agents lines up with this.

How you trigger them differs slightly from Kopadze's post. His post says including the word "workflow" in a prompt suffices; the docs specify either adding the keyword `ultracode` to your prompt or explicitly asking to use a workflow (such as "use a workflow"). Before running, the planned steps are shown for approval (depending on the permission mode).

As an example of a saved script, the docs provide the following—written to run inside the workflow runtime rather than as a standard JavaScript module:

```javascript
export const meta = {
  name: 'audit-routes',
  description: 'Audit every route handler for missing auth checks',
}

const found = await agent('List every .ts file under src/routes/.', {
  schema: { type: 'object', required: ['files'], properties: { files: { type: 'array', items: { type: 'string' } } } },
})

const audits = await pipeline(found.files, file =>
  agent(`Audit ${file} for missing authentication checks.`, { label: file }),
)

return audits.filter(Boolean)
```

`agent()` launches a single subagent, `pipeline()` runs one per list item, and `parallel()` runs a group of tasks concurrently and waits for all of them. Passing `schema` makes the subagent return structured JSON matching that schema instead of prose; if validation fails, it retries up to 5 times by default before failing the call. This corresponds to the node contract.

The script shown in Kopadze's post uses a form like `agent({ task, schema, model: "cheap", freshContext: true })`, whose arguments differ from the documented API and is better read as pseudocode illustrating the concept.

Limits are also explicitly documented:

| Limit | Details |
| --- | --- |
| User input during execution | Not supported; if you need approval between stages, run each stage as a separate workflow |
| Concurrent agents | Default max 16; lower on machines with fewer CPUs (configurable via env var from 1 to 256) |
| Total agents per run | 1,000 |
| Items per `parallel()` or `pipeline()` call | Up to 4,096; exceeding this throws an error |
| Script permissions itself | No direct filesystem or shell access; reads, writes, and commands go through agents |

The first limit touches the "human gate" example in Kopadze's post. One of his instruction examples writes a single workflow that presents a research summary, stops, and proceeds to writing after approval. Under the docs, that has to be split into separate workflows for research and writing—a difference from ADK, where a human-input node can sit mid-graph.

Successful runs can be saved as commands under a project's `.claude/workflows/` or personal `~/.claude/workflows/` directory and invoked afterward with `/name`, just as Kopadze describes.

For running jobs periodically while no one is around, there are cloud-based scheduled tasks (formerly called routines), which can be triggered on a schedule, via API calls, or by GitHub events. The docs mark them as a research preview whose behavior and limits may change.

### Kimi Agent Swarm

Buzzoni's post uses Moonshot AI's Kimi Agent Swarm for parallel execution, noting that up to 300 agents can be assigned to a single problem. According to Kimi's official help docs, support for running up to 300 subagents concurrently arrived with K2.6 in April 2026, and Agent Swarm now runs on K3; the new cap under K3 is not stated in the help docs. The trigger conditions and scheduled-run syntax shown in Buzzoni's post are best read as conventions he defined for his own workspace rather than verified product syntax.

## Where Graphs Break {#failures}

Kopadze names three failure modes specific to graphs: "context collapse," where raw outputs from many nodes flood the final stage and blow past its context limit; "false independence," where two nodes look independent in their prompts but contend for the same file or rate-limited API; and "silent node failures," where one of many nodes dies yet gets folded into a report that looks complete. His original post shows mitigation snippets for each; here we look at how the latter two show up in real work and tool specs.

False independence actually happened during the Bun rewrite. When Sumner aimed a workflow at 1,448 files, within about two minutes one Claude ran `git stash` before committing, another ran `git stash pop`, and another ran `git reset HEAD --hard`, trampling one another's work. Sumner fixed this by forbidding all git commands except committing a single named file and splitting the work across four worktrees with 16 Claudes running in each (Bun blog). Separating parallel work with worktrees is also covered in [another article](/blog/agent-engineering-setup#parallel).

Whether silent failures happen depends on how failures are represented and how the join side receives them. According to the Claude Code docs, an `agent()` call that is aborted or hits an unrecoverable error returns `null`, and `pipeline()` keeps that `null` in the results array—which is why the example script above ends with `.filter(Boolean)`. When failures come back as `null` and get filtered out before aggregation, failing to compare the count after filtering against what was expected risks moving ahead without noticing missing items. The ADK docs' warning on `JoinNode` is slightly different: if a branch finishes without output, the failure surfaces downstream away from the originating node.

Another caution comes through in the ADK docs: because a retry re-runs the entire node, a node that writes externally before failing can write twice. The docs recommend making writes idempotent or moving side effects into a separate node after the flaky call succeeds.

## The Other Graph: Giving Shape to Memory {#memory-graph}

Buzzoni's post uses a graph not to wire tasks together, but to shape the data agents leave behind. His starting point is what it takes for a system to improve across runs: something must carry over to the next run, and something must reject bad work before it carries over. Loops provide the first; a graph gives memory a queryable structure.

The article's example is mapping relationships among companies, people, and regulatory filings in a market. Before running agents, you define in a file what counts as a node, what relationships count as edges, and what qualifies a node as verified. You also prepare an alias table upfront so the same company appearing under different names does not split into separate nodes. Edges carry source citations so you can trace afterward why a claim holds.

What stands out to me is using the resulting graph as the input to the next run. Rather than a fixed list, Buzzoni writes, the prompt at startup becomes a query against the graph: send agents only to unverified nodes or nodes that have not been checked in a while, and skip verified, fresh ones; for nodes with contradictions, send two agents from different starting points. A second run costs a fraction of the first because settled work is skipped. Human corrections are also written into files read on every startup rather than left inside chat history. The full sequence, from node definitions to scheduled runs, is in the [original post](https://x.com/Mr_Buzzoni/status/2096128417108287566).

Here is my own comparison. In Buzzoni's setup, what the next run works on is selected from the state of stored data—unverified, stale, or conflicting items become a list processed at runtime, whose size is not known before the run begins. Under Google's split, that corresponds to cases where you cannot draw the diagram before input arrives: a dynamic workflow in ADK, or in Claude Code a pattern where an initial agent returns a list and `pipeline()` runs over it. The number of target items is separate from the number of concurrent agents, which follows the tool's cap. Skipping already-settled work does not by itself require a graph—a table or cache with item IDs and verification timestamps works too, and Claude Code workflows also have a mechanism to reuse completed agent results on resume when conditions match. Where the graph structure earns its keep is in selecting targets by walking relationships among them, as in Buzzoni's rule prioritizing nodes referenced by many others. How much cost drops across repeated runs depends on how much work can be reused versus the cost of checking what changed.

On Google's side, the closest counterpart is Wang's Graph RAG walkthrough. The scenario is matching skills and needs to help people stranded on a planet. People, skills, needs, and locations live in a Spanner graph, with embeddings on skills: searching for "medic" finds "Medical Training" with no shared characters via semantic search, and traversing the graph from there reaches the people who hold that skill. Wang explains the difference from conventional RAG as being able to traverse relationships after finding something similar to add context ([Graph RAG walkthrough: 34:00–](https://www.youtube.com/watch?v=29XY3rW6AAE&t=2040s)). For queries needing both strict criteria like location and semantic proximity, she uses hybrid search that blends rankings from keyword and semantic search ([Graph RAG walkthrough: 38:30–](https://www.youtube.com/watch?v=29XY3rW6AAE&t=2310s)).

Data graphs are not useful everywhere. Barbaste and colleagues report that none of the 11 coding agents they examined used embeddings for code search; all relied on deterministic methods such as string search like ripgrep or syntax parsing. They advise anyone considering semantic search for code to prove on their own tasks that it beats existing methods before adding the infrastructure. Reading source code differs from work like mapping companies, where the entities and their relationships are themselves the object of study.

## Cost and Human Oversight {#cost}

Graphs burn far more tokens than ordinary chat. As Kopadze writes, what gets cheaper is coordination, not the work itself.

Anthropic has published figures for its research system: by its data, single agents use roughly 4 times as many tokens as chat, and multi-agent setups use roughly 15 times as many. To be economically viable, the task needs enough value to pay for the added performance (Anthropic, June 2025).

The Bun rewrite is an example at the high end. According to Sumner, 535,496 non-comment lines of Zig were ported to Rust across roughly 50 dynamic workflows run continuously over 11 days. At peak, four workflows of 16 Claudes each ran simultaneously—around 64 Claudes in parallel. Tokens used through merge came to roughly $165,000 at API rates. Sumner estimates that by hand the work would have taken three engineers familiar with the codebase about a year.

Cost is not the only takeaway from that case. For most of those 11 days, Sumner watched the workflows, read outputs himself, and had Claude fix the loop whenever he spotted a problem. Before running on all files, he tested on three; when something went wrong, his rule was to fix the procedure generating the code rather than edit the code by hand. The model used was an unreleased Claude Fable 5, and Sumner is at Anthropic (which acquired Bun). Kopadze also notes criticism questioning whether anyone can safely review that volume of AI-written code.

Tools also provide ways to start small. The Claude Code docs recommend estimating cost on a single directory before running across an entire repository. By default, a warning appears when a workflow plans more than 25 agents or is projected to exceed 1.5 million tokens—though the warning only informs and neither stops nor caps execution. If you configure a target agent count yourself, that number replaces 25 as the threshold, and if `ultracode` is enabled in the session, the warning does not appear at all. What you can rely on to bound scale is not the warning, but the runtime limits in the table above and the scope you choose yourself—and even those cap processing scale, not dollar spend. You can configure the target number of agents Claude aims for when writing workflows (default under 10, or under 5 on the Pro plan), which is likewise guidance rather than a hard cap. Kopadze's instruction template putting a "20 files max" cap on the initial run reflects the same thinking.

For scheduled runs, Buzzoni advises matching the cadence to how fast the underlying data actually changes: checking a market every day when it only moves once a month—and paying for it—is the most common path to concluding that agents are too expensive.

## New Names, Old Ideas {#naming}

Whether graph engineering is genuinely new is a question the authors themselves answer.

Sumanth devotes a section to the skeptical view: LangGraph launched in January 2024, meaning connecting multiple agents with explicit state and control flow was documented and usable more than a year before anyone called it graph engineering. He also traces the shifting labels—prompt engineering became context engineering, then harness engineering, then loop engineering, and now graph engineering—arguing they mostly describe the same work from slightly different distances.

Kopadze likewise acknowledges engineers who point out this is an old idea with a new name, and calls that good news: a pattern that has kept critical systems running for 30 years is one you can trust with your work. At the end of Google's video, asked whether we are just reinventing data structures and algorithms for the agent era, the answer is "maybe" ([Graph Engineering 101: 5:20–](https://www.youtube.com/watch?v=IrW0_f-w4kA&t=320s)).

Barbaste and colleagues add a related observation: none of the 11 coding agents they inspected imported general-purpose agent frameworks—such as LangChain, LangGraph, AutoGen, or Google's ADK—in their execution paths. Not even Gemini CLI used Google's own framework. Every loop was handwritten using standard async primitives in its language. From this, the paper recommends against using those frameworks when building an agent execution runtime itself.

That, however, is about building the harness of a coding agent; it does not mean tools like ADK are ill-suited to applications that wire business procedures into graphs. The paper also notes its own limitations: it read source code rather than benchmarking live runs; for Claude Code, its analysis rested on a source snapshot circulated in March 2026 rather than an official release, making it the weakest on reproducibility; and the finding that no frameworks were used came from checking dependency lists and imports without tracing dynamic imports.

Even if the name is just a new phrasing of old ideas, the engineering judgment remains: how much to leave to a single loop, and where to pull structure out into code.

## In What Order to Add Them {#order}

Here is the material above rearranged into the order you actually build, as my own summary:

1. **Make a single loop able to stop itself.** Put numerically decidable stopping conditions and gates outside the agent first, starting with deterministic checks that call no model.
2. **Check the current procedure for fake edges.** If steps do not use prior results—and do not contend for the same files, side effects, or rate-limited APIs—those are candidates to parallelize. If parallelism is your only goal and you find none, keep it as a loop.
3. **Give extracted nodes a contract.** One job, fixed input, fixed output. Put fixed processing in functions and save models for where judgment is needed.
4. **Put the verifier in a separate context from the worker.** Check against an immovable signal—such as tests that actually ran—rather than the agent's own report.
5. **Count at the join.** Compare the expected count against what arrived so missing items are never waved through silently. For large joins, layer batch summaries.
6. **Run small and watch the cost.** Test on a capped subset to check per-run cost before scaling out, inspecting for shared files or APIs at the same time.
7. **Carry corrections into the next run.** Rather than fixing things in conversation, append them to procedure and constraint files, and keep write access to those files behind human approval.

## Sources {#sources}

**X Articles and Posts**

- Anatoli Kopadze, [Graph Engineering explained: what it is, when to use it and when not to](https://x.com/AnatoliKopadze/status/2080668775796314331) (July 24, 2026), [introductory post](https://x.com/AnatoliKopadze/status/2097380989538591155) (September 8, 2026)
- Sumanth, [Loop vs Graph Engineering Clearly Explained](https://x.com/Sumanth_077/status/2089728772979544288) (August 18, 2026), [introductory post](https://x.com/Sumanth_077/status/2097689190712692965) (September 9, 2026)
- Mr. Buzzoni, [300 Agents, One Graph, and a Loop That Edits the Loop](https://x.com/Mr_Buzzoni/status/2096128417108287566) (September 5, 2026), [post introducing the paper](https://x.com/Mr_Buzzoni/status/2119730968437432423) (November 9, 2026)
- Peter Steinberger, ["Are we still talking loops or did we shift to graphs yet?"](https://x.com/steipete/status/2078277297791189132) (July 2026)

**Paper**

- Paul Barbaste, Tristan Darrigol, Germain Vu, Tom Wiltberger, [Harness Engineering: Anatomy, Architecture, and Evolution of Coding Agents — A Source-Code Study of Eleven Systems](https://arxiv.org/abs/2609.00006) (arXiv, July 2026)

**Google Videos and Documentation**

- Google Cloud Tech, [Graph Engineering 101](https://www.youtube.com/watch?v=IrW0_f-w4kA) (September 3, 2026; Tilde Thurium, Annie Wang)
- Google Cloud Tech, [Graph Engineering with ADK](https://www.youtube.com/watch?v=Mzr7byMFy_4) (September 10, 2026)
- Annie Wang, [Build a Graph RAG AI Agent (Hybrid Search + RRF)](https://www.youtube.com/watch?v=29XY3rW6AAE) (February 17, 2026)
- Agent Development Kit, [Graph-based agent workflows](https://adk.dev/graphs/), [Build graph routes for agent workflows](https://adk.dev/graphs/routes/), [Dynamic agent workflows](https://adk.dev/graphs/dynamic/), [Human input for agent workflows](https://adk.dev/graphs/human-input/), [Handle node failures with retries and timeouts](https://adk.dev/graphs/retry/)

**Anthropic, Bun, Moonshot AI**

- Claude Code, [Orchestrate subagents at scale with dynamic workflows](https://code.claude.com/docs/en/workflows), [Run agents in parallel](https://code.claude.com/docs/en/agents), [Automate work with scheduled tasks](https://code.claude.com/docs/en/routines)
- Anthropic, [How we built our multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system) (June 2025)
- Jarred Sumner, [Rewriting Bun in Rust](https://bun.com/blog/bun-in-rust) (July 8, 2026)
- Kimi, [Agent Swarm](https://www.kimi.com/en/help/agent/agent-swarm)

**Related Writing**

- LangChain, [LangGraph](https://blog.langchain.dev/langgraph/) (January 17, 2024)
- Addy Osmani, [Loop engineering](https://addyosmani.com/blog/loop-engineering/)

Tool features, limits, and availability vary by version. Procedures and figures appearing in X posts reflect the authors' own experience and perspective.

## Reference Videos {#videos}

### Google Cloud Tech — Graph Engineering 101 (September 2026)

```youtube
IrW0_f-w4kA
Graph Engineering 101
```

[Watch the original video on YouTube](https://www.youtube.com/watch?v=IrW0_f-w4kA)

- [0:29: Difference between harness, loop, and graph](https://www.youtube.com/watch?v=IrW0_f-w4kA&t=29s)
- [1:29: Structuring a pull-request review with fan-out, join, and router](https://www.youtube.com/watch?v=IrW0_f-w4kA&t=89s)
- [3:17: Difference from knowledge graphs](https://www.youtube.com/watch?v=IrW0_f-w4kA&t=197s)
- [3:44: Difference from loop engineering](https://www.youtube.com/watch?v=IrW0_f-w4kA&t=224s)
- [4:19: Difference from agent swarms](https://www.youtube.com/watch?v=IrW0_f-w4kA&t=259s)

### Google Cloud Tech — Graph Engineering with ADK (September 2026)

```youtube
Mzr7byMFy_4
Graph Engineering with ADK
```

[Watch the original video on YouTube](https://www.youtube.com/watch?v=Mzr7byMFy_4)

- [0:30: Example of one long prompt fabricating numbers](https://www.youtube.com/watch?v=Mzr7byMFy_4&t=30s)
- [1:50: Two-node graph of function and agent](https://www.youtube.com/watch?v=Mzr7byMFy_4&t=110s)
- [2:46: Fan-out and parallel processing](https://www.youtube.com/watch?v=Mzr7byMFy_4&t=166s)
- [3:30: The join node](https://www.youtube.com/watch?v=Mzr7byMFy_4&t=210s)
- [3:45: Model-based router vs. deterministic router](https://www.youtube.com/watch?v=Mzr7byMFy_4&t=225s)
- [5:20: The question of whether to use a graph](https://www.youtube.com/watch?v=Mzr7byMFy_4&t=320s)

### Annie Wang — Build a Graph RAG AI Agent (February 2026)

```youtube
29XY3rW6AAE
Build a Graph RAG AI Agent (Hybrid Search + RRF) | Google ADK + Gemini + Spanner
```

[Watch the original video on YouTube](https://www.youtube.com/watch?v=29XY3rW6AAE)

- [11:30: The scenario and problems with conventional approaches](https://www.youtube.com/watch?v=29XY3rW6AAE&t=690s)
- [14:30: Inspecting graph data in Spanner](https://www.youtube.com/watch?v=29XY3rW6AAE&t=870s)
- [34:00: Difference between Graph RAG and conventional RAG](https://www.youtube.com/watch?v=29XY3rW6AAE&t=2040s)
- [38:30: Keyword, semantic, and hybrid search](https://www.youtube.com/watch?v=29XY3rW6AAE&t=2310s)
