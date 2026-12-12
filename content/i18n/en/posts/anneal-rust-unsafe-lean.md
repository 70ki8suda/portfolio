---
translationOf: "anneal-rust-unsafe-lean"
sourceHash: "d12825c90a5e24e60a729d359837941bbb0641d41ec6af26eb00f5c60eb4c258"
title: "Who Vouches for Unsafe Rust? Reading a Proof Receipt from Google’s Anneal"
description: "Why can a Rust call pass type checking when dividing 12 by 5 breaks its contract? A small example from Google’s Anneal shows how Rust code, specifications and Lean 4 proofs fit together, and what to review when the scope or assumptions change."
---

Divide 12 by 5. With integer division, the quotient is 2 and the remainder is 2. Rust also has a division operation for which passing 12 and 5 already breaks the caller’s promise.

[Google’s Anneal](https://github.com/google/anneal/blob/17bc6931ce5dc77246b2f88d6b3c4a7bf7220fcd/README.md) introduces the problem with `usize::unchecked_div_exact`. The divisor must be nonzero and the division must leave no remainder. The pair 12 and 4 satisfies both conditions. The pair 12 and 5 fails only the second.

Both pairs fit the type signature, which takes two unsigned integers. A developer reading the code reasons that by this point the division must be exact. What evidence will the next person editing the code have for that “must”?

## Contents

- [Where did we learn that the division was exact?](#contract)
- [Matching behavior, code quality and conformance to a specification](#three-tools)
- [Why four files for a function that returns zero?](#zero)
- [Narrowing a promise while keeping a passing proof](#scope)
- [What to read on a receipt](#receipt)
- [The questions beyond a pointer](#limits)

## Where did we learn that the division was exact? {#contract}

Imagine an image library calculating width by dividing the byte count of a row by the bytes per pixel. With tightly packed pixels, a 12-byte row and three bytes per pixel give a width of four pixels.

Later the library adds a format that pads rows for alignment. A row holds five pixels of three bytes each and one padding byte. The next row starts 16 bytes away.

Pass 16 and 3 to the old function. Ordinary integer division happens to return 5, and the image might look just right. For an operation that requires exact division, a nonzero remainder means undefined behavior. Neither a result of 5 nor an error is guaranteed. This is a hypothetical format change.

The borrow checker and ordinary type checks still operate inside an `unsafe` block. The block allows specific operations for which the caller takes responsibility for conditions the compiler cannot fully check. [The Rust Programming Language, “Unsafe Rust”](https://doc.rust-lang.org/book/ch20-01-unsafe-rust.html)

The place to investigate is well upstream of the division. Does “bytes in a row” mean the bytes occupied by pixels or the distance to the start of the next row? Two quantities that once happened to coincide can share a variable name and a type.

## Matching behavior, code quality and conformance to a specification {#three-tools}

[A post by 明子206](https://x.com/mingzi206/status/2130644364418240777) puts three jobs side by side. They are migrating to Rust, managing the quality of AI-written Rust and verifying programs formally. The image example illustrates what each tool might miss.

[rust-anything](https://github.com/erkamyaman/rust-anything) offers a process for moving a program to Rust piece by piece and comparing the results against the original. This can catch changes in behavior during migration. If the old implementation already confused two kinds of row length, matching results could mean that the bug survived the move.

[ohmyrust](https://github.com/agnogad/ohmyrust) can flag patterns such as coding agents cloning values to work around borrowing issues or reaching too readily for `unwrap()`. Whether to count the padding still depends on the image format specification.

With Anneal, you write down the conditions the program should meet in a form that can be checked. You also supply a proof that the implementation meets those conditions within a specified scope. Both the specification and the proof come from the party seeking verification.

## Why four files for a function that returns zero? {#zero}

[Anneal’s starter example](https://github.com/google/anneal/tree/17bc6931ce5dc77246b2f88d6b3c4a7bf7220fcd/trusted/cargo-anneal/assets/scalar) takes no arguments and returns zero as an unsigned 64-bit integer. There is no division or `unsafe` code. At this scale a reader can tell whether the proof addresses the right question.

The function in `lib.rs` is called `zero`. Rust would type-check it if it returned 1. Where is the promise to return zero?

The second file, `Spec.lean`, identifies zero as the expected result. Alongside a condition on the outcome, the specification rules out divergence and requires that the expected result can actually be reached.

Try replacing the body with an infinite loop. A promise to return zero whenever a value is returned would admit a function that never returns at all. The caller is waiting for that zero before it can proceed.

The striking name in the third file, `Proof.lean`, is `Captured.program`. At an intermediate stage the Rust compiler represents the program in terms of branches, assignments and other operations. Anneal captures the program from this representation, called MIR. The proof concerns that captured program. This reduces the risk of proving something about a second function someone reconstructed from memory.

Finally, `request.json` identifies the source and compilation settings, the functions in scope and the respective roles of the specification and proof files. Here the only selected function is `zero`.

[The developer guide](https://github.com/google/anneal/blob/17bc6931ce5dc77246b2f88d6b3c4a7bf7220fcd/docs/alpha.md#try-a-proof) suggests copying the example and changing only the Rust return value to 1. Verification with the old proof fails. A one-character edit makes yesterday’s proof unusable for today’s implementation.

What failed was the pairing of a particular proof with the current implementation. Here the return value plainly contradicts the specification. In a larger program, the behavior might still conform while the proof no longer fits the new implementation. A failed verification alone cannot settle whether the program has a bug.

## Narrowing a promise while keeping a passing proof {#scope}

Return to our image library and change the specification. The original promise was to return the right width for every accepted image. Replace it with a promise to return the right width for images without padding.

The new promise may admit a perfectly valid proof. That proof offers no evidence about the padded images we just added support for. The condition has removed precisely the inputs we most wanted to check.

**Once a function is proved correct on the condition that division is exact, its callers have a new job. They must show that the values they pass always divide evenly.**

This division of labor can be useful. If loaders strip padding and pass only the pixel byte count, downstream functions can stay simple. Every new loading path must then honor the same contract.

[An earlier essay comparing testing and formal verification](/knowdes/ai-formal-verification) looked at what happens when AI writes both implementation and tests. Giving it the proof as well adds another change to look for in review. When the proof got difficult, did the set of inputs it covered change along the way?

## What to read on a receipt {#receipt}

Anneal’s `cargo anneal verify` can save a record of a verification result and the conditions under which it holds. The team calls this record a receipt.

Success for `zero` displays `[SCOPED]` on the human-readable card. The selected function passed. The guide reserves `[OK]` for untainted verification of a whole crate. A crate is a unit of Rust compilation. A product may span many crates.

Put yesterday’s and today’s records side by side. If yesterday’s covered everything from the loader to the width calculation and today’s covers only the division function, start with that change in scope. If the scope matches, compare compiler settings, hashes identifying the inputs and assumptions supplied from outside. Whether the caller checked for padding or someone simply assumed its absence determines which file to open next.

[The receipt inspection tool](https://github.com/google/anneal/blob/17bc6931ce5dc77246b2f88d6b3c4a7bf7220fcd/docs/alpha.md#inspect-receipts-offline) can compare two saved records and check against locally retained artifacts. It cannot authenticate the issuer of a receipt someone sends you.

## The questions beyond a pointer {#limits}

As of December 12, 2026, the development version’s [default verification scope](https://github.com/google/anneal/blob/17bc6931ce5dc77246b2f88d6b3c4a7bf7220fcd/docs/alpha.md) is narrow. It focuses on operations over values such as integers and booleans on x86-64 Linux. The default Profile v1 excludes raw pointers and slices. Experimental Profile v2 covers some operations on arrays, slices and raw pointers, with limitations around multiple pointers referring to the same location.

When a captured function needs a Profile v2 feature, the entire captured program moves to v2, including functions that use only integer arithmetic. The receipt records the experimental semantics as an assumption. Expanding the scope of verification can change the assumptions behind a function that has stayed exactly the same.

In the image example we considered byte counts as integers. Reading the image into memory, advancing a pointer to the next row and calling an external image library raise additional questions. Foreign calls and inline assembly also require assumptions about behavior outside the model.

Even if Lean’s small proof-checking kernel is correct, errors in capturing the Rust program or modeling its instructions could leave us proving the wrong thing. This is why the developers devote so much attention to [checking the verifier itself](https://github.com/google/anneal/blob/17bc6931ce5dc77246b2f88d6b3c4a7bf7220fcd/docs/how-anneal-earns-trust.md), including comparisons with the Rust compiler and the Miri interpreter. The team explicitly cautions against relying on alpha runs for production safety guarantees.

Return to that 16-byte row. Ask in review whether the division is exact, and the author might answer that callers have agreed to make it so. Follow the data back to the line that produces the promised 15 bytes. If all you can find is 16, the question has moved from one line of arithmetic to the agreement between the code handing over the image and the code receiving it.
