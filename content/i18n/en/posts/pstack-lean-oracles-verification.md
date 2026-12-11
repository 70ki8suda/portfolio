---
translationOf: "pstack-lean-oracles-verification"
sourceHash: "b0720e5f78c74b3f88e11c1ab54e26f8c74cd5b332e453dc14eeb91d2c41045c"
title: "When AI Writes the Code, What Counts as \"Correct\"? — pstack, Lean, and TanStack Oracles"
description: "As AI writes both implementations and tests, the basis for judging correctness matters more than ever. Using an out-of-order search response example and the AWS Cedar case, this essay compares pstack's workflows, TanStack Oracles' independent-model checks, and Lean's formal proofs—and examines how to keep verification in sync as code changes."
---

Ask a coding agent for a change, and hundreds of lines arrive in minutes. The faster generation becomes, the larger the share of work spent checking whether the change actually behaves as requested. Without a way to verify, adding more agents simply piles up unverified changes.

Three tools with very different characters address this same problem from different places: pstack, a collection of skills defining how agents work; TanStack Oracles, released in early preview in December 2026; and Lean, an established proof assistant. The three are not competing products—they check different things. Drawing on official documentation as of December 11, 2026, this essay compares what each one verifies and what it leaves unverified, using a single hypothetical example.

## Table of Contents

- [Verification Falls Behind](#bottleneck)
- [One Example: Stale Responses in a Search Box](#example)
- [pstack: Defining Process and Evidence Up Front](#pstack)
- [TanStack Oracles: Independent Models and Generated Histories](#oracles)
- [Lean: Fixing a Proposition and Checking the Proof in a Kernel](#lean)
- [Doubting Checks That Stay Green](#stale-green)
- [Comparing Their Roles](#table)
- [Judgments That Remain Human](#human)
- [References](#refs)

## Verification Falls Behind {#bottleneck}

In his [December 3, 2026 post announcing Oracles](https://tanstack.com/blog/introducing-tanstack-oracles), TanStack DB developer Kyle Mathews writes that the economics of programming have changed. Writing implementations used to consume a large share of engineering effort, and agents have made it dramatically cheaper. As a result, verification is becoming the bottleneck: line-by-line human review cannot keep scaling to match the volume agents produce.

pstack's [guide](https://github.com/cursor/plugins/blob/8b41f6814e682e6c9614ab8537724a0dc72bdc3a/pstack/docs/guide/06-verify-and-ship.md) makes the same point. According to its author, poteto, the slowest part of an agent's work is usually verification, because verification waits on humans. Unless agents can run verification themselves, adding more agents only creates more unverified work.

The human-habit side of this problem was covered in [Who Verifies Work Delegated to Agents, and How?](/knowdes/agent-work-and-verification). Here the focus is on tools that move parts of that checking into explicit mechanisms. Even the single word "verify" splits into at least three questions:

1. Were the agreed steps followed, and does the completion report include executed output as evidence?
2. Does the running implementation honor its promised behavior?
3. Do the rules behind that promise hold in every possible case?

pstack primarily addresses the first, Oracles the second, and Lean the third. The mapping is not strictly one-to-one, yet keeping this distinction in mind makes it harder to misread what a tool's "passed" actually means.

## One Example: Stale Responses in a Search Box {#example}

To illustrate, take a hypothetical feature: a search box that sends a query to a server on every keystroke and renders the results in a list. The order in which responses return is not guaranteed.

Suppose a user types "ki" and then "kio." The response for "kio" arrives first, followed later by the response for "ki." In an implementation that writes each arriving response straight into the list, the input box shows "kio" while the list stays stuck on the results for "ki."

Tests an agent writes alongside this feature might be two examples: "typing `ki` shows `ki` results" and "typing `kio` next updates to `kio` results." As long as the mock server in the test returns responses in the order sent, both pass. Nobody wrote an out-of-order case, so it is never tried.

Stated in plain language, the rule we want to protect is:

> Whenever a response arrives, display the result of the most recent query among all responses received so far. The list never reverts to an older query's result, and once all responses have arrived, it shows the result of the final query.

To keep the example simple, assume every query sent eventually receives a successful response exactly once.

Let us see in turn how each of the three tools handles this rule. The applications below are the author's own illustrations, not the output of actually building this feature and running the tools on it.

## pstack: Defining Process and Evidence Up Front {#pstack}

pstack is a collection of skills published in Cursor's official plugins repository under the MIT license. Its author, poteto, is a member of the React core team; the [README](https://github.com/cursor/plugins/blob/8b41f6814e682e6c9614ab8537724a0dc72bdc3a/pstack/README.md) agrees with the view that AI writes too much low-quality code and states that the goal is not more code, but less code of higher quality. The skills target Cursor, with instructions provided for installing them in Claude Code as well.

Rather than a verifier itself, pstack is a set of instructions for agents—playbooks by task type (bug fixes, features, refactoring, and so on) paired with short principles. Pulling out the parts tied to verification reveals rules like these:

- **Put completion criteria in the initial prompt.** The guide recommends stating them not as "looks done," but as checks the agent can execute. The returned report should include the commands run and their output; if a check could not be run, reporting "inconclusive" is treated as a good report.
- **Verify against the real thing.** The "[Prove It Works](https://github.com/cursor/plugins/blob/8b41f6814e682e6c9614ab8537724a0dc72bdc3a/pstack/skills/principle-prove-it-works/SKILL.md)" principle does not accept a passing compile or an agent's self-report alone as evidence that a feature works; it requires running the feature, reading actual values, and inspecting the diff.
- **Keep only findings backed by execution.** The review skill [`/interrogate`](https://github.com/cursor/plugins/blob/8b41f6814e682e6c9614ab8537724a0dc72bdc3a/pstack/skills/interrogate/SKILL.md) has multiple models try to break a change. Only findings demonstrated by a failing test or reproduction output survive; opinions on naming or structure and unexecuted concerns are dropped.
- **Pick the verification tool that fits the question.** [`/create-formal-verification-skill`](https://github.com/cursor/plugins/blob/8b41f6814e682e6c9614ab8537724a0dc72bdc3a/pstack/skills/create-formal-verification-skill/SKILL.md) selects one high-impact promise that ordinary tests rarely reach. For whether events can occur in a bad order, it uses model checking on a small design model, defaulting to TLA+; for whether code behaves correctly across all inputs, it uses a code-level verifier; for unbounded properties, a proof may be needed. When no verifier exists for the target language, it says so and tests the real code with generated inputs rather than calling a hand-written model a verification of the codebase itself.

In the search-box example, the prompt changes from "build a search box" to "even when responses arrive out of order, the list must never revert to an older query; show execution output reproducing an out-of-order sequence." The agent now has to construct and run the out-of-order case itself.

What pstack shapes is that workflow. Because it is a set of instructions, nothing happens if an agent ignores them; even when followed, whether the chosen check accurately reflects the system is a separate question. The quality gains described in the README reflect the author's intent and experience, not an independent controlled study. pstack's role is to agree up front between human and agent on what counts as evidence, and to leave that evidence in a form a human can inspect afterward.

## TanStack Oracles: Independent Models and Generated Histories {#oracles}

Oracles combines property-based testing, model-based testing, fuzzing, and mutation testing into a single framework. Its [README](https://github.com/TanStack/oracles/blob/d5377150ca9a6bb5c92498ee85b141e9bfbb138e/README.md) states the division of labor succinctly: humans decide the rules, and agents build checks that explore generated inputs and sequences of operations. It was announced in early preview on December 3, 2026.

The official [introductory page](https://tanstack.com/oracles/latest/docs/intro) explains it by its distance from unit tests. A unit test records one answer for one input. A property test generates inputs, while a human still writes the rule by hand. An oracle carries a small, independent model capable of computing the answer for any input, and compares it against the real code.

In the [implementation](https://github.com/TanStack/oracles/blob/d5377150ca9a6bb5c92498ee85b141e9bfbb138e/packages/oracles/src/oracle-property.ts), there are five parts:

- **law**: A record stating the promised behavior independently of how the code works—plain-language rules, the authority behind them, and the scope this oracle does not claim to verify.
- **history**: A sequence of actions, generated in volume by a generator or constructed deliberately by a human or agent.
- **model**: A small program that computes the expected answer the simple way.
- **driver**: Code that runs the same sequence against the real implementation and records what happened.
- **check**: Code that compares the recorded observations against the model's answers.

Applied to the search box: `history` is a sequence of "type input" and "response for query *n* arrives" actions. Under the premise above, `model` only needs to remember the result of the most recent query among the responses received so far. `driver` runs the real search box, makes the mock server return responses in the order `history` specifies, and records the list contents after each step. Whenever responses arrive out of order in a generated sequence, the model answers with "kio" while production renders "ki," exposing the disagreement immediately.

Oracles shrinks a long failing sequence into a shorter one that still reproduces the disagreement. In this example, the counterexample can be explained in four steps: type twice, deliver the second response, deliver the first response. What the agent receives is a replayable short sequence and the name of the violated law.

When model and implementation disagree, which one is right is not decided automatically. Mathews writes that neither side is authoritative; both must honor the law. If the law does not settle the question, the agent asks a human for a design decision. In the search box, if the latest query fails with a network error, whether to keep the previous list or clear it and show an error is not decided by the rule above. Surfacing such undecided cases early is one of the benefits Mathews highlights.

This setup depends on the model being independent of the implementation. If the model calls production's helper functions, the same bug enters both sides and the two agree happily. Mathews explicitly notes that the framework cannot guarantee this independence automatically; it is a design requirement that humans and agents must review.

An oracle itself can also be wrong. In his [TanStack DB development report](https://tanstack.com/blog/tanstack-db-1.0-rc1-going-all-in-on-oracles), Mathews gives an example where the check was too loose: a test subscriber handled inserts and updates with the same operation, accepting an invalid update for a nonexistent row. The histories had already visited the buggy scenario, yet the check failed to recognize it as an error.

Oracles therefore includes mechanisms to test the oracle itself: calibration that feeds deliberately wrong observations into the check to verify that the intended law rejects them, and `oracle-gaps`, which makes small mutations to a copy of the production code and reports any change not rejected by a law. A surviving mutation might be a valid alternative implementation, yet proving that is the agent's job—the design does not allow dismissing survivors as harmless.

According to the README, JavaScript and TypeScript have the strongest integration today.

When an oracle passes, what it establishes is that across the generated histories tried, the implementation matched the model. The introductory page draws the same line: like a formal model, it states the rules the code must follow, yet unlike a proof, it checks the real code by running it. About histories it did not try, Oracles says nothing.

## Lean: Fixing a Proposition and Checking the Proof in a Kernel {#lean}

Lean is a proof assistant. You write what you want to verify as a proposition and construct a proof; a small checker called the kernel verifies that the proof derives the proposition. According to the official [reference](https://lean-lang.org/doc/reference/latest/), the kernel does nothing other than check proof terms. Even if automation that builds proofs has bugs, no proof is accepted unless it passes the kernel, so Lean's overall soundness is not compromised—whether the proof was written by a human or an AI. Why this architecture draws attention for verifying AI-written code was discussed in [When AI Writes Both Code and Tests, What Grounds Correctness?](/knowdes/ai-formal-verification).

In the search-box example, what you hand to Lean is not the real search box, but an abstracted state machine: two state variables ("number of queries sent so far" and "number of the currently displayed result"), two actions ("send" and "response *n* arrives"), and one adoption rule ("replace only if the arriving response number is greater than the currently displayed number"). For this machine, one can state the proposition that across any action sequence of any length, the displayed number never decreases, and once all responses arrive it equals the final number. If a proof passes the kernel, what Oracles says for the histories it tried holds for every possible sequence of this machine. I have not written this proof; the point here is what becomes a proposition and what remains outside it.

What that proof does not say is equally clear. It does not say that the real TypeScript search box behaves like this state machine. Whether the number comparison happens before a UI re-render, how aborted requests are handled, or how the list looks—all sit outside the proposition. Nor does the kernel judge whether the proposition itself matches what users want.

Even inside a proof, there are boundaries to read. In Lean, one can leave an unproven gap with `sorry` and keep going. Adding mutually inconsistent axioms lets one derive any proposition at all. The reference's [Axioms chapter](https://lean-lang.org/doc/reference/latest/Axioms/) cautions that a proof relying on an axiom can be trusted only to the extent that the axiom is true and consistent with the other axioms used. Because `native_decide` delegates computation to compiled code, such a proof depends not only on the small kernel, but on the correctness of the entire compiler. Lean tracks which axioms each theorem depends on and can list them for audit; when accepting an AI-written proof, what a human reads is the proposition and that axiom list. That is the same boundary pstack's [`/statechart`](https://github.com/cursor/plugins/blob/8b41f6814e682e6c9614ab8537724a0dc72bdc3a/pstack/skills/statechart/SKILL.md) skill inspects when diagramming Lean proofs, always flagging `sorry`, custom axioms, and native execution as audit findings.

In my judgment, for a rule as small as a search box, there are lighter steps to try before Lean. A small model check bounded to around three queries can already search for this out-of-order counterexample; pstack's default of TLA+ for ordering questions offers a useful hint when choosing tools.

Lean pays off for unbounded properties or core rules that many users depend on. In an [April 2024 report](https://aws.amazon.com/blogs/opensource/lean-into-verified-software-development/), AWS described writing a formal model of its Cedar authorization language in Lean and proving safety properties—then feeding millions of randomly generated inputs to both the Lean model and the production Rust implementation to check that their outputs match. Proof for the model, execution-based comparison for the real code: in comparing production against an independent reference, the structure overlaps with Oracles' `model` and `driver`.

## Doubting Checks That Stay Green {#stale-green}

Placing the three sets of documentation side by side reveals the same warnings recurring. What follows is my own comparison.

**A passing check does not guarantee it can catch errors.** pstack's formal-verification skill requires creating a deliberately broken variant of the code under protection and demonstrating that the check catches it. Oracles' calibration and `oracle-gaps` do the same from both the check side and the implementation side. The subscriber example showed that even when histories are thorough, a loose check will still pass.

**Checks can stay green against stale descriptions after code changes.** pstack's [`/maintain-formal-verification-skill`](https://github.com/cursor/plugins/blob/8b41f6814e682e6c9614ab8537724a0dc72bdc3a/pstack/skills/maintain-formal-verification-skill/SKILL.md) calls this the most dangerous failure mode: the check passes, yet the code it describes no longer exists, and because it looks like a proof it rarely invites doubt. pstack therefore records which files and functions each check targets and the last commit at which the description was verified to match the code. Reading diffs since that commit, it classifies changes into four buckets: no impact, stale description, intentional contract change, or potential violation—and updates descriptions from the code, not to make the check pass.

**Do not weaken rules to make them pass.** If current code violates a property, report it as a finding rather than loosening the property or model to turn it green; a promise may be changed only when the change itself shows intentional modification. pstack sets that rule, and Oracles likewise forbids rewriting expectations before diagnosing a disagreement.

In the search-box example, if someone changes search six months later to send queries only after the user finishes typing, both the abstract state-machine proof and an oracle built on the old premise may keep passing. Passing and saying something true about today's code are two different things—and none of these tools automates closing that gap.

## Comparing Their Roles {#table}

| | pstack | TanStack Oracles | Lean |
| --- | --- | --- | --- |
| What it fixes | Process, completion criteria, form of evidence | Laws and an independent model | Propositions and their premises |
| What decides pass/fail | An agent following instructions plus chosen checkers; ultimately a human reading evidence | Comparison between real code execution and the model | Proof checking by the kernel |
| What a pass establishes | Agreed checks were executed and their output was recorded | Across tried histories, the implementation matched the model | The proposition holds under its premises and axioms |
| What it does not establish | Validity of the checks themselves; that instructions were followed | Untried histories; independence and correctness of the model | That real code matches the model; that the proposition fits user needs |
| How to doubt it | Check whether a broken variant fails; track sync commits | Calibration, `oracle-gaps`, adversarial review | Audit dependent axioms, check for `sorry`, have a human read the proposition |

The three were not designed to combine into a single product. Their authors and aims differ, and they do not connect automatically. Nor is there a hierarchy among them: having Lean does not remove the need for oracles, and having oracles does not remove the need for process discipline.

## Judgments That Remain Human {#human}

None of these tools claims that tests are no longer needed. Oracles is a form of testing that sits alongside existing test suites; in the AWS case, differential testing follows proof; pstack is on the side of demanding executed evidence.

The work that cannot be handed off to tools shows up clearly in the search-box example:

- **Deciding the rules.** Is "never revert to an older result" enough? Should the list clear the instant a new query is sent? How should failed responses be handled? To borrow Mathews's framing, a smarter model cannot reconstruct decisions that have not yet been made.
- **Checking model independence.** Both an oracle's model and a Lean state machine will inherit an implementation's misunderstandings if an agent writes them by reading the implementation. Keeping them small and simple is what lets a human read and verify them.
- **Remembering what sits outside the scope.** Readability of the list, network latency, and server-side search accuracy are verified by none of the three. A law's exclusions field and pstack's handoff note on what was not covered are places to write those boundaries down.
- **Estimating the cost.** Writing models, generating and running histories, and keeping checks aligned as code evolves all take compute and human time. The depth warranted for a core library many teams depend on differs from that of an internal admin screen.

There is no fixed order for adopting them, though ordered by cost, the first step is simply writing completion criteria and required evidence into prompts—no tool needed. Next, pick one promise that would hurt to break and write a check comparing production against an independent model. Formal proof becomes an option when that promise must hold at every scale and sampled execution is not enough.

Once the cost of writing implementations drops, what remains is deciding what ought to hold and doubting whether the checks confirming it still work. These three tools preserve decisions in a form future humans and agents can execute; the act of deciding remains in human hands.

## References {#refs}

All sources were checked on December 11, 2026. Because pstack and Oracles evolve rapidly, skill counts and default settings may change over time.

- poteto, [pstack](https://github.com/cursor/plugins/tree/main/pstack) (`cursor/plugins`, MIT). README, guide "[Verify the result and open a PR](https://github.com/cursor/plugins/blob/main/pstack/docs/guide/06-verify-and-ship.md)", skills [interrogate](https://github.com/cursor/plugins/blob/main/pstack/skills/interrogate/SKILL.md), [principle-prove-it-works](https://github.com/cursor/plugins/blob/main/pstack/skills/principle-prove-it-works/SKILL.md), [create-formal-verification-skill](https://github.com/cursor/plugins/blob/main/pstack/skills/create-formal-verification-skill/SKILL.md), [maintain-formal-verification-skill](https://github.com/cursor/plugins/blob/main/pstack/skills/maintain-formal-verification-skill/SKILL.md), and [statechart](https://github.com/cursor/plugins/blob/main/pstack/skills/statechart/SKILL.md). As of commit `8b41f68` (December 10, 2026).
- Kyle Mathews, [Introducing TanStack Oracles](https://tanstack.com/blog/introducing-tanstack-oracles) (TanStack Blog, December 3, 2026)
- Kyle Mathews, [TanStack DB 1.0 RC1: Going All In on Oracles](https://tanstack.com/blog/tanstack-db-1.0-rc1-going-all-in-on-oracles) (TanStack Blog, October 29, 2026)
- [TanStack/oracles](https://github.com/TanStack/oracles) (MIT). README, documentation "[What an oracle is](https://tanstack.com/oracles/latest/docs/intro)", and implementation `packages/oracles/src/oracle-property.ts`. As of commit `d537715` (December 11, 2026).
- [The Lean Language Reference](https://lean-lang.org/doc/reference/latest/) and "[Axioms](https://lean-lang.org/doc/reference/latest/Axioms/)"
- Kesha Hietala and Emina Torlak, [Lean Into Verified Software Development](https://aws.amazon.com/blogs/opensource/lean-into-verified-software-development/) (AWS Open Source Blog, April 8, 2024)
