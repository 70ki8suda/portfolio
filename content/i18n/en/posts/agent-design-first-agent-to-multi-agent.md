---
translationOf: "agent-design-first-agent-to-multi-agent"
sourceHash: "f6fedf747e9ab99b377ef32a8e1e6e5bfbbc2a8a843a5db0c78b05864026e975"
title: "What to Add to an Agent, and in What Order — First Agent, Memory, Long Pauses, MCP, and Multi-Agent Systems"
description: "A video circulated on X as 'Google's 1-hour agent course' turned out to be a compilation of nine explanatory videos published by Google Cloud Tech between March and July 2026. This post organizes those nine videos in order—covering the first agent, three layers of memory, work that pauses for days, MCP vs. APIs, and multi-agent systems—and cross-checks the video explanations against current ADK documentation, the MCP specification, and published sample code."
---

After building a single agent, it is easy to hesitate over what to add next. What should be kept after a conversation ends? Where does an agent sit while waiting days for a human reply? How should external tools be connected? When does a single agent stop being enough?

A roughly 72-minute video circulated on X in November 2026 as "Google's 1-hour agent course" proceeds in that exact order. The video attached to the post is an edited compilation stitching together nine explanatory videos published separately by Google Cloud Tech on YouTube between March and July 2026. There are four speakers. This article organizes the contents of the nine videos in that sequence and cross-checks them against the documentation of Google's Agent Development Kit (ADK) used in the videos, the MCP specification, and the published sample code.

The original videos are embedded [at the end of the article](#videos). Because the distinction among the terms *harness*, *loop*, and *graph* was covered in [a separate article](/blog/harness-loop-graph-engineering), it will not be repeated here.

## Contents

- [The Nine Videos and the Order of Additions](#map)
- [The First Agent: Planner, Writer, and Checker](#first)
- [What Actually Stops the Loop?](#loop-stop)
- [Splitting Memory into Three Layers](#memory)
- [Work That Pauses for Days](#long-running)
- [MCP and APIs Have Different Counterparts](#mcp)
- [The Failure Visible on the Demo Screen](#mcp-demo)
- [Reasons to Split into Multiple Agents](#multi)
- [What to Verify Before Adding Each Piece](#order)
- [References](#sources)
- [Reference Videos](#videos)

## The Nine Videos and the Order of Additions {#map}

Listed in the order they were stitched together, the nine videos are as follows. Their publication dates do not match the compilation order.

| Stage | Video | Speaker | Published | Length |
|---|---|---|---|---|
| First agent | AI agents explained: Build your first agent in 8 minutes | Smitha Kolan | June 10, 2026 | 8m 29s |
| Memory (short-term) | How to add short-term memory to your AI agent | Annie Wang | March 26, 2026 | 6m 03s |
| Memory (persistent) | How to add persistent memory to your AI agent | Annie Wang | April 8, 2026 | 7m 24s |
| Memory (long-term) | AI agent long-term memory with memory bank | Annie Wang | April 16, 2026 | 6m 43s |
| Long pauses | Building long-running AI agents with ADK | Addy Osmani | June 16, 2026 | 5m 32s |
| Long pauses | 3 patterns to build long-running AI agents | Addy Osmani | June 18, 2026 | 5m 59s |
| MCP | How to build an AI Agent and MCP Server (step-by-step) | Smitha Kolan | June 18, 2026 | 7m 54s |
| MCP | MCP vs API: Why traditional APIs are failing AI agents | Smitha Kolan | July 1, 2026 | 12m 25s |
| Multi-agent | Intro to multi-agent systems with ADK | Greg Baugues | June 8, 2026 | 11m 52s |

Every video uses ADK as its concrete subject, but the questions they address are not limited to ADK. Below, we go through them in this order.

## The First Agent: Planner, Writer, and Checker {#first}

Kolan explains an agent as "software that doesn't just answer, but decides and acts." It looks at a request, figures out the necessary steps, calls APIs or runs code, observes the results, and decides what to do next ([First agent: 0:27](https://www.youtube.com/watch?v=Zqno_vux6d8&t=27s)). As the foundation, she cites the 2022 ReAct paper: rather than having a model produce a response in a single shot, it cycles through thinking, calling a tool, observing the result, and deciding the next step ([First agent: 0:50](https://www.youtube.com/watch?v=Zqno_vux6d8&t=50s)).

Next, she divides how agents operate into three styles. Sequential agents follow fixed steps—predictable, at the cost of flexibility. Reactive agents choose the next move by looking at the current state—flexible, without planning ahead. Planning agents lay out a plan first and then execute it. Kolan's rule of thumb is sequential for tasks with fixed steps, reactive for changing situations, and planning for multi-step goals with dependencies ([First agent: 1:31](https://www.youtube.com/watch?v=Zqno_vux6d8&t=91s)).

The example task is an agent that writes blog posts. Given a topic, it creates an outline, turns it into a body draft, and returns alternative title candidates. The code is built from the following parts ([First agent: 3:32](https://www.youtube.com/watch?v=Zqno_vux6d8&t=212s)):

- **Planner (`blog_planner`).** Creates a Markdown outline from the topic. The instruction specifies the output shape: title, short introduction, 4–6 sections, and conclusion. Specifying the shape stabilizes the output, Kolan explains.
- **`output_key`.** The planner's output is saved to shared state under the name `blog_outline`. The video explains that the next agent can automatically receive it. However, what `output_key` specifies is where the value is stored. In the published code, the instructions for the checker and the writer mention the key name, and the `{blog_outline}` syntax for interpolating the value into the instruction text does not appear. Whether the value is passed without relying on conversation history cannot be confirmed merely by reading the code.
- **Checker (`OutlineValidationChecker`).** Writes nothing new; it only inspects the outline. It is instructed to return `ok` if the title, introduction, 4–6 sections, and conclusion are all present, and otherwise `retry` along with what is missing.
- **Loop (`LoopAgent`).** Places the planner and the checker inside a container that repeats up to three times. The writer (`blog_writer`) and a body checker are assembled in the same way.
- **Agent as a tool (`AgentTool`).** Wraps the two loops as tools and hands them to the top-level agent (`Blogger`). These two are the only tools `Blogger` can call, and its instructions lay out the sequence: call the planner, call the writer, and finally attach three title candidates and two short teaser blurbs ([First agent: 6:29](https://www.youtube.com/watch?v=Zqno_vux6d8&t=389s)).

Even in this very first example, there is already more than one component. The role that writes and the role that checks are separated, and a role's output is saved to state under a name. Both state—which reappears in the memory videos—and `AgentTool`—which reappears in the multi-agent video—are already used here once.

## What Actually Stops the Loop? {#loop-stop}

In the video's explanation, if the checker says `ok`, the loop ends; if it says `retry`, the planner runs again ([First agent: 4:50](https://www.youtube.com/watch?v=Zqno_vux6d8&t=290s)).

The ADK documentation states this point more strictly. `LoopAgent` does not decide on its own when to stop. It stops either when it reaches the count specified by `max_iterations`, or when an inner agent emits an "escalation" signal. That signal is triggered by setting `escalate` to true on an event inside a tool or callback, or by using the built-in `exit_loop` tool. Looking at the source code of the loop implementation itself, the text returned by an agent is not used to decide whether to end the iterations. Note that the implementation also has a path that pauses invocation; this is a pause to be resumed later, not completion.

In the codelab and repository code linked from the video description, the checker is an ordinary model-backed agent that simply returns the text `"ok"` or `"retry"`, which is saved to state. No tool like `exit_loop` is provided to it. The quotation below omits comment lines from the relevant portion:

```python
class OutlineValidationChecker(Agent):
   def __init__(self):
       super().__init__(
           name="OutlineValidationChecker",
           model=MODEL,
           instruction="""
Check the outline in state `blog_outline`. If it has a title, intro, 4–6 sections, and a conclusion, respond exactly "ok".
Otherwise respond exactly "retry" and list missing pieces.
""",
           output_key="validation_result",
       )

robust_blog_planner = LoopAgent(
   name="RobustBlogPlanner",
   sub_agents=[blog_planner, OutlineValidationChecker()],
   max_iterations=3,
)
```

The author has not executed this code. Insofar as one compares the documentation's explanation with the code, the text `"ok"` alone does not terminate the loop; what stops it appears to be `max_iterations=3`. If so, unless a pause or error occurs midway, even if the first outline passes, the planner and checker will run three full rounds. In that case, extra model calls are incurred, and a passing outline could even be rewritten in later rounds.

The design takeaway here is not limited to ADK: do not leave termination conditions as raw words returned by a model—bind them to a termination signal on the runtime side. You need both a way to signal success and an upper limit on retries. Putting stop conditions and gates outside the agent was covered in detail in [a separate article](/blog/harness-loop-graph-engineering#loop-first).

There is also a difference in timing. As of November 19, 2026, the ADK documentation marks fixed workflow agents such as `LoopAgent` as deprecated in Python, TypeScript, Go, and Kotlin, noting that they have been replaced by graph-based workflows and dynamic workflows. The pattern shown in the video can still be read, but for new code one would consider designing with the current graph-based workflows. Whether it can be replaced one-for-one has not been verified.

## Splitting Memory into Three Layers {#memory}

Wang's three videos add memory one layer at a time, using a travel-planning agent as the running example. At the end of the third video, Wang herself summarizes them as three layers ([Long-term memory: 5:43](https://www.youtube.com/watch?v=KZPo15M2DbM&t=343s)).

| Layer | What It Keeps | Where It Lives in ADK | Across Restarts | From Another Conversation |
|---|---|---|---|---|
| Working memory | Record of utterances in a single conversation (events) and immediately needed values (state) | Session; default is `InMemorySessionService` | Lost | History and unprefixed state cannot be read |
| Persistent memory | Continuation of the same conversation and fixed facts per user | `DatabaseSessionService` and a custom preferences table | Survives | Preferences table can be read |
| Long-term memory | Facts extracted from past conversations, images, audio, and video | Memory service (Vertex AI Memory Bank in the video) | Survives | Readable via semantic similarity search |

### Working Memory: Events and State

A session is a single ongoing conversation. In Wang's first demo, the first request asks to "plan a 2-day trip to Lisbon," and the second asks to "plan day 2." When the second request is sent in a new session, the agent starts knowing neither the city nor day 1's plan. If the same session is reused, it reads the prior exchange and builds the continuation ([Short-term memory: 2:00](https://www.youtube.com/watch?v=vfVcDUCucSs&t=120s)).

A session holds two things. Events are the chronological log of every user utterance and agent reply. State is what Wang likens to small sticky notes, holding values you want to pull out immediately, like a restaurant name or a reservation number. Her explanation is that you use state because you do not want the model rereading 15 messages just to find a single value ([Short-term memory: 2:55](https://www.youtube.com/watch?v=vfVcDUCucSs&t=175s)).

State is also used to pass values between agents. In the video's example, the first agent outputs only a place name and saves it to the key `destination`, and the second agent receives that value to give directions. In the published code, `{destination}` is written into the second agent's instruction text, so the state value is interpolated there on each run. The blog agent stopped at saving the value and did not use this interpolation ([Short-term memory: 3:55](https://www.youtube.com/watch?v=vfVcDUCucSs&t=235s)).

What Wang stresses is how you write to state. You must not mutate the session object directly inside a tool. Such edits are not recorded in the event log, and later persistence layers will fail to save them. Writing to the state on the `context` object ADK passes to tools and callbacks ensures the change is recorded alongside the events ([Short-term memory: 4:25](https://www.youtube.com/watch?v=vfVcDUCucSs&t=265s)). The ADK documentation carries the same warning: fetching a session and mutating its state directly bypasses event tracking and can cause data loss.

### Persistent Memory: Saving Conversations and Remembering Users

An in-memory session disappears when the app restarts. The second video fixes two separate problems.

The first is saving the conversation itself. Swapping `InMemorySessionService` for `DatabaseSessionService` writes utterances, replies, and state changes to a database. After a restart, if the user returns with the same session ID, the history and latest state are loaded and the conversation resumes. Wang emphasizes that the agent logic is left untouched—only the storage backend underneath the session service is swapped ([Persistent memory: 1:18](https://www.youtube.com/watch?v=HDqzJJhZsxw&t=78s)).

The second is remembering the user across conversations. Even if conversations are saved, a conversation started next week under a new session ID has no history to read. For this, you prepare a small table keyed by user ID and attribute name, storing fixed facts such as dietary restrictions or preferred transit. You give the agent two tools: one to read saved preferences and one to write them. In the instructions, you write the sequence: read at the start of the conversation, plan using what was read, and if you hear a new fact, save it before finishing ([Persistent memory: 3:07](https://www.youtube.com/watch?v=HDqzJJhZsxw&t=187s)).

The demo shows saving that the user is vegetarian and, in a new session across a restart, the agent reading that row back and reflecting it in the plan ([Persistent memory: 4:42](https://www.youtube.com/watch?v=HDqzJJhZsxw&t=282s)).

The ADK documentation also describes another mechanism for this use case. Prefixing a state key with `user:` binds the value to the user rather than a single session, sharing it across all sessions for the same user in the same app. With a database-backed session service, it persists across restarts as well. Maintaining your own table as in the video lets you define the schema and search method yourself. In the author's view, in the video's approach, the behavior of "always read at the start" relies on the model calling the tool, leaving open the possibility that it skips the read. Interpolating state values into the instruction text removes the need for the model to choose a tool. Whether the model properly uses the values it is given, however, remains a separate issue under either approach.

### Long-Term Memory: A Vault Searchable by Meaning

The third video starts by separating the roles of the session service and the memory service. The session service manages ongoing conversations so they can resume midstream. The memory service is a long-term vault ([Long-term memory: 1:10](https://www.youtube.com/watch?v=KZPo15M2DbM&t=70s)).

The video names two memory services. `InMemoryMemoryService` is for local testing; it is lost on restart and searches by keyword matching. Vertex AI Memory Bank stores memories in the cloud and searches by semantic similarity. In the video's example, searching for "two-wheeled vehicle" finds a record about bicycles ([Long-term memory: 1:28](https://www.youtube.com/watch?v=KZPo15M2DbM&t=88s)). Wang explains that this is not just a plain table, but a service that processes contents to extract useful facts and make them searchable. In configuration, you choose the model that extracts facts and the model that generates embeddings, and you can also specify topics to save such as "user preferences" or "travel experiences" ([Long-term memory: 2:14](https://www.youtube.com/watch?v=KZPo15M2DbM&t=134s)).

There are two ways to put memories in: calling `add_session_to_memory` at the end of a conversation to pass the entire session, or directly passing image, audio, or video files along with a short description ([Long-term memory: 3:04](https://www.youtube.com/watch?v=KZPo15M2DbM&t=184s)). On the retrieval side, the agent is given `PreloadMemoryTool`. This tool runs before every response, queries the vault using the user's new message, and injects relevant facts into the prompt. No special handling is needed inside the agent itself ([Long-term memory: 3:59](https://www.youtube.com/watch?v=KZPo15M2DbM&t=239s)).

The demo puts a conversation containing a photo of a building, a video of the sea, and audio of a town into the vault, and shows that in a new conversation after a restart, destinations matching the extracted preferences are returned ([Long-term memory: 4:25](https://www.youtube.com/watch?v=KZPo15M2DbM&t=265s)).

Compared with the current documentation, there are two differences. While the video covers two memory services, the current documentation also lists `VertexAiRagMemoryService`, which makes full conversation texts available for vector search. Also, the platform the video calls "Agent Engine" appears in the documentation under the names "Agent Platform" and "Agent Runtime." The class name `VertexAiMemoryBankService` has not changed.

The three layers serve both as an order of addition and as a criterion for where to place data. In the author's framing, there are three axes of judgment: Is the information needed after the conversation ends? Will it be read from another conversation? Can it be looked up by attribute name, or does it need to be searched by meaning? A reservation number goes in state, the fact that a user is vegetarian goes in a per-user table, and "a place like the building I showed you earlier" goes in the vault. What enters the long-term layer are "facts" extracted by a model. What gets dropped or paraphrased during extraction cannot be known without comparing against the original conversation.

## Work That Pauses for Days {#long-running}

Osmani's two videos address units of work longer than a conversation. Typical agent demos end as soon as a question is asked and answered. Even if one lasts 10 or 15 minutes, everything happens inside a single context window. Long-running agents are the opposite: they preserve state across sessions and run over hours, days, or sometimes weeks. The unit of work is not a prompt, but a workflow—that is how Osmani puts it ([Three patterns: 0:11](https://www.youtube.com/watch?v=l6KeLCuB90o&t=11s)).

As the conditions for this to hold, Osmani lists three requirements ([Three patterns: 0:57](https://www.youtube.com/watch?v=l6KeLCuB90o&t=57s)):

1. **Truly go to sleep.** While waiting, the agent does not poll repeatedly or keep a thread parked burning compute. It sits completely idle until an external event arrives—a webhook, a schedule, human approval, or a callback from a tool.
2. **Persist on every state transition.** Whether a container crashes, a server is replaced, or a person takes days to reply, it must be able to resume from where it stopped. This is also to prevent the model from hallucinating that intermediate steps that never happened already took place.
3. **Never grade your own work.** Osmani warns against having the same agent write code and review that code itself. He recommends splitting into three roles: planner, generator, and a separate evaluator that tests the running result ([Three patterns: 2:28](https://www.youtube.com/watch?v=l6KeLCuB90o&t=148s)).

For the third point, Osmani cites "research from several labs including Anthropic." An article Anthropic published in March 2026 writes that when asked to evaluate their own artifacts, agents tend to praise them with confidence even when the work is clearly mediocre to a human eye. The article adds a caveat as well: splitting out an evaluator does not immediately eliminate leniency. The evaluator is also a model, and is generous toward model outputs. Still, the article argues, tuning an independent evaluator to be skeptical is far easier than getting a generator to self-criticize. Costs are reported too: in an example building a retro-style game maker, a single-agent run took 20 minutes and $9, while the three-role setup took 6 hours and $200.

### The Onboarding Demo

The other video introduces a Google Developers Blog post (May 12, 2026, by Shubham Saboo and Eric Dong) and its published sample. The scenario is an agent handling new-hire onboarding: it sends welcome paperwork, waits days for the employee's signature, delegates IT account creation to another agent, waits days again for laptop delivery, and finally sends the first-day schedule ([Long-running agents: 0:17](https://www.youtube.com/watch?v=JsNbFnT0QCw&t=17s)).

Osmani shows it running locally. Starting a new case, the agent calls a tool to send the welcome packet and stops right there. There is no polling loop and no thread kept alive—it is simply waiting for an external event, he explains ([Long-running agents: 2:14](https://www.youtube.com/watch?v=JsNbFnT0QCw&t=134s)). When a signature button is clicked on the employee's screen, the agent wakes up and moves to the next step. Delivery confirmation works the same way. Where production would receive an API notification from the shipping carrier, the demo substitutes a button. Account creation and delivery confirmation are also mocked in the sample ([Long-running agents: 3:37](https://www.youtube.com/watch?v=JsNbFnT0QCw&t=217s)).

The mechanism is described in the blog post. There are four key points:

- **Hold progress as a state value rather than conversation history.** Define six values—`START`, `WELCOME_SENT`, `DOCUMENTS_SIGNED`, `IT_PROVISIONED`, `HARDWARE_DELIVERED`, and `COMPLETED`—and store the current value in `current_step` in state.
- **Interpolate that value into the instructions.** Writing `{current_step}` in the instruction text injects the state value on every run. The model knows which stage it is in without rereading old messages.
- **Tools advance the value.** After sending the documents, the sending tool updates `current_step` to `WELCOME_SENT`. With `DatabaseSessionService` as the backend, this write is persisted to disk.
- **Wake up on external events.** Once signed, a webhook fires, loads the saved session, advances `current_step` to `DOCUMENTS_SIGNED` via `state_delta`, and runs the agent once. While waiting, containers can scale down to zero.

The blog post gives three reasons why accumulating conversation history breaks down over days or weeks: history fills with unrelated chatter and the model misreads the current stage; feeding the full history on every call inflates token costs; and after a three-day wait, a model handed a huge history can "remember" approvals that were never given or skip steps that were not completed.

### What Enforces the Sequence?

Osmani explains that the agent advances steps in the order defined by the state machine and cannot be steered into skipping ahead ([Long-running agents: 4:10](https://www.youtube.com/watch?v=JsNbFnT0QCw&t=250s)). The blog post likewise writes that the state machine enforces the sequence so the agent cannot skip steps.

Reading the published sample code, what encodes the sequence is the instruction text. Rules such as "if `current_step` is `WELCOME_SENT`, tell them we are waiting for a signature and do not call other tools" are listed there. Meanwhile, the tool functions write the next value when called, without checking whether the current value is the right stage. For example, the tool that provisions the account advances `current_step` to `IT_PROVISIONED` without checking that it is currently `DOCUMENTS_SIGNED`. The author has not run this sample, but as far as the code shows, whether the sequence is respected relies on the model following its instructions.

If you want to genuinely enforce the sequence, you add a check at the entry of each tool to verify the current stage and reject calls that do not match. This is an addition by the author, not something from the video or blog post. Whether a duplicate notification arriving twice can be safely ignored is a separate problem handled on the receiving side.

At the end, Osmani names three walls that long-running agents hit and summarizes the means to cross them. The walls are: context degrading so every run starts from zero; the lack of persistent state mechanisms causing agents to drift or give up without external structure; and an inability to judge for themselves whether they are done. The means are: a harness that separates planning, building, and evaluation; persistent memory holding plans and change logs as Markdown files; and managed infrastructure providing sessions and Memory Bank ([Three patterns: 3:59](https://www.youtube.com/watch?v=l6KeLCuB90o&t=239s)).

Note that ADK also has a separate feature called "Resume." According to the documentation, it is meant for resuming workflows interrupted by network drops or power outages from where they left off, and is available in Python from 1.16 onward. What the onboarding example does is handle scheduled wait times using state and webhooks, which has a different purpose from recovering from unexpected interruptions.

## MCP and APIs Have Different Counterparts {#mcp}

Kolan's remaining two videos cover MCP (Model Context Protocol). One is hands-on, and the other is conceptual.

### How It Works

MCP is a standard way for agents to talk to external tools. Kolan compares it to an interpreter. On one side is an agent driven by a model; on the other are tools performing fixed jobs like checking search trends, querying a database, or running code. MCP sits between them ([Building an MCP server: 0:25](https://www.youtube.com/watch?v=wBnnA8aIxUs&t=25s)).

The flow is short. Tools run as a separate process. The agent connects to it and asks "what tools do you have?", and the server replies with a list of tool names, arguments, and return values. When the agent calls a tool by specifying its name and arguments, the tool runs and returns the result as JSON ([Building an MCP server: 0:55](https://www.youtube.com/watch?v=wBnnA8aIxUs&t=55s)).

Kolan lists four advantages of this separation: if a tool crashes, the agent is not dragged down with it (isolation); tools can be written in any language (interoperability); because tools describe themselves with schemas, the agent can learn how to use them at runtime (discovery); and tools can be added or swapped without rewriting the agent's code (extensibility) ([Building an MCP server: 1:41](https://www.youtube.com/watch?v=wBnnA8aIxUs&t=101s)).

In the implementation video, she connects an MCP server that queries Google Trends to the earlier blog agent. The server is a single Python file, which Kolan explains in four parts ([Building an MCP server: 3:43](https://www.youtube.com/watch?v=wBnnA8aIxUs&t=223s)):

1. Wrap an ordinary Python function `trends` with ADK's `FunctionTool`. A schema is generated automatically from the function's arguments and docstring.
2. Create the MCP server object.
3. Write two handlers: the list handler converts ADK's tool metadata into MCP format and returns it; the call handler checks the name, passes the arguments to the function, and returns the return value as a JSON string.
4. Connect the server to standard input/output and start it.

On the agent side, you simply place a toolset specifying the command to launch this server next to the planner and writer. From the agent's perspective, it looks no different from calling a local function ([Building an MCP server: 6:23](https://www.youtube.com/watch?v=wBnnA8aIxUs&t=383s)).

### How It Differs from APIs

The conceptual video's claim is less adversarial than its title suggests. In Kolan's explanation, an API is an agreement between programs that assumes both sides know exactly what to expect from the other. To a model, that is like a locked cabinet with unlabeled drawers—someone has to teach it which drawer to open and what shape of key to use ([MCP vs. API: 1:51](https://www.youtube.com/watch?v=185XGEMefgc&t=111s)). MCP flips that assumption so a model can discover in a standard way what a tool can do, what inputs it takes, and what it returns. In Kolan's metaphor, instead of a static instruction manual, you hand over a machine-readable live map ([MCP vs. API: 2:57](https://www.youtube.com/watch?v=185XGEMefgc&t=177s)).

| | API | MCP |
|---|---|---|
| Caller | Another program, or a user | A model via a client |
| How capabilities are learned | Developers read documentation and wire them in | Queries the connected server for a list |
| Who decides what to call and when | Written in application code | The model decides based on the descriptions provided |
| Contents of the contract | Endpoints and request/response shapes | Tool names, descriptions, and input/output schemas |

This table is the author's rearrangement of the video's explanation. It compares the style the video assumes—wiring each service's API individually—against the MCP pattern of letting the model choose tools, rather than offering a general taxonomy of the two technologies. APIs can also carry machine-readable specifications, and in MCP it is client software that actually connects, so how much judgment is delegated to the model depends on how the system is built. In Kolan's words, an API is a code contract between two applications, whereas MCP is a semantic contract between a model and its environment ([MCP vs. API: 4:24](https://www.youtube.com/watch?v=185XGEMefgc&t=264s)).

What the video stresses is that MCP does not replace APIs. APIs remain as the foundation actually running the systems. What MCP replaces is the middle layer between the model and APIs: an MCP server translates existing APIs into a form a model can understand. Not "MCP vs. API," but "MCP on top of APIs," is Kolan's summary ([MCP vs. API: 7:04](https://www.youtube.com/watch?v=185XGEMefgc&t=424s)).

Midway through the video, she also remarks that pagination, authentication, error handling, and rate limiting—which had to be written for each integration with APIs—are no longer needed with MCP ([MCP vs. API: 3:30](https://www.youtube.com/watch?v=185XGEMefgc&t=210s)). Read alongside the summary above, those mechanics do not vanish: service-specific integration logic can be consolidated on the MCP server side, while connection authentication, timeouts, and error handling still remain on the client side as well. The trends server code itself has over a hundred lines handling timeouts and fallback data sources.

As challenges, Kolan cites three things: adoption so servers, clients, and tools align on the same standard; security, where allowing a model to invoke tools directly through the protocol requires an explicit permission layer to prevent unintended email sends or file deletions; and shifting from thinking in endpoints and routes to thinking in capabilities and context ([MCP vs. API: 8:49](https://www.youtube.com/watch?v=185XGEMefgc&t=529s)).

### Differences from the Current Specification

MCP specification versions are dated, and as of November 19, 2026, the latest is 2026-07-28. Compared with the video's explanation, three points differ.

**Transports.** The video explains that models connect to servers over standard methods "like WebSocket or HTTP" ([MCP vs. API: 6:01](https://www.youtube.com/watch?v=185XGEMefgc&t=361s)). The specification defines two standard transports: `stdio`, communicating over standard input/output with a child process launched by the client, and `Streamable HTTP`, communicating via HTTP POST to a single endpoint. Implementing custom transports outside those two is permitted, but WebSocket is not on the standard list.

**Initial handshake.** The code in the implementation video performs an initialization handshake at the start of a connection. The 2026-07-28 version removed this exchange. The protocol version and client capabilities are carried on each request. Connection-bound sessions were also removed; servers that want to maintain state across calls receive a self-issued identifier as a tool argument. Procedures for talking to older versions are documented in the spec, so one should not assume the code in the video reflects the latest way of writing servers.

**Security handling.** The video states that mechanisms for permissions and authentication are being built into the specification ([MCP vs. API: 9:30](https://www.youtube.com/watch?v=185XGEMefgc&t=570s)). Reading the spec shows that much of the responsibility for protection rests on the implementer rather than the protocol. Authorization is optional; for HTTP, the flow is specified based on OAuth 2.1, whereas for `stdio` it states not to use this flow and instead obtain credentials from the environment. For tools, it states that a human who can deny invocations should always be kept in the loop, and that annotations tools attach describing their own behavior must not be trusted unless they come from a trusted server. The spec itself notes that these principles cannot be enforced at the protocol level. ADK's documentation likewise recommends always specifying `tool_filter` on MCP toolsets so only the necessary tools are exposed to the model.

## The Failure Visible on the Demo Screen {#mcp-demo}

At the end of the implementation video, there is a scene running the agent in the ADK web UI. The prompt `"Write about evaluating agents.md"` is entered, followed by a call to the trends tool and a call to the planner. Just before this scene, Kolan explains that with this setup, instead of making things up, the agent can fetch real trends before it starts writing ([Building an MCP server: 6:23](https://www.youtube.com/watch?v=wBnnA8aIxUs&t=383s)).

In this scene, the body of the tool's response appears briefly on screen for a few seconds (around 7:11). Pausing the frame to read it, the contents are as follows:

```json
{"content":[{"type":"text","text":"{\n  \"status\": \"error\",\n  \"message\": \"trends failed: requests.api.get() got multiple values for keyword argument 'timeout'\"\n}"}],"isError":false}
```

This response shown on screen does not return any trends data. On screen, the article is still written afterward. The agent's instructions contain a sentence saying that even if the trends tool fails or times out, it should continue with a reasonable outline and draft—so continuing despite failure is permitted. Multiple calls to the trends tool appear on screen, so whether the final article used another fetch result cannot be determined from the screen alone.

Those few seconds contain two design issues.

One is how failure is signaled. The outer envelope has `"isError": false`, and the error details sit inside a string within the text of a successful response. This happens because the server code is written that way: the function returns a dictionary representing failure, and the call handler stringifies it as-is. The MCP specification prescribes returning tool execution errors with `isError: true`, stating that clients should pass that to the model so the model can self-correct. Within what is visible in this demo, it is the model that has to read `"status": "error"` inside the text as a failure. One could also build the application to inspect the payload itself.

The other is behavior after failure. "Continue even if it fails" is a practical instruction to keep a demo from stalling. However, if writing proceeds after a fetch failure, by itself that gives a reader of the finished article no indication that the supporting data never arrived. If you are going to continue, options include having the output note that the data could not be retrieved, or recording it in state so downstream steps can check. This is the author's thought, not a claim made in the video.

## Reasons to Split into Multiple Agents {#multi}

Baugues's video covers an introduction to ADK from scratch all the way to multi-agent systems in one sweep. His definition of an agent is short: "an LLM using tools in a loop to accomplish a task" ([Intro to multi-agent: 0:13](https://www.youtube.com/watch?v=0Z0GUDakR_A&t=13s)).

He proceeds in three steps. First, he builds an agent with just a model, a name, and instructions, and tests it in both the CLI and browser UI ([Intro to multi-agent: 2:22](https://www.youtube.com/watch?v=0Z0GUDakR_A&t=142s)). Next, he adds a tool. A model's knowledge has a training cutoff, so it cannot answer the current date and time; writing a Python function that returns the current date and time and adding it to the agent's tool list enables it to answer ([Intro to multi-agent: 4:11](https://www.youtube.com/watch?v=0Z0GUDakR_A&t=251s)). Then he creates an agent equipped with ADK's built-in Google Search tool and asks for the next air date of a certain TV show and what has happened so far this season.

Here a problem appears. It returns an answer based on searched information with a list of sources, yet according to Baugues, several of the source URLs return 404 when opened. Even when it actually runs a search, a model can still fabricate URLs, he explains ([Intro to multi-agent: 8:06](https://www.youtube.com/watch?v=0Z0GUDakR_A&t=486s)).

The fix is to add one more agent. A URL-verifying agent is given a tool that takes a URL and returns the page's text, and for each claim and URL it receives, returns one of "confirmed," "unconfirmed," or "inconclusive." Baugues calls this LLM-as-a-judge—having a model judge another model's output ([Intro to multi-agent: 8:32](https://www.youtube.com/watch?v=0Z0GUDakR_A&t=512s)). Above them sits a researcher agent that holds both the search agent and the verifier agent as tools. Its instructions tell it to find information and source URLs with the search agent, check key claims against their sources with the verifier, report only verified information, and explicitly caveat any unverified claims ([Intro to multi-agent: 9:25](https://www.youtube.com/watch?v=0Z0GUDakR_A&t=565s)).

The benefit Baugues highlights is control. Narrowing each agent's job makes performance, memory, and cost easier to manage. You can also use different models for different agents—cheap, fast models for simple tasks and expensive, capable models where reasoning is required. Rather than one agent loaded with many tools, it becomes easier to specify what job gets done, to what level of reliability, and at what cost, he concludes ([Intro to multi-agent: 11:02](https://www.youtube.com/watch?v=0Z0GUDakR_A&t=662s)).

Looking across all nine videos, there is more than one reason to split agents. In the author's breakdown, four distinct reasons appear:

- **Separating the writer from the checker.** The blog checker, Osmani's evaluator, and Baugues's verifier fall here. The verifier has a capability the searcher lacks—fetching pages. The key is that the checking side can examine different evidence from the producing side.
- **Keeping a single agent's context small.** In the onboarding example, IT account creation is delegated to a dedicated agent rather than crammed into the coordinator's instructions, which are already filled with state values and step rules.
- **Choosing a model per task.** Cost management, as Baugues notes.
- **Working around tool constraints.** This is a reason not explained in the video. According to ADK's documentation, built-in tools like Google Search cannot, as a rule, be placed in the same agent alongside other tools. The first workaround listed is wrapping the agent that holds that tool in `AgentTool` and passing it to another agent.

On that last point, there is one discrepancy with the video's explanation. The search agent's code includes the setting `bypass_multi_tools_limit=True`, which Baugues explains as lifting a limit restricting tool calls to one ([Intro to multi-agent: 6:16](https://www.youtube.com/watch?v=0Z0GUDakR_A&t=376s)). According to the comment in ADK's source code, this setting allows the search tool to be used together with other tools inside the same agent.

Splitting carries a cost. Because the verifier fetches pages and calls a model for each claim, both latency and token usage increase compared with answering with one agent. Even in the video, merely adding search visibly slows down the response. Token costs of multi-agent setups were covered in [a separate article](/blog/harness-loop-graph-engineering#cost) using figures published by Anthropic. When the verifier returns "confirmed," that still only means a model judged that the page exists and matches the claim; the accuracy of that judgment itself has to be verified separately.

## What to Verify Before Adding Each Piece {#order}

Let us reorder the contents of the nine videos by the sequence of adding capabilities. The right two columns are the author's organization based on the videos and reference materials.

| What to Add | Trigger for Adding It | What to Decide First |
|---|---|---|
| Checker and loop | Output format occasionally misses pieces | The signal telling the runtime it passed, and the retry limit |
| State | Need to pass values between agents; avoid rereading history | Key names and who writes them; write through context |
| Persistent sessions | Restarts cut off conversations | Storage backend and how session IDs are carried across calls |
| Per-user memory | New conversations keep asking the same things | List of attributes; when to read and when to write |
| Long-term memory | Need past content that cannot be looked up by attribute name | What to extract and keep; who verifies extracted facts |
| State machine and webhooks | Waiting hours or days for humans or external replies | List of stages; which stages each tool accepts; handling duplicate notifications |
| MCP server | Sharing the same tools across multiple agents or clients | Which tools to expose to the model, where approvals sit, how failures are returned |
| Another agent | Producer cannot verify its own output; context will not fit in one agent | Inputs and outputs per role; what evidence the checker uses |

In every row, what needs to be written down before adding the feature is similar: the condition under which it counts as done, what gets returned on failure, and holding those as values the runtime side can read. In the blog loop it was the word `ok`, in onboarding it was rules in the instructions, and in the trends server it was `"status": "error"` inside the text payload. Those three are not the same mechanism: reading the published code, `ok` is not wired to a signal that stops the loop; the sequence in onboarding relies on the model obeying instructions; and the trends failure is returned as a text string rather than the standard error flag. Whether conditions expressed in words are actually wired into runtime control has to be checked one by one.

## References {#sources}

The nine videos are short introductory explainers and differ in places from current ADK documentation and the MCP specification. The code discussed in this article is quoted from published samples and has not been executed by the author.

**Triggering Post**

- [Post by @DAIEvolutionHub](https://x.com/DAIEvolutionHub/status/2123069607129092320) (X, November 18, 2026)

**Videos (Google Cloud Tech)**

- Smitha Kolan, [AI agents explained: Build your first agent in 8 minutes](https://www.youtube.com/watch?v=Zqno_vux6d8) (June 10, 2026)
- Annie Wang, [How to add short-term memory to your AI agent (Sessions & State Explained)](https://www.youtube.com/watch?v=vfVcDUCucSs) (March 26, 2026)
- Annie Wang, [How to add persistent memory to your AI agent](https://www.youtube.com/watch?v=HDqzJJhZsxw) (April 8, 2026)
- Annie Wang, [AI agent long-term memory with memory bank](https://www.youtube.com/watch?v=KZPo15M2DbM) (April 16, 2026)
- Addy Osmani, [Building long-running AI agents with ADK](https://www.youtube.com/watch?v=JsNbFnT0QCw) (June 16, 2026)
- Addy Osmani, [3 patterns to build long-running AI agents](https://www.youtube.com/watch?v=l6KeLCuB90o) (June 18, 2026)
- Smitha Kolan, [How to build an AI Agent and MCP Server (step-by-step)](https://www.youtube.com/watch?v=wBnnA8aIxUs) (June 18, 2026)
- Smitha Kolan, [MCP vs API: Why traditional APIs are failing AI agents](https://www.youtube.com/watch?v=185XGEMefgc) (July 1, 2026)
- Greg Baugues, [Intro to multi-agent systems with ADK](https://www.youtube.com/watch?v=0Z0GUDakR_A) (June 8, 2026)

**Sample Code and Guides**

- Google Codelabs, [Build an AI Agent with Google ADK](https://codelabs.developers.google.com/build-ai-agent-google-adk)
- Smitha Kolan, [awesome-ai-agents](https://github.com/smithakolan/awesome-ai-agents) (blog agent and trends MCP server)
- Google Codelabs, [Building Stateful and Personalized Agents with ADK](https://codelabs.developers.google.com/codelabs/agent-memory/instructions)
- Annie Wang, [memory_agent](https://github.com/cuppibla/memory_agent) (code for the three memory videos)
- Shubham Saboo, Eric Dong, [Build Long-running AI agents that pause, resume, and never lose context with ADK](https://developers.googleblog.com/build-long-running-ai-agents-that-pause-resume-and-never-lose-context-with-adk/) (Google Developers Blog, May 12, 2026)
- GoogleCloudPlatform, [new-hire-onboarding](https://github.com/GoogleCloudPlatform/generative-ai/tree/main/agents/adk/new-hire-onboarding) (onboarding sample)

**ADK Documentation (verified November 19, 2026)**

- [Loop agents](https://adk.dev/agents/workflow-agents/loop-agents/), [loop_agent.py](https://github.com/google/adk-python/blob/main/src/google/adk/agents/loop_agent.py)
- [Session](https://adk.dev/sessions/session/), [State](https://adk.dev/sessions/state/), [Memory](https://adk.dev/sessions/memory/)
- [Resume stopped agents](https://adk.dev/runtime/resume/)
- [Model Context Protocol tools](https://adk.dev/tools-custom/mcp-tools/)
- [Tool limitations](https://adk.dev/tools/limitations/), [google_search_tool.py](https://github.com/google/adk-python/blob/main/src/google/adk/tools/google_search_tool.py)

**MCP Specification (2026-07-28)**

- [Transports](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports)
- [Tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)
- [Authorization](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)
- [Changelog](https://modelcontextprotocol.io/specification/2026-07-28/changelog)

**Other**

- Shunyu Yao et al., [ReAct: Synergizing Reasoning and Acting in Language Models](https://arxiv.org/abs/2210.03629) (2022)
- Prithvi Rajasekaran, [Harness design for long-running application development](https://www.anthropic.com/research/harness-design-long-running-apps) (Anthropic, March 24, 2026)

## Reference Videos {#videos}

### First Agent — Smitha Kolan (June 2026)

```youtube
Zqno_vux6d8
AI agents explained: Build your first agent in 8 minutes
```

[Watch original video on YouTube](https://www.youtube.com/watch?v=Zqno_vux6d8)

- [0:27: What is an agent](https://www.youtube.com/watch?v=Zqno_vux6d8&t=27s)
- [1:31: Sequential, reactive, planning](https://www.youtube.com/watch?v=Zqno_vux6d8&t=91s)
- [3:32: Planner and `output_key`](https://www.youtube.com/watch?v=Zqno_vux6d8&t=212s)
- [4:23: Checker and loop](https://www.youtube.com/watch?v=Zqno_vux6d8&t=263s)
- [6:29: Wrapping loops as tools](https://www.youtube.com/watch?v=Zqno_vux6d8&t=389s)

### Short-Term Memory — Annie Wang (March 2026)

```youtube
vfVcDUCucSs
How to add short-term memory to your AI agent (Sessions & State Explained)
```

[Watch original video on YouTube](https://www.youtube.com/watch?v=vfVcDUCucSs)

- [2:00: Example of memory lost in a new session](https://www.youtube.com/watch?v=vfVcDUCucSs&t=120s)
- [2:55: Events and state](https://www.youtube.com/watch?v=vfVcDUCucSs&t=175s)
- [4:25: Writing state through context](https://www.youtube.com/watch?v=vfVcDUCucSs&t=265s)

### Persistent Memory — Annie Wang (April 2026)

```youtube
HDqzJJhZsxw
How to add persistent memory to your AI agent
```

[Watch original video on YouTube](https://www.youtube.com/watch?v=HDqzJJhZsxw)

- [1:18: Database-backed sessions](https://www.youtube.com/watch?v=HDqzJJhZsxw&t=78s)
- [3:07: Per-user preferences table and two tools](https://www.youtube.com/watch?v=HDqzJJhZsxw&t=187s)
- [4:42: Demo across a restart](https://www.youtube.com/watch?v=HDqzJJhZsxw&t=282s)

### Long-Term Memory — Annie Wang (April 2026)

```youtube
KZPo15M2DbM
AI agent long-term memory with memory bank
```

[Watch original video on YouTube](https://www.youtube.com/watch?v=KZPo15M2DbM)

- [1:10: Session service and memory service](https://www.youtube.com/watch?v=KZPo15M2DbM&t=70s)
- [3:04: Two ways to store memories](https://www.youtube.com/watch?v=KZPo15M2DbM&t=184s)
- [3:59: Tool that injects memories before responding](https://www.youtube.com/watch?v=KZPo15M2DbM&t=239s)
- [5:43: Summary of the three layers](https://www.youtube.com/watch?v=KZPo15M2DbM&t=343s)

### Long-Running Agent Demo — Addy Osmani (June 2026)

```youtube
JsNbFnT0QCw
Building long-running AI agents with ADK
```

[Watch original video on YouTube](https://www.youtube.com/watch?v=JsNbFnT0QCw)

- [0:17: Onboarding agent](https://www.youtube.com/watch?v=JsNbFnT0QCw&t=17s)
- [2:14: Calling a tool and stopping](https://www.youtube.com/watch?v=JsNbFnT0QCw&t=134s)
- [3:37: Waking up on delivery notification](https://www.youtube.com/watch?v=JsNbFnT0QCw&t=217s)
- [4:21: Three differences from a regular chatbot](https://www.youtube.com/watch?v=JsNbFnT0QCw&t=261s)

### Three Patterns for Long-Running Agents — Addy Osmani (June 2026)

```youtube
l6KeLCuB90o
3 patterns to build long-running AI agents
```

[Watch original video on YouTube](https://www.youtube.com/watch?v=l6KeLCuB90o)

- [0:57: Three conditions for it to work](https://www.youtube.com/watch?v=l6KeLCuB90o&t=57s)
- [2:28: Do not grade your own work](https://www.youtube.com/watch?v=l6KeLCuB90o&t=148s)
- [3:59: Three walls](https://www.youtube.com/watch?v=l6KeLCuB90o&t=239s)

### Building an MCP Server — Smitha Kolan (June 2026)

```youtube
wBnnA8aIxUs
How to build an AI Agent and MCP Server (step-by-step)
```

[Watch original video on YouTube](https://www.youtube.com/watch?v=wBnnA8aIxUs)

- [0:55: Querying the list and calling](https://www.youtube.com/watch?v=wBnnA8aIxUs&t=55s)
- [1:41: Four advantages](https://www.youtube.com/watch?v=wBnnA8aIxUs&t=101s)
- [3:43: Four parts of the server code](https://www.youtube.com/watch?v=wBnnA8aIxUs&t=223s)
- [6:50: Running in the ADK web UI](https://www.youtube.com/watch?v=wBnnA8aIxUs&t=410s)

### MCP vs. API — Smitha Kolan (July 2026)

```youtube
185XGEMefgc
MCP vs API: Why traditional APIs are failing AI agents
```

[Watch original video on YouTube](https://www.youtube.com/watch?v=185XGEMefgc)

- [1:51: APIs as locked cabinets without labels](https://www.youtube.com/watch?v=185XGEMefgc&t=111s)
- [4:24: Code contracts and semantic contracts](https://www.youtube.com/watch?v=185XGEMefgc&t=264s)
- [7:04: MCP on top of APIs](https://www.youtube.com/watch?v=185XGEMefgc&t=424s)
- [8:49: Adoption, security, and mindset shift](https://www.youtube.com/watch?v=185XGEMefgc&t=529s)

### Intro to Multi-Agent Systems — Greg Baugues (June 2026)

```youtube
0Z0GUDakR_A
Intro to multi-agent systems with ADK
```

[Watch original video on YouTube](https://www.youtube.com/watch?v=0Z0GUDakR_A)

- [0:13: Definition of an agent](https://www.youtube.com/watch?v=0Z0GUDakR_A&t=13s)
- [4:11: First tool](https://www.youtube.com/watch?v=0Z0GUDakR_A&t=251s)
- [8:06: Source URLs get fabricated](https://www.youtube.com/watch?v=0Z0GUDakR_A&t=486s)
- [8:32: Agent that checks URLs](https://www.youtube.com/watch?v=0Z0GUDakR_A&t=512s)
- [11:02: Control gained by splitting](https://www.youtube.com/watch?v=0Z0GUDakR_A&t=662s)
