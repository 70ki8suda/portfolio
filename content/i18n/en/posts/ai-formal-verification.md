---
translationOf: "ai-formal-verification"
sourceHash: "4c1583a87067d8065b870af5161b3bfe7f4a6846d1f40b8bebb272681dcda0aa"
title: "When AI Writes Both Implementation and Tests, What Proves Correctness? — What Formal Verification Covers and the Remaining Work of Specification"
description: "When AI-written implementations and tests share the same misunderstanding, passing tests is weak evidence. Can formal verification take its place? Drawing on machine-code-level verification projects published by Anthropic and Google DeepMind in fall 2026, research on verified code generation, and production reports from AWS and MongoDB, this piece clarifies what testing, model checking, and proofs verify, what remains outside a proof, and who decides whether the specification is right."
---

When AI writes an implementation and the same AI also writes its tests, what does passing every test actually prove? If both the implementation and the tests stem from the same misunderstanding, the tests will pass along with the misunderstanding. To close this gap, formal verification—having a machine mathematically check whether a program or design model satisfies a specification—has increasingly been proposed as the answer.

In fall 2026, two high-profile projects gave momentum to that argument. In October, Anthropic reported having AI prove at the machine-code level that more than 100 open-source libraries "do not crash." In November, Google DeepMind announced that it had proved security properties of an implementation of the Signal protocol, likewise at the machine-code level.

Drawing on those two cases alongside research on verified code generation and production experience at AWS and MongoDB, this article maps out what formal verification can handle and what work remains outside it.

## Table of Contents

- [Tests Written From the Same Misunderstanding](#same-misunderstanding)
- [Tests vs. Invariants: Double-Booking Inventory](#invariant)
- [Separating the Methods Called "Verification"](#methods)
- [Why Have AI Write Proofs?](#why-proof)
- [Two Cases From Fall 2026](#cases)
- [Who Decides the Specification?](#spec)
- [What Remains Outside the Proof](#outside)
- [Where Benchmarks Put Us Today](#benchmarks)
- [Production Adoption Starts With Lightweight Combinations](#practice)
- [In What Order to Adopt These](#adoption)
- [Is Formal Verification Better Suited Than Testing?](#answer)
- [Sources](#sources)

## Tests Written From the Same Misunderstanding {#same-misunderstanding}

A test requires two things: an input and an expected outcome. In testing, whatever determines that expected outcome is called an oracle. When an oracle is derived by looking at the implementation, the test ends up confirming only what the current implementation happens to do.

This problem has been measured directly in research on AI-generated tests. In a 2024 paper, Mathews and Nagappan fed human-written buggy code into test-generation tools. Some of those tools were designed to keep only generated tests that passed on the current implementation. As a result, tests that would have caught the bugs were discarded, while tests that locked in the buggy behavior as correct survived ([Mathews & Nagappan, 2024](https://arxiv.org/abs/2412.14137)).

A 2026 paper by Zhao et al. calls this effect "misguidance" and quantifies it. Including buggy code in the prompt increased tests asserting that faulty behavior was right and reduced tests that caught bugs. The mitigation the authors tested was a two-stage approach: first, have an LLM produce a specification description of the intended behavior from the code under test; second, remove the code from the test-generation prompt and pass only that description. Under their subjects and setup, this reduced misguided tests and increased effective ones ([Zhao, Zhou & Cohen, 2026](https://arxiv.org/abs/2607.22883), accepted at ISSTA 2026). Because the description was still generated from buggy code, this was not an experiment using human-written specifications derived from requirements; the authors also manually checked whether bugs carried over into the descriptions.

Both studies examined adding tests to existing code. They did not directly measure the case where AI writes both the implementation and the tests at once from requirements, so what follows is the author's inference. In that situation, rather than being misled by reading existing code, a misreading of the requirements can enter both the implementation and the tests. Writing both with the same AI does not guarantee that this happens: if expected values or specifications are fixed from the requirements up front, the standard stays put even when the same AI writes the implementation. Without such an anchor, however, implementation and tests risk sharing the same misconception. Though the path differs, the underlying question is identical: whether the oracle is independent of the implementation and its misunderstandings.

## Tests vs. Invariants: Double-Booking Inventory {#invariant}

Consider a hypothetical e-commerce reservation feature whose requirement is "allow reservation if stock is available." Suppose AI writes the following logic (pseudocode for illustration):

```text
reserve(item, user):
    stock = read_stock(item)
    if stock > 0:
        write_stock(item, stock - 1)
        create_reservation(item, user)
        return OK
    return SOLD_OUT
```

The tests the same AI writes might be "reserving with stock 1 succeeds" and "reserving with stock 0 returns sold out." Both pass.

What this code lacks is any handling of two users reserving at the same time. Both read a stock of 1, and both succeed. The AI read the requirement as "one user acting sequentially at a time." Because the tests were written under the same reading, concurrent execution is never tried.

What is needed here is not the right answer for an individual scenario, but a property that must hold in every scenario—in this case, "total reservations for an item never exceed stocked units." Such a property is called an invariant.

An invariant differs from a test's expected output in how it is stated. A test expectation states the result when a specific input and sequence of steps are run. An invariant states what holds across all reachable states.

Whether something can be written independently of the implementation is a separate issue from that distinction. Test expectations can be written directly from requirements, and invariants can likewise be written to mirror an implementation. Still, because an invariant can be stated without specifying which execution sequence to try, its claim reaches sequences the author never thought to test.

The same pattern appears in authorization. In a 2023 report on AWS's Cedar authorization language, the development team demonstrated the difference between two properties using an illustrative buggy model. The model satisfied the property "if any forbid policy applies, deny access." Yet when they tried to prove in Dafny that "access is permitted only if at least one permit policy applies," the proof failed—because the model defaulted to allow whenever no forbid applied ([Amazon Science, May 2023](https://www.amazon.science/blog/how-we-built-cedar-with-automated-reasoning-and-differential-testing)). Testing only scenarios where a forbid policy applies would never expose that hole.

Once an invariant is written, there is a range of ways to check it. The next section separates them.

## Separating the Methods Called "Verification" {#methods}

When people say "formal verification instead of testing," each side encompasses several distinct techniques. Below is what each takes as input and what a pass establishes.

| Method | What a human (or AI) writes | Scope checked | What passing establishes |
| --- | --- | --- | --- |
| Unit tests, E2E tests | Concrete inputs and expected values | Only the written scenarios | It behaved as expected in those scenarios |
| Property-based testing, fuzzing | Properties and input generators | Large numbers of generated inputs | None of the tried inputs broke the property |
| Runtime contract checking (preconditions, postconditions, assertions) | Per-function conditions | Paths executed at runtime | Conditions held along the executed paths |
| Model checking (state-enumerating) | Design model and invariants | All states of a bounded model | The property holds for a model of that size |
| Bounded model checking | Code, property, and search bounds | All executions up to the bound | No counterexamples exist within the bound |
| Deductive verification | Code, specification, and proof (or proof hints) | All inputs and executions within the spec | Under stated assumptions, the code meets the spec |

The top three check the program by actually running it. Property-based testing resembles formal verification in that you write invariants, yet it checks only the inputs it generates. In the inventory example, you can generate random sequences of reservations and cancellations to check the invariant, though whether two operations interleave in the exact bug-triggering order depends on the generator and run count. Contracts checked at runtime belong with the top group, whereas proving them before execution—as in Dafny or Verus—places them in the bottom row.

The bottom three check without running the program, and they are not identical either.

Representative of model checking is TLA+ and its checker TLC. TLA+ is a language for modeling software above the level of code ([Lamport, A High-Level View of TLA+](https://lamport.azurewebsites.net/tla/high-level-view.html)). In the inventory example, you fix sizes such as "2 users, 1 item, stock 1" and exhaustively inspect every interleaving of steps. Double-booking surfaces as a counterexample at that size. What is checked is the design model, not the production code itself.

Bounded model checking targets the code itself. Kani, for Rust, states that verification either proves the property, produces a counterexample, or runs out of resources. There are two kinds of bounds: first, problem-scope bounds set in a verification harness (such as limiting input sizes); second, loop-unwinding bounds. If the unwinding bound is too small, verification reports failure rather than passing only up to that bound ([Kani](https://model-checking.github.io/kani/), [Loops, unwinding, and bounds](https://model-checking.github.io/kani/tutorial-loop-unwinding.html)). Passing applies within the scope defined by the harness.

Deductive verification does not test inputs one by one or enumerate states; it proves a claim generally with respect to the input domain, execution model, and assumptions defined in the specification. The specification sets the scope—some specs bound input size, and whether termination is required also depends on the spec. Within this category there are two main traditions. Tools like Dafny and Verus embed specifications and invariants alongside code and delegate most of the proof work to automated solvers; Verus statically verifies that Rust code meets its spec without adding runtime checks ([Verus Guide](https://verus-lang.github.io/verus/guide/)). Proof assistants such as Lean and Rocq build proofs step by step and check them with a small trusted kernel.

The single term "formal verification" can refer to anything from checking a design model to proving theorems about machine code. When reading what a given case guaranteed, the first things to check are whether the target was a model or actual code, and whether the scope had bounds.

## Why Have AI Write Proofs? {#why-proof}

The main reason formal verification remained rare was cost. In a December 2025 post, Martin Kleppmann pointed to the verified OS kernel seL4: as of 2009, proving 8,700 lines of C took 20 person-years and 200,000 lines of proof. Kleppmann predicted that once AI can write proofs, those economics flip and formal verification becomes mainstream ([Kleppmann, December 2025](https://martin.kleppmann.com/2025/12/08/ai-formal-verification.html)).

Among the reasons Kleppmann gives, the one directly tied to the opening problem is this: even if an AI writes nonsense proofs, the proof checker rejects them. The checker is small, places no trust in the AI that wrote the proof, and verifies only whether the submitted proof derives the fixed theorem.

Having a separate non-AI program act as grader is true of ordinary tests as well. A test runner does not rely on AI judgment; it executes written assertions to decide pass or fail. The difference lies in the scope of the check. A test checks the executions that were tried; a proof check verifies a claim across the entire domain specified by the theorem. Who wrote the proof, where the theorem came from, and how far the check reaches are three separate questions.

Lean creator Leonardo de Moura emphasized the same structure in a February 2026 essay: trust only a kernel of a few thousand lines, and keep AI, automation, and human guidance outside that trust boundary, separating the verification layer from the AI generating code. De Moura also noted that when tests and code share the same flawed assumptions, tests catch nothing ([de Moura, February 2026](https://leodemoura.github.io/blog/2026-2-28-when-ai-writes-the-worlds-software-who-verifies-it/)).

Neither author claims this eliminates all bugs. Kleppmann notes that once proofs are automated, the bottleneck shifts to defining specifications—how to know whether the proved property is the one we actually care about. De Moura views tests and proofs as complementary, arguing that if AI makes proofs cheap to write, proofs offer the stronger path. As founder of the organization behind Lean, the latter half of his essay advocates adopting Lean as that foundation.

## Two Cases From Fall 2026 {#cases}

What had been predictions appeared as sizable case studies in fall 2026. Both targeted compiled machine code derived from existing software.

### Anthropic: Turning Fuzz Tests Into Specifications

On October 22, Anthropic, working with Theorem, published results from having Claude write proofs ([Anthropic, October 2026](https://www.anthropic.com/research/formal-verification)). The targets were open-source libraries registered in OSS-Fuzz, Google's continuous fuzzing infrastructure.

No new specifications were written; the fuzz tests already authored by developers served as the specifications. A fuzz test picks an entry-point function and feeds it large volumes of input to look for crashes. Anthropic and Theorem formalized the claim "this entry point never crashes on any input smaller than 64 MB"—a bounded-input theorem—over a formal model of RISC-V machine code and Linux behavior. Claude wrote the proofs, and Rocq's proof checker verified them.

The reported results cover proofs for 239 entry points across 123 libraries, totaling roughly 180 million lines of proof—about 600,000 lines for a typical target, with a median binary size of roughly 18,000 instructions. Along the way, Claude uncovered hundreds of bugs, fixed them, and continued the proofs. One was an out-of-bounds write in decompression triggered only by a specific input around 20 MB—an area fuzzers rarely reach because they typically cap inputs around 1 MB.

Here, tests and proofs are not in opposition: the test states the property, and the proof extends that property to all inputs within the bound. Anthropic also notes that real fuzz tests often encode high-level properties; when a test is written to crash if a compress-then-decompress round-trip fails to match the original, proving "no crash" proves that functional property as well.

The guarantee carries explicit caveats, which Anthropic lists directly:

- Proofs cover single-threaded, statically linked RISC-V binaries with a fixed memory limit, whereas most users run those libraries on x86 or ARM dynamically linked against a different standard library.
- One must trust the formal models of RISC-V and Linux processes, the theorem statements, and the Rocq checker, along with the hardware and compiler running the checker.
- AddressSanitizer, used to detect crashes, does not catch every memory-safety error, and not every entry point in each library was verified.
- Misuse of a library by calling code sits outside the scope.

Anthropic explicitly states that "formally verified" does not mean "bug-free," noting that remaining bugs live either inside the trusted computing base or outside what was proved.

A footnote adds another caution. When Claude found bugs, it patched the code before finishing the proof. That workflow has a loophole: rewriting a function to do nothing and immediately return would satisfy "does not crash" while destroying intended functionality. Anthropic penalized code edits and audited the diffs. A proof checker verifies that a proof establishes a theorem, not that the theorem captures the original intent.

Costs are reported too: generating a proof can consume hundreds of millions of tokens, which Anthropic names as a primary constraint, while pointing to newer models needing fewer tokens and reuse of shared proof components as reasons costs should decline.

### Google DeepMind: Proving Against Human-Approved Specifications

On November 10, Google DeepMind introduced AlphaProof Code ([Google DeepMind, November 2026](https://deepmind.google/blog/introducing-alphaproof-code/), [paper](https://google-deepmind.github.io/code-verification/)). The target was `libsignal`, the reference implementation of the Signal protocol. For AArch64-compiled binaries, the team proved security properties such as secrecy and authentication before and after key compromise in Lean.

Here, specifications had to be written from scratch, because cryptographic protocol security cannot be expressed as "does not crash." According to the paper, drawing on security definitions and models from the research literature, spec-authoring agents drafted specifications, agents from a different model family critically reviewed them, and humans approved them; the blog post states that human experts reviewed every specification. A fleet of agents then generated the proofs autonomously, with humans writing no proofs. According to the announcement, verification took four weeks.

The paper draws a sharp boundary between specs and proofs. Millions of lines of proof do not need to be trusted, because any flaw is rejected by Lean's kernel. What must be trusted are the theorem statements and the definitions they depend on, totaling tens of thousands of lines according to the paper. The blog post reports that humans had to review only about 1% of the total artifact volume.

The system also includes safeguards to prevent weakening specifications to fit proofs. Approved specs are copied to a location agents cannot modify. If a proof attempt uncovers a flaw in a spec, the prover agent cannot edit it and must submit a proposed change to a separate reviewer agent that cannot see the proof attempt. Proposals that weaken security to match the code are rejected and escalated to humans as potential bugs.

For the scope of guarantees, the paper notes several limitations:

- Results apply to the `libsignal-cli` binary built by the authors, not the Signal application itself.
- Symbolic proofs assume idealized cryptography, and computational proofs do not model adversaries with quantum computers.
- Side channels and multi-device state are out of scope.
- Guarantees apply only when launched as a fresh process under fixed memory and CPU feature assumptions.

The team also tested whether the specs were strong enough to catch real bugs. Reintroducing two previously fixed bugs yielded, per the announcement, machine-checked proofs that the buggy versions were insecure. The paper is more nuanced: for the default build, what has been checked is that recorded execution traces fail to satisfy the spec; binary-wide refutations were checked against an earlier version of the theorems and have not yet been migrated to the current theorems. For 17 artificially injected mutations, 16 have been confirmed at the execution-trace level so far.

The paper concludes that now that AI can write proofs, most human effort in verification goes into authoring specifications.

## Who Decides the Specification? {#spec}

The two cases differ in where their specifications came from: developer-written tests in Anthropic's project, and research literature plus human sign-off in DeepMind's. In neither case was the proving AI free to alter the grading criteria on its own. Anthropic anchored on fuzz-test criteria authored earlier by developers; because theorems applied to binaries, fixing code changed the theorem's subject, so edits were audited separately. DeepMind locked human-approved specs in a read-only location out of the agents' write reach.

Even so, one cannot say the criteria were completely independent of the implementation. Fuzz tests are sometimes written by developers who know the implementation and use that knowledge, which can carry the same blind spots into the test.

If an AI generates implementation, specification, and proof together from requirements, fixing the specification still leaves the checker verifying the proof against that spec—the weakness moves to the specification side. In the inventory example, suppose an AI writes the spec "if a reservation succeeds, stock decreases by 1" under an assumption that requests execute sequentially one at a time. Under that assumption, the proof will succeed—yet it says nothing about two concurrent reservations, leaving double-booking intact because the same misunderstanding entered the specification and its assumptions.

The problem of weak specs passing as "verified" is now being measured in recent studies. A November 2026 preprint by Vempaty et al. splits "verified" into three parts: whether the verifier accepts the code, whether the proved obligations actually connect to the specification, and whether the specification captures the original requirement. Reproducing prior methods on 1,640 outputs for the Python HumanEval benchmark, the verifier accepted 99.1%—yet only 1.9% of accepted outputs passed the authors' check for whether proof obligations even referenced predicates or functions defined in the specification. That check was syntactic rather than semantic; 94.7% of accepted outputs lacked any postconditions at all.

Their second measurement uses a different denominator. Running their own pipeline—where every component is verified and passes the linkage check by design—against hidden functional tests across two Rust benchmarks, roughly 11% and 15% of outputs failed (124 of 1,080 and 229 of 1,545). The authors treat this as a proxy for how well specifications capture user intent, while noting that attributing individual failures solely to spec gaps requires ruling out translation bugs, glue code, and test-harness issues ([Vempaty et al., November 2026](https://arxiv.org/abs/2611.05590)). While this is a preprint on specific pipelines and benchmarks, it shows a measurable gap between "the verifier accepted it" and "it builds what was asked for."

Across the literature, several ways to check specification quality appear:

- **Human review.** Central to DeepMind's case. Freed from reading proofs, humans focus on reading specifications. The paper notes that agent-written specs can be hard to audit and sometimes had to be rewritten for readability.
- **Using artifacts external to the proving AI.** Standards, formal definitions from research papers, or developer-written tests. Standards and papers are authored separately from implementations, though tests may reflect knowledge of the code. In a separate experiment, Anthropic had Claude formalize RFC 1950 for zlib compression and prove that the Linux kernel implementation conforms to it.
- **Using a slow, obviously correct reference program as the spec.** A shortcut noted by de Moura: humans and AI write a simple reference model, AI writes a fast implementation, and they prove both return identical results.
- **Testing the specification itself.** DeepMind's paper checks that assumptions are consistent (since anything follows from contradictory assumptions) and verifies that intentionally broken code is rejected by the spec.
- **Comparing against hidden ground-truth specs.** In research benchmarks, CLEVER evaluates generated specs by comparing them against private ground-truth specifications ([Thakur et al., 2025](https://arxiv.org/abs/2505.13938)).

None of these proves that a specification is right. As de Moura writes, specifications for medical devices or voting systems involve value judgments as well as logic, and what counts as "right" cannot be settled by technology alone. Formal specifications can, however, move those choices out of buried code into a place where people can read and audit them.

## What Remains Outside the Proof {#outside}

Beyond specification correctness, several gaps remain outside any proof's reach.

**The gap between models and reality.** Proofs hold relative to models of hardware, OSes, and languages. The seL4 project lists what its proofs assume: that roughly 340 lines of assembly code are correct, that the hardware behaves per its specification, that roughly 1,200 lines of boot code are out of scope, and so forth ([seL4, What the Proofs Assume](https://sel4.systems/Verification/assumptions.html)). As the site explains, these are not flaws so much as a way of narrowing what you have to trust from thousands of lines of code down to a small list of explicit assumptions.

**Compilers and undefined behavior.** Proving at the source-code level requires trusting the compiler and language semantics; in C and C++, compilers offer no guarantees when code triggers undefined behavior. Both fall 2026 projects targeted machine code to eliminate compiler trust. DeepMind's paper notes that the compiler is excluded from its trusted computing base, while acknowledging that machine-code proofs require many lines to model registers and stacks and carry high compute costs.

**External APIs and services.** Components outside the verification boundary enter as contractual assumptions—"the payment API behaves as documented," "the database enforces its declared isolation level." If reality violates an assumption, the proof guarantees nothing.

**Concurrency and distribution.** Anthropic's proofs cover single-threaded execution only. Properties spanning multiple threads or servers can be checked in design models, which leaves the gap between model and implementation as a separate problem.

**Performance.** In a 2014 report, AWS engineers noted that TLA+ is poorly suited to performance collapses that happen without any logic error—such as a server slowing briefly, clients timing out and retrying, and load spiraling further downward ([Newcombe et al., 2014](https://lamport.azurewebsites.net/tla/formal-methods-amazon.pdf)).

**Unstated properties.** Side channels were out of scope in DeepMind's project. Timing leakage can be proved against if written into the specification, but anything omitted carries no guarantee.

**Usability and the requirements themselves.** Parts of UI clarity or feature usefulness can be captured as requirements or measurable thresholds like task latency, yet whether those thresholds are appropriate and how real users experience the product cannot be established by proofs. Anthropic similarly notes how hard it is to define what "correct" means for a text editor or web browser.

Checking all of these remains the job of testing and operations. After having Claude write a Rust interpreter for a large subset of Python and proving in Verus that it matches an academic paper's semantics, Anthropic tested over 1.7 million randomly generated programs against actual CPython and saw 99.95% agreement. That rate applies to the generated corpus rather than Python as a whole: the proof checks alignment with the model, while testing checks alignment with the real system.

## Where Benchmarks Put Us Today {#benchmarks}

The fall 2026 case studies came from expert teams designing specifications and workflows with substantial compute budgets. What happens in ordinary development if you simply ask AI to "write it verified" requires looking at benchmarks.

In September 2025, Bursuc et al. released a benchmark of roughly 12,500 formal specifications asking AI to synthesize verified implementations. In the main comparison, each model got up to five attempts per task (ten on harder subsets). The share of tasks solved by at least one model was roughly 82% in Dafny, 44% in Verus, and 27% in Lean ([Bursuc et al., 2025](https://arxiv.org/abs/2509.22908)). These are union pass rates across multiple models rather than single-model success rates, and because task sets and spec quality differ by language, they are not a direct ranking of languages. Most tasks are single functions, alongside some multi-function synthesis problems.

At the repository level, Ye et al. released Vero in August 2026: 43 multi-module Lean 4 tasks reconstructed from real repositories in cryptography, distributed systems, and related domains—originally Python libraries or verification projects in Dafny, Verus, and Coq, rather than verifying the original code directly. With specifications and APIs fixed, agents wrote implementations and proofs. The top configuration (GPT-5.5 at `xhigh` reasoning effort, up to 90 minutes per task) solved all specs in 27 of 43 tasks, and failed to prove a single spec in the hardest repository ([Ye et al., 2026](https://arxiv.org/abs/2608.13522)). The benchmark also includes an auditing mechanism allowing agents to formally prove flaws in given specs or reference implementations, which uncovered spec errors during benchmark creation.

AI milestones in mathematical theorem proving are a different story from whole-software assurance. Mathematics has many theorems whose statements are short and whose validity experts can judge on sight. In software, deciding what the theorem ought to say is the heart of the work.

## Production Adoption Starts With Lightweight Combinations {#practice}

Among long-standing industrial reports cited here, end-to-end proofs of production code are the exception. Most combine model checking of designs with tests that tie models back to code.

AWS's 2014 report described using TLA+ on designs for S3, DynamoDB, and other services. In DynamoDB's replication protocol, the model checker caught three bugs, including one requiring a 35-step execution sequence to trigger. What was checked was the design, written in roughly a few hundred to a thousand lines.

For S3's ShardStore storage node, AWS deliberately avoided full formal verification, writing the specification as an executable reference model and using property-based testing and related checks to verify that the implementation matched it. Calling this "lightweight formal methods," the authors reported finding 16 issues before production ([Bornholt et al., SOSP 2021](https://www.amazon.science/publications/using-lightweight-formal-methods-to-validate-a-key-value-storage-node-in-amazon-s3)).

Cedar's 2023 report used a two-tier setup: prove properties on a Dafny model, then compare the production Rust engine against that model over millions of randomized inputs. The proof guarantees the model, yielding high confidence in the production code.

Deductive verification of production code does exist. AWS's authorization engine handles a billion calls per second; the team spent four years rewriting it in Dafny, verified behavioral equivalence with the prior engine, and deployed the replacement in 2024 ([Chakarov et al., 2025](https://www.amazon.science/publications/formally-verified-cloud-scale-authorization)). The paper notes that rewriting in a verification-oriented language proved more effective than attempting to verify existing Java code.

How hard it is to keep models aligned with code is documented in a June 2025 retrospective by a MongoDB engineer revisiting a 2020 effort. Attempting to check server execution traces against TLA+ specifications failed because taking atomic snapshots of concurrent server state was difficult, and the spec was far more abstract than the code, collapsing two steps into one. On a mobile SDK, by contrast, the team narrowed the target to concurrent array-merge logic (21 rules, roughly 1,000 lines of C++). Generating 4,913 tests from a bounded model (three participants, three elements) achieved 100% branch coverage of that merge logic, compared with 21% for handwritten tests and 92% for fuzzing—though that figure covers only the targeted logic, not the entire SDK ([A. Jesse Jiryu Davis, June 2025](https://www.mongodb.com/blog/post/engineering/conformance-checking-at-mongodb-testing-our-code-matches-our-tla-specs)).

The same scoping shows up in AI-agent engineering teams today. As noted in [our post covering Lauren Tan's talk](/blog/agent-engineering-setup#verification), her team model-checks key user flows in TLA+ and proves selected algorithms in Lean, while noting she is still experimenting.

## In What Order to Adopt These {#adoption}

What follows is the author's synthesis of the material above. Rather than discarding tests in favor of proofs, we can adopt techniques in order of cost—each step moving the oracle farther from the implementation:

1. **Generate tests without showing the implementation.** In Zhao et al.'s study, passing a specification summary instead of raw code reduced misguidance under their setup, though summaries can still inherit misreadings. Fixing expected outcomes from requirements up front and having a separate context write tests from the implementation agent are practical steps building on that finding ([on separating the verifier context](/blog/harness-loop-graph-engineering#verifier)).
2. **Write invariants in plain terms and turn them into property-based tests.** Have humans review and approve statements like "reservations never exceed stock" or "access is permitted only when a permit policy applies." Those statements become the seeds for later specifications.
3. **Add design-level model checking for concurrency, retries, and state machines.** Keep models small; even if AI drafts the model, humans should define the invariants.
4. **Add bounded model checking or fuzzing for parsers and `unsafe` code.** Record the harness input limits and unwinding bounds alongside the results.
5. **Apply deductive verification to small, high-consequence cores.** Authorization checks, cryptography, and data-integrity invariants are natural targets, scoped so specifications stay small enough for humans to read.
6. **Leave machine-code proofs of entire existing codebases to research and foundational libraries for now.** They demand hundreds of millions of tokens and specialists to maintain formal semantics models; most teams will benefit downstream as users of verified libraries.

Costs do not vanish; they move from writing proofs to human time reviewing specifications, compute spent repairing proofs whenever code changes, and maintaining tests that bridge models to reality. DeepMind's paper lists agent-driven proof repair across code changes as future work—a direction, not yet an established result.

## Is Formal Verification Better Suited Than Testing? {#answer}

The argument that formal verification fits an era of AI-written code has real substance. Proof checkers verify whether a proof establishes a theorem without trusting the AI that wrote the proof; as long as checker and assumptions are sound, plausible-looking invalid proofs are rejected. Because human proof-writing cost was a major barrier to adoption, lowering that cost expands where proofs make sense. In both fall 2026 projects, the teams reported completing in weeks proofs that previously would have taken specialists years.

Yet the core issue is not "tests versus proofs," but whether the oracle is independent of the implementation and its misunderstandings. A specification AI infers from an implementation carries the same weakness as tests inferred from an implementation: the checker stays independent, but what gets checked is pulled toward the code. Conversely, human-written invariants derived from requirements can uncover defects in property-based testing that implementation-mirroring tests miss, even without offering certainty.

What proofs add is the power to extend chosen criteria from sampled inputs to every input permitted by the specification. In Anthropic's case, those criteria came from developer-written tests: rather than replacing tests, tests supplied the specifications and continued verifying that proof assumptions matched reality.

What remains human work is deciding what ought to hold and verifying that written specifications and assumptions match that intent. Where a specification stays compact, reviewing it stays tractable. Whether to adopt formal verification depends on whether the cost of failure outweighs the effort of writing and reading specs, generating and maintaining proofs, and managing the assumptions you still have to trust—an estimate that differs for every system.

## Sources {#sources}

**2026 Case Studies and Essays**

- Anthropic (Frontier Red Team), [LLMs are making formal software verification feasible at a much larger scale](https://www.anthropic.com/research/formal-verification) (October 22, 2026)
- Pushmeet Kohli, Swarat Chaudhuri, [Introducing AlphaProof Code: a breakthrough in verifying complex software at depth](https://deepmind.google/blog/introducing-alphaproof-code/) (Google DeepMind, November 10, 2026)
- Swarat Chaudhuri et al., [AlphaProof Code: Verifying Signal's Security at the Machine-Code Level](https://google-deepmind.github.io/code-verification/) (November 10, 2026)
- Leonardo de Moura, [When AI Writes the World's Software, Who Verifies It?](https://leodemoura.github.io/blog/2026-2-28-when-ai-writes-the-worlds-software-who-verifies-it/) (February 28, 2026)
- Martin Kleppmann, [Prediction: AI will make formal verification go mainstream](https://martin.kleppmann.com/2025/12/08/ai-formal-verification.html) (December 8, 2025)

**Research on AI Test Generation and Verified Code Synthesis**

- Noble Saji Mathews, Meiyappan Nagappan, [Design choices made by LLM-based test generators prevent them from finding bugs](https://arxiv.org/abs/2412.14137) (December 2024)
- Junda Zhao, Shurui Zhou, Eldan Cohen, [Evaluating and Mitigating the Misguidance Effect of Buggy Code in LLM-Generated Unit Tests](https://arxiv.org/abs/2607.22883) (July 2026, accepted at ISSTA 2026)
- Aditya Vempaty et al., [Verified but Vacuous: Three Failure Surfaces of LLM-Driven Verified Code Generation](https://arxiv.org/abs/2611.05590) (November 2026, preprint)
- Zhe Ye et al., [Vero: Can AI Agents Build Formally Verified Software Repositories?](https://arxiv.org/abs/2608.13522) (August 2026)
- Sergiu Bursuc et al., [A benchmark for vericoding: formally verified program synthesis](https://arxiv.org/abs/2509.22908) (September 2025)
- Amitayush Thakur et al., [CLEVER: A Curated Benchmark for Formally Verified Code Generation](https://arxiv.org/abs/2505.13938) (May 2025)

**Production Reports**

- Chris Newcombe et al., [Use of Formal Methods at Amazon Web Services](https://lamport.azurewebsites.net/tla/formal-methods-amazon.pdf) (September 2014 public manuscript)
- James Bornholt et al., [Using lightweight formal methods to validate a key-value storage node in Amazon S3](https://www.amazon.science/publications/using-lightweight-formal-methods-to-validate-a-key-value-storage-node-in-amazon-s3) (SOSP 2021)
- Amazon Science, [How we built Cedar with automated reasoning and differential testing](https://www.amazon.science/blog/how-we-built-cedar-with-automated-reasoning-and-differential-testing) (May 2023)
- Aleks Chakarov et al., [Formally verified cloud-scale authorization](https://www.amazon.science/publications/formally-verified-cloud-scale-authorization) (2025)
- A. Jesse Jiryu Davis, [Conformance Checking at MongoDB: Testing That Our Code Matches Our TLA+ Specs](https://www.mongodb.com/blog/post/engineering/conformance-checking-at-mongodb-testing-our-code-matches-our-tla-specs) (June 2025)

**Official Tool Documentation and Assumptions**

- Leslie Lamport, [A High-Level View of TLA+](https://lamport.azurewebsites.net/tla/high-level-view.html)
- [The Kani Rust Verifier](https://model-checking.github.io/kani/), [Verus Guide](https://verus-lang.github.io/verus/guide/), [Dafny Reference Manual](https://dafny.org/latest/DafnyRef/DafnyRef)
- seL4 Foundation, [What the Proofs Assume](https://sel4.systems/Verification/assumptions.html)

Corporate announcements are self-reported achievements rather than independent reproductions or audits. Anthropic and Google DeepMind have released portions of their proofs and specifications publicly.
