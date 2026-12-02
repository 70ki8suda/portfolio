---
translationOf: "game-theory-economic-behavior"
sourceHash: "b30d3ccce11bfd097dcec8071e1a1a190bf1b1ccb8e6a358291c68154dff0df6"
title: "Playing So You Cannot Lose Even If Read — Minimax, Bluffing, Utility, and Coalitions in Theory of Games and Economic Behavior"
description: "Why is bluffing necessary, and how often should you bluff? Following von Neumann and Morgenstern's original book through numerical examples, this article examines how far its ideas carry over to poker, mahjong, and stock trading."
---

In poker, there is "bluffing"—betting big on a weak hand. It is often explained as an act meant to deceive your opponent into folding. The book that launched game theory places the emphasis elsewhere: ==bluffing is a preparation to get your opponent to call when you hold a strong hand==. And in a simplified poker game where two players bet simultaneously, as long as your opponent sticks to a good strategy, changing only your bluffing frequency leaves your average payoff unchanged.

This explanation appears in Section 19 of *Theory of Games and Economic Behavior* by John von Neumann and Oskar Morgenstern (first edition 1944; Japanese title *Games no Riron to Keizai Kōdō*). Below, working from the third edition of the book and writing for readers already familiar with the Prisoner's Dilemma and Nash equilibrium, we trace the authors' reasoning through numerical examples and examine how far it carries over to poker, mahjong, and stock trading.

## Table of Contents

- [When There Is an Opponent, It Is No Longer a Maximization Problem](#problem)
- [A Strategy Is Not the "Next Move"](#strategy)
- [Finding a Point That Holds Up Even If Read](#minimax)
- [Three Misunderstandings About Minimax](#misreadings)
- [Why Bluffing Is Necessary](#poker)
- [Turning Wins and Losses into Numbers: Utility](#utility)
- [With Three Players, Whom to Team Up With Becomes the Issue](#coalition)
- [Lining Up Poker, Mahjong, and Stocks](#three)
- [Mahjong: Point Sticks and Placement Become Different Goals](#mahjong)
- [Stocks: Who Is Sitting Across the Table?](#stocks)
- [Questions the Original Book Left Open](#open)
- [References](#sources)
- [Reference Videos and Highlights](#videos)

## When There Is an Opponent, It Is No Longer a Maximization Problem {#problem}

The book begins by contrasting Robinson Crusoe on a desert island with a participant in an exchange economy (Section 2).

Crusoe has goods on hand and wants to satisfy. Any quantities affecting the outcome are either under his own control or governed by fixed probabilities like the weather. In that case, he simply looks for the combination that maximizes his satisfaction. The calculation may be hard, but the form of the problem is clear.

In an exchange society, your outcome also depends on other people's choices. The authors write that you cannot treat another person's choice as a probability like the weather, because the other person is choosing just as you are—by thinking about what you will do. Everyone tries to maximize their own share at once, and nobody controls the whole outcome. That this is not a maximization problem is the book's starting point.

What, then, counts as an answer? The book states two conditions for a solution (Section 4.1). First, it must specify how to act in every situation that could possibly arise. Second, it must hold up even if the opponent fails to act rationally. Advice that only works when you trust the opponent to play correctly is incomplete if the opponent could gain by deviating—or if you leave yourself exposed when they do. Once a rule of action satisfying both conditions is found, its core can be summarized in a single number: at least how much you can obtain if you act rationally.

## A Strategy Is Not the "Next Move" {#strategy}

What the book calls a strategy has a much broader meaning than "tactics" in everyday speech. It is ==a plan decided entirely in advance specifying what to choose in every possible situation in the game, depending on what you know at that moment== (Section 11.1).

Hearing "decided entirely in advance" sounds like giving up the freedom to think on the spot. The authors explicitly say that is not so. Each entry in the plan is written in the form "when you hold this information, do this," so none of the information available during actual play is thrown away. All that increases is the mental burden of preparing for every case.

Defining a strategy this way changes how a game looks. Once every player picks one strategy, the outcome is determined aside from chance events such as cards or dice. Even a complex game stretching over many moves can be reduced to a one-shot form: "each player chooses one strategy without knowing the others' choices." The rest of the book's analysis proceeds on top of this form.

Under this definition, the number of strategies becomes vast. In the simplified poker game we will examine shortly, choosing one of three actions for each hand strength defines a single strategy. With 100 possible hands, the number of strategies is 3 multiplied by itself 100 times. An actual 5-card hand has roughly 2.6 million combinations.

How information is handled is also characteristic of the book. Games like chess, where all previous moves are visible, and games like poker, where the opponent's cards are hidden, are placed inside the same framework as differences in "how information is restricted by the rules." Within the scope discussed here—finite two-person zero-sum games—the former always has an optimal way of playing that uses no probability. In the latter, the best way to play can require probability (Section 18.6).

## Finding a Point That Holds Up Even If Read {#minimax}

From here on, we consider games with two players where one player's gain is directly the other's loss: two-person zero-sum games.

First, instead of the original game, the book considers two auxiliary games (Section 14.2). In one, you choose first and your opponent sees your choice before choosing. In the other, the roles are reversed. The first is unfavorable to you, the second favorable, and the original game lies between them. Whoever moves first simply checks the opponent's harshest reply to each of their own options and picks the least bad one. Both auxiliary games have clear-cut answers.

If the results of the two auxiliary games match, you are not hurt even if your choice is read. The book calls such a game "strictly determined." In games where they do not match, whichever side sees through the other's move gains an advantage. Matching pennies—guessing heads or tails—is an example: whoever is read always loses.

The tool that breaks this deadlock is a mixed strategy (Section 17). Instead of deciding heads or tails yourself, you decide only the probabilities and leave the actual choice to a coin or die. The authors' explanation is terse: ==if you do not even know yourself what you will play next, your opponent cannot possibly read you==. Your opponent is welcome to know the probabilities themselves.

### Where Does Holmes Get Off?

The book includes a numerical example (Section 18.4), drawn from a scene in Conan Doyle's fiction. To escape Professor Moriarty, Sherlock Holmes boards a train from London to Dover. As the train departs, he sees Moriarty on the platform. Moriarty will pursue by special train. The only intermediate stop is Canterbury. Without knowing the other's decision, each chooses whether to go all the way to Dover or get off at Canterbury. If they get off at the same station, Holmes is killed.

The authors assign the following numbers to the outcomes from Moriarty's point of view. The numbers were chosen by the authors for illustration.

| | Holmes goes to Dover | Holmes gets off at Canterbury |
| --- | --- | --- |
| Moriarty goes to Dover | 100 (captures Holmes) | 0 (draw) |
| Moriarty gets off at Canterbury | −50 (Holmes escapes to the continent) | 100 (captures Holmes) |

First, consider playing without probability. Suppose Moriarty decides "go to Dover" and Holmes reads it. Holmes gets off at Canterbury, and the outcome is 0. If Moriarty decides "get off at Canterbury" and is read, Holmes slips past to Dover, and the outcome is −50. Assuming he is read, Moriarty can guarantee at most 0. Conversely, if Holmes is the one who is read, Moriarty waits at whichever station Holmes picks, and the outcome is 100. The answers to the two auxiliary games are 0 and 100; they do not match.

Next, suppose Moriarty chooses by probability: 60% chance of going to Dover, 40% chance of getting off at Canterbury. If Holmes goes to Dover, Moriarty gets 100 with 60% probability and loses 50 with 40% probability; the average is 60 minus 20, which is 40. If Holmes gets off at Canterbury, Moriarty gets 0 with 60% probability and 100 with 40% probability; the average is again 40. Even if Holmes knows the 60% figure, he has no move that pushes Moriarty's average below 40.

The same holds for Holmes. If he gets off at Canterbury with 60% probability and goes to Dover with 40% probability, then when Moriarty goes to Dover, Holmes is caught 40% of the time for an average of 40. When Moriarty gets off at Canterbury, Holmes gets −50 with 40% probability and 100 with 60% probability, for an average of 60 minus 20, which is 40. Nothing Moriarty does can push the average above 40.

One side can keep the average from falling below 40, and the other can keep it from rising above 40. Because the two meet, the book says the "value" of this game is 40.

Where does the number 60% come from? Suppose Moriarty lowers his Dover probability to 55%. If Holmes goes to Dover, Moriarty gets 100 with 55% probability and −50 with 45%, dropping the average to 32.5. If Moriarty raises it to 70%, Holmes gets off at Canterbury, leaving Moriarty with 100 only the remaining 30% of the time, for an average of 30. Only the mix that produces the same average against either of the opponent's choices cannot be broken even when read. Sixty percent is not an arbitrary preference—it is fixed by the four numbers in the table.

The book adds a footnote to this result: under this mix, the probability that both go to Dover is 24%, the probability that both get off at Canterbury is 24%, and the chance of meeting at the same station is 48%. In the story, Holmes gets off at Canterbury and wins, yet the moment the train leaves London, Holmes is as good as 48% dead.

That allowing mixed strategies makes the answers to the two auxiliary games match—as in matching pennies or this example—is no coincidence. It always holds for any finite two-person zero-sum game. This is the theorem von Neumann proved in 1928, placed in Section 17.6 of the book. Every two-person zero-sum game has a "value" and a mix that guarantees it. That is the book's answer for two-person zero-sum games.

## Three Misunderstandings About Minimax {#misreadings}

When condensed into a short slogan, this answer is easy to misread.

**It is not a way to avoid the worst outcome.** What is guaranteed is an average. Even with the best mix, Holmes is caught 48% of the time. Nothing is guaranteed for any single play. What is guaranteed is that "the average when your opponent knows your probabilities and makes their best reply" will not fall below a certain value. The question remains whether comparing outcomes by averages is justified; we return to that in the [section on utility](#utility).

**It is not a timid way to play.** The book states explicitly that a good strategy in this sense includes actions that look aggressive, such as bluffing (Section 17.10). Nor does the guarantee rely on trusting the opponent to be rational—no matter how the opponent plays, your average will not drop below the value (Section 17.8).

**It is not scattering choices at random.** The probabilities are determined by the payoff table and change when the table changes. The book gives a variant of matching pennies where "matching on heads pays double" (Section 18.4). You might expect the matcher to want to play heads more often, yet the answer goes the other way: the probability of playing heads drops to 2/5. When you play heads 2/5 of the time, your average payoff is the same 1/5 whether your opponent plays heads or tails. Play heads any more often than that, and your opponent can play tails and pull your average down.

On top of that, the book states the limits of this answer. A good strategy is complete as a defense, but it is not built to extract the maximum from an opponent's mistakes (Section 17.10). In rock-paper-scissors, if your opponent plays only rock, playing paper every time earns the most. Yet "always playing paper" is itself a strategy that loses as soon as it is read. The authors write that an "offensive" theory for exploiting an opponent's mistakes requires fundamentally new ideas, and stop there.

## Why Bluffing Is Necessary {#poker}

Section 19 applies this theory to poker. According to a footnote, von Neumann carried out this analysis between 1926 and 1928 and published it for the first time in this book.

### The Book's Poker

Because real poker cannot be solved directly, the authors simplify it drastically (Section 19.4).

- There are two players.
- Each receives one hand. Hands are ordered strictly by strength, and every strength is equally likely.
- Without knowing the other's bet, the two simultaneously choose either a "high bet" or a "low bet."
- If both choose the same bet, they compare hands and the stronger hand collects that amount from the other.
- If their bets differ, the player who bet low chooses whether to "fold" or "call." If they fold, hands are not compared and they pay the low bet. If they call, hands are compared for the high bet.

There is no drawing cards and no raising. Below, let's represent hand strength on a scale from 0 to 100 and, matching the diagram in the book, set the high bet to 3 points and the low bet to 1 point.

The good strategy for this game is uniquely determined (Sections 19.8–19.10).

- If your hand is in the top third (roughly 67 or higher), always bet high.
- If it is weaker, bet high 1 time in 4; the other 3 times bet low, and fold if your opponent bets high.
- Never use the play "bet low, then call if the opponent bets high."

Betting high 1 time in 4 with a weak hand—the book interprets this as what corresponds to bluffing in ordinary poker. In general, the higher the high bet is relative to the low bet, the lower the bluffing probability becomes.

### Why 1 Time in 4?

Look at it from the opponent's side. When you bet high, all the opponent sees is the fact that you bet high. Inside that high bet are genuinely strong hands (1/3 of all hands) and bluffs (1/4 of the remaining 2/3, or 1/6 of all hands), a ratio of 2 to 1.

Now consider whether an opponent who bet low should call. The best hand your opponent can hold in that position is one just shy of 67. That hand always beats a bluff and always loses to a genuinely strong hand. If they call, 1 time in 3 they win 3 points and 2 times in 3 they lose 3 points, for an average loss of 1 point. If they fold, they lose 1 point—exactly the same. With any weaker hand, they can also lose to some bluffs, so folding is better.

If you bluff more often than this, calling with medium hands becomes profitable for your opponent, and bluffing gets expensive. If you bluff too rarely, your opponent can rearrange which hands they bet high with and gain an edge—though as long as your opponent sticks to their good strategy, you do not lose right away.

The arithmetic on the bluffer's side balances as well. Suppose you bet high with the weakest possible hand. If your opponent also bet high (half the time), you lose 3 points; had you bet low and folded you would have lost 1 point, so that is 2 extra points lost. If your opponent bet low (the other half), your opponent folds and you win 1 point; had you bet low and compared hands you would have lost 1 point, so that is 2 points gained. Net difference: zero.

### Two Motives for Bluffing

The book distinguishes two motives for bluffing (Section 19.2). One is to make a weak hand look strong so the opponent folds. The other is to make a strong hand look like it "might be weak" so the opponent calls—because if everyone knows you only bet high when you are strong, opponents will stop calling your high bets and you will fail to get paid on your strong hands.

After inspecting the solution, the authors endorse the second motive (Section 19.10). Even if you get only the frequency of bluffing wrong, as long as your opponent continues playing the good strategy, you suffer no loss—for a hand that bluffs, betting high and betting low yield the same average result. The exact frequency is pinned down anyway because if it drifts off, your opponent gains room to shift their play and profit. In the book's phrasing, the importance of bluffing lies not in actual play against a good opponent, but as a defense against the possibility that the opponent deviates from the good strategy.

The book also shows how to respond to an opponent who deviates. Against someone who bluffs too much with hands of a certain strength, you bluff less with weaker hands and bluff more with stronger hands; against someone who bluffs too little, you do the reverse.

The author calculated an extreme case under the same rules: facing an opponent who bets high only on the top third and never bluffs at all. The most profitable counter-strategy was to always bet high on the bottom third of hands, bet low and fold to a high bet on hands from roughly 33 to 78, and bet high only above 78—yielding an average gain of about 0.15 points per hand. Because a non-bluffing opponent bets high less often, bluffing with weak hands pays better. And because their high bets are always genuine, even hands in the top third below 78 are better off folding. The direction—bluffing more with weak hands and betting high less with moderately strong ones—matches the response the book describes. Meanwhile, continuing to play the good strategy against the non-bluffer produced neither gain nor loss. Just as the book states, a good strategy does not automatically punish an opponent's mistakes; to punish them, you have to depart from the good strategy yourself.

### Moving First vs. Moving Second

The book also solves a sequential variant where the two players bet in turn (Sections 19.14–19.16). The first player chooses high or low; if low, hands are compared immediately; if high, the second player chooses whether to call or fold.

With a high bet of 3 points and a low bet of 1 point, the first player's good strategy is: always bet high with hands in the bottom ninth (roughly 11 or below) and in the top two-ninths (roughly 78 or above), and bet low in between. Once again, high bets consist of 2 genuine hands for every 1 bluff. One good strategy for the second player is to always fold the bottom ninth, always call the top two-ninths, and call 1 time in 3 with any hand in between. The first player's average gain is 1/9 of a point per hand, which the book reads as the value of holding the initiative by moving first.

In this variant, two kinds of bluffing separate cleanly: an "offensive bluff" by the first player with the weakest hands, and a "defensive bluff" by the second player calling occasionally with medium hands. Here, if the first player neglects to bluff, they lose immediately. In the original simultaneous game, the authors conclude, those two elements were mixed together.

### The Book's Poker and Actual Poker

The book makes no secret of how far this analysis sits from real poker (Section 19.11). Hands coming in finitely many discrete types rather than a continuum; more than two bet sizes; multiple alternating rounds of betting—putting all three in at once is described as unsolved. Results for adding them one at a time are reported. For example, with discrete hands, the bluffing probability fluctuates finely from hand to hand; yet playing only at the average probability incurs negligible loss, and the authors write that this fine structure is likely unknown terrain even to the most experienced players (Section 19.12). The restriction to two players is never lifted.

Later research bridged this gap computationally. In 2015, Bowling et al. reported that heads-up limit Texas hold'em had been essentially solved in a weak sense, using an improved version of counterfactual regret minimization (CFR), an algorithm developed long after the book. In 2019, Brown and Sandholm reported a program that outperformed elite human professionals in six-player no-limit Texas hold'em—though the abstract of the same paper notes that games with three or more players pose fundamental problems absent in two-player games. These are later works built on top of the book's two-person zero-sum foundation, not contents of the book itself.

Describing what modern poker calls "game-theoretically optimal" play in an MIT public lecture, Bill Chen—co-author of a treatise on poker theory—explained it as not necessarily the best way to play, not able to capture all of an opponent's mistakes, yet a way of playing that cannot be exploited. That is the same distinction made in Section 17.10 of the original book.

## Turning Wins and Losses into Numbers: Utility {#utility}

So far, the discussion has expressed outcomes as numbers and compared probabilistic outcomes by their averages. The book argues for the basis of this treatment in Section 3 and added an axiomatic derivation in an appendix starting with the second edition (1947).

### From Preferences to Numbers

In the economics of that era, the prevailing view was that all you can say about a person's preferences is an ordering such as "prefers A to B." The authors argued that if people can also compare probabilistic combinations—and if those preferences satisfy certain conditions—preferences become numerical.

To borrow an example from a footnote in the book: suppose someone prefers tea to coffee and coffee to milk. Ask them whether they prefer "coffee for sure" or "a 50-50 chance of tea or milk." If they choose coffee for sure, then for this person the gap between coffee and milk is larger than the gap between tea and coffee. By adjusting the probabilities away from 50-50 until you find the exact point of indifference, even the ratio between the two gaps is pinned down.

Being able to compare is not enough on its own. The authors list axioms that preferences must satisfy (Section 3.6): any two options can be compared; if A is preferred to B and B to C, then A is preferred to C; mixing even a little of a better outcome with a worse one is preferred to the worse one alone; no matter how good an outcome is, making its probability small enough makes its impact small; and a two-stage lottery is treated the same as a single-stage lottery with multiplied probabilities. Preferences satisfying these conditions can be assigned numbers so that the number for a probabilistic combination is the average of the numbers of its components.

### What This Number Means—and Does Not Mean

Watch the direction of this argument. The authors themselves write that they have virtually defined numerical utility as that thing for which the calculation of expectation is legitimate (Section 3.7). Within this framework, "people maximize expected utility" is less a discovery about human psychology than a consequence of how the numbers were constructed. The authors acknowledge that the thrill or fear of gambling itself cannot be represented inside this framework.

Numbers built this way have no fixed zero point and no fixed unit. The book invokes the history of the theory of heat; to rephrase in the author's words, it is like Celsius and Fahrenheit. Regardless of which scale you use, the statement "the temperature difference between today and yesterday is twice the difference between yesterday and the day before" holds identically. The statement "today is twice as hot as yesterday" breaks as soon as you switch scales. Utility is the same: ratios of differences have meaning; "twice as happy" does not.

Nor does this procedure say anything about comparing one person's utility with another's. The authors repeatedly emphasize that it deals only with the utility experienced by a single individual.

### Not the Same as Average Money

Utility is not identical to money. The appendix (Section A.3) uses an example inspired by Bernoulli. Consider a person whose utility of money depends on what multiple of their current wealth they hold. Suppose they have 1,000,000 yen and are offered a 50-50 bet to win 500,000 yen or lose 500,000 yen. In money terms, the average change is zero. Yet for this person, the pain of halving their wealth is balanced only by the joy of doubling it—1.5 times is not enough. For this person, the bet is unfavorable.

The authors' aim in citing this example is not to endorse Bernoulli's formula, but to show that using numerical utility does not mean weighting equal gains and losses of money equally.

### The Stronger Assumption in the Main Text

In the main body of the book, however, the authors are not nearly so cautious. In Section 2, they assume that participants want money, that money is infinitely divisible and freely transferable from person to person, and that it is identical in quantity to each person's satisfaction. They call this position "expedient." A footnote in the appendix admits that assuming utility is freely transferable between people forces utility to be proportional to money.

Both the zero-sum setup—where one player's gain is directly another's loss—and the "side payments within a coalition" we will see in the next section rest on this strong assumption. In real games, even when money or points sum to zero, their value to each participant need not sum to zero. That mismatch becomes concrete in the [mahjong section](#mahjong).

## With Three Players, Whom to Team Up With Becomes the Issue {#coalition}

In a two-person zero-sum game, there is no point in the two players talking to each other: one's gain is always the other's loss. With three players, things change. One player's choice can help one of the remaining players while hurting the other, creating room to choose whose interests to align with (Section 20).

### The Three-Person Majority Game

The book constructs a game that isolates this single element (Section 21). Each of three players, without knowing the others' choices, picks the number of one of the other two players. Two players who pick each other form a pair, each receiving 0.5, while the odd player out loses 1. If no two players pick each other, all three get 0.

All you can do in this game is find a partner. Because choices are simultaneous, two players who want to cooperate must agree outside the game before play begins. Nothing in the rules enforces that agreement. The authors explicitly acknowledge this point and proceed on the assumption that agreements made outside the game will be kept (Section 21.2).

The rules are completely symmetric across all three players. Yet once an agreement forms a pair, the outcome is asymmetric, and one player is left out. In a footnote, the book remarks that formal fairness in the rules does not guarantee that participants' behavior will be fair.

### Shares Are Not Decided by the Rules

Next, the book tweaks the rules slightly (Section 22.1). Suppose that only when Player 1 and Player 2 team up, 1 gets a little extra and 2 gets that much less. It looks as though 1 gains an advantage.

The authors' answer is that 1 gains nothing. From 2's perspective, teaming up with 3 yields 0.5. If 1 refuses to give up the extra cut, 2 teams up with 3—and 3 accepts—leaving 1 shut out and losing 1. The best 1 can do is hand the entire extra cut back to 2.

From this, the book draws a general conclusion: shares within a coalition are governed not by the wording of the rules, but by who else each player can team up with. That is why side payments occur inside coalitions.

Let's verify this with numbers. The formula comes from Section 22.2 of the book; the numbers are supplied by the author. Suppose 1 and 2 together can extract 6 from the third player, 1 and 3 can extract 4, and 2 and 3 can extract 2. The upper limits each player can insist on are 4 for 1, 2 for 2, and 0 for 3. Notice the accounts balance for every pairing: 4 + 2 = 6 for 1 and 2, 4 + 0 = 4 for 1 and 3, and 2 + 0 = 2 for 2 and 3.

Suppose 1 gets greedy and demands 5. If 2 teams up with 1, 2 is left with 1, and 3 gets −1. Yet 2 and 3 can team up by themselves and split 2—better than the total of 0 they get under 1's offer. So 2 and 3 pair up, and 1 is shut out, losing 2.

### Characteristic Function, Imputations, and Dominance

To handle larger numbers of players, the book packages this idea into one tool (Section 25). Imagine a group cooperating fully while everyone else turns against them. Since that is a two-person zero-sum game, it has a minimax value. Treating this value as the amount the group can guarantee even in the worst case, and listing it for every possible subset of players, yields the characteristic function. The numbers 6, 4, and 2 in the previous example are its values for two-player coalitions. The book sets out the view that everything that can be said about coalitions and shares follows from the characteristic function.

A list of each player's share is called an imputation—provided nobody gets less than they could guarantee alone, and in a zero-sum game the shares sum to zero (Section 30.1).

Imputations are compared using a relation called dominance. Imputation $x$ dominates imputation $y$ when there is some group of players every one of whom gets strictly more in $x$ than in $y$, and that group can actually secure its shares in $x$ on its own.

Let's check this in the majority game. Consider the imputation (0.5, 0.5, −1) where 1 and 2 pair up. Excluded Player 3 approaches 1 with "team up with me and I'll give you 0.6," producing (0.6, −1, 0.4). Player 1 prefers 0.6 to 0.5, and 3 prefers 0.4 to −1; together they can secure 1, so those shares are enforceable. Thus the second imputation dominates the first. But then excluded Player 2 approaches 3 with (−1, 0.5, 0.5), which dominates (0.6, −1, 0.4), because 2 prefers 0.5 to −1 and 3 prefers 0.5 to 0.4.

Dominance runs in circles like this. "If A beats B and B beats C, then A beats C" fails to hold. So searching for a single best imputation that beats all others turns up nothing. According to a footnote in the book, an imputation dominated by no other exists only in games where coalitions do not matter.

### A Solution Is a Set of Imputations

Accordingly, the book defines a solution not as one imputation, but as a set of imputations satisfying two conditions (Sections 4.5, 30.1):

- No imputation inside the set dominates any other imputation inside the set.
- Every imputation outside the set is dominated by at least one imputation inside the set.

In the majority game, the set of three imputations (0.5, 0.5, −1), (0.5, −1, 0.5), and (−1, 0.5, 0.5) satisfies both conditions. Comparing any two of the three, only one player gains, so neither dominates the other. An outside imputation like (0.6, −1, 0.4) is dominated by one of the three.

This solution does not predict which two players will team up. Nor does it say that individual imputations inside the set cannot be upset by outside ones: as we just saw, (0.5, 0.5, −1) inside the set is dominated by (0.6, −1, 0.4) outside it. Yet that (0.6, −1, 0.4) is in turn dominated by another imputation inside the set, (−1, 0.5, 0.5). Inside the set, members do not dominate each other; against any outside imputation, some member of the set can counter it. That is what the solution says, and why the answer is a set rather than a single imputation.

The book likens this set to an accepted "standard of behavior" in society: distributions conforming to the standard do not fight among themselves, and any distribution violating it is ruled out by some distribution that conforms to it. Together, the authors call these two properties the "inner stability" of the standard; today, the first condition is called internal stability and the second external stability.

### Solutions Are Not Unique

This definition had a consequence the authors themselves had not expected (Section 33). The majority game has other solutions: fix one player's share at a constant value and let the other two split the remainder however they like; the set of all such imputations also satisfies the solution conditions, for any fixed value at least −1 and less than 0.5.

The book interprets this as a state in which one player is discriminated against by the other two—shut out of bargaining, with their share imposed from outside—and concludes that multiple mutually incompatible stable orders can rest on the very same conditions. The authors write that they were not looking for this; it was a conclusion forced upon them by the rigor of the theory.

Whether a solution always exists is not proved in the book; they stop at noting that one was found in every case examined (Section 4.6). Later, in 1968, W. F. Lucas published an example of a game with no solution.

### Ideas Added Later

Many concepts taught in introductory cooperative game theory are absent from the book. The "core" (the set of imputations that no coalition can upset), the "Shapley value" (assigning a single share from each player's contributions), and Nash's non-cooperative game theory and cooperative bargaining theory were all born after the book, from the late 1940s into the 1950s. The preface to the third edition (1953) mentions Nash's 1951 paper only in passing as one subsequent development.

Harold Kuhn, writing the introduction to the 60th-anniversary edition, notes that these advances did not follow hints from von Neumann, ran counter to the theory he preferred, and mostly filled gaps in the book. Von Neumann and Morgenstern reportedly criticized Nash's non-cooperative theory on several occasions. That is why readers approaching the book from Nash equilibrium find themselves disoriented: for three or more players, the book is not looking for "a point where no single player has a reason to move alone," but for "a set of distributions that do not dominate one another and can counter any distribution outside."

## Lining Up Poker, Mahjong, and Stocks {#three}

Here is how far the book's theory reaches across three settings, organized by the author.

| | The Book's Simplified Poker | Real Poker | Mahjong | Stock Trading |
| --- | --- | --- | --- | --- |
| Number of players | 2 | 2 or more | 4 | Unspecified many |
| Opponents | Fixed | Fixed | Fixed | Unknown |
| Total | Zero-sum | Chips are zero-sum | Score sticks are zero-sum | Not necessarily zero-sum |
| What is hidden | Opponent's hand | Opponent's hand | Other players' hands and the wall | Who knows what |
| Objective | Points | Chips; placement in tournaments | Score sticks; standings also depend on placement | Varies by participant |
| Book's theory | Value and good strategy are determined | Same principle when two players | Two-person zero-sum value and solution do not carry over directly | Two-person zero-sum value and solution do not carry over directly |

Only the two columns on the left receive a direct answer in the form of a two-person zero-sum "value" and a mix securing it. For the two columns on the right, what the book offers is not an answer, but a way to frame the questions.

## Mahjong: Point Sticks and Placement Become Different Goals {#mahjong}

### Having Four Players

Mahjong is played by four players; the other players' hands and the wall are hidden, and chance enters through the initial deal and draws. In the book's terms, it is a four-person game of incomplete information. In general, it has no "value" like a two-person zero-sum game. You can still ask what level you can guarantee when the other three players make their harshest replies. Yet the two-person zero-sum conclusion—that both sides' guaranteed levels meet at a single value independent of how the opponent chooses to play—does not carry over as-is.

The book explains what changes with three or more players as follows (Section 24.2). In a two-person zero-sum game, two choices between which your opponent is indifferent are also indifferent to you, because their gain is your loss. With three or more players, a difference that hardly matters to one player can matter hugely to another.

Mahjong produces this situation constantly. Take a hypothetical example: two players have declared riichi, and a third player has given up on winning and is discarding safe tiles. When safe tiles run out, which riichi player the third player throws a dangerous tile toward may make little difference to that third player—yet for the two riichi players and the fourth player competing on score, it can decide the final standings. Your outcome changes based on the choice of someone who is not even competing with you. That cannot happen in a two-person zero-sum game.

### Score Sticks Are Zero-Sum, Standings Are Not

Exchanges of score sticks are zero-sum: if someone wins 8,000 points, the others lose a combined 8,000. Yet under most rulesets, final standings depend not only on score sticks, but also on placement.

Under M-League's official rules, players start with 25,000 points; at the end, 30,000 is subtracted from each score and placement bonuses are added (+50,000 for 1st, +10,000 for 2nd, −10,000 for 3rd, −30,000 for 4th), converting 1,000 points into 1 match point. In the official example, 2nd place with 35,800 scores +15.8 match points, while 1st place with 41,600 scores +61.6. A gap of 5,800 in score sticks becomes a gap of 45.8 match points—equivalent to 45,800 score-stick points.

In ranked play on the online mahjong platform Tenhou, rank points move solely by placement, not raw score. According to the official manual, in east-south games at the Phoenix tables, 1st earns +90, 2nd +45, and 3rd 0, while the penalty for 4th grows steeper with rank: −135 at 7-dan and −180 at 10-dan. If four 10-dan players sit down together, the four players' rank points sum to −45. Score sticks are zero-sum, yet rank points are not even zero-sum.

When that happens, even though everyone at the table is trading the same score sticks, each player is solving a different game. Consider a player in 2nd place by a narrow margin in the final hand. Under M-League rules, swapping one place moves 20 match points—20,000 points in score sticks—so a cheap 1,000-point win carries huge value. For a high-dan player on Tenhou, the penalty for 4th outweighs the reward for 1st.

As seen in the [section on utility](#utility), the book's theory begins by taking each player's payoff numbers as given. Naturally, good play differs between a player whose payoffs are proportional to score sticks and one whose payoffs are proportional to placement points. Which objective is right cannot be settled from inside the theory; deciding what to play for belongs to the player. How one relates to winning, losing, and rank itself was explored from a different angle in [an article on craving](/blog/craving-and-enough#mahjong).

### Overlapping Interests Are Not the Same as Teaming Up

In a game with three or more players, two players' interests can temporarily overlap. When a far-ahead 1st-place player keeps repeating as dealer, both 2nd and 3rd may want someone to win a quick hand and end that dealer turn. Moving to protect their own placement, their plays point in the same direction for a single hand. That happens inside the rules.

Coalitions in the book are something else. The book's coalitions assume players strike agreements outside the game beforehand, honor those agreements, and transfer shares among partners. The authors themselves noted that the mechanism enforcing agreements lies outside the rules of the game. In a mahjong match, pre-arranging outcomes or signaling is cheating. The book's coalition theory cannot be applied directly to a table whose rules forbid those assumptions.

What does carry over to mahjong is the observation that precedes coalition theory: among the four players, whose interests point in the same direction on this particular hand? That is determined by the point standings and each player's objective, and shifts from hand to hand. Even without an agreement, as long as each player plays according to their own objective, those directions can be read.

Nor do mahjong AIs compute minimax solutions. Suphx, published by Li et al. in 2020, used a much later method—deep reinforcement learning—and reportedly achieved a rating higher than 99.99% of ranked players on Tenhou. Rather than an application of the book's theory, it is an example of building strong play from experience in a multiplayer game where two-person zero-sum values and solutions do not apply directly.

## Stocks: Who Is Sitting Across the Table? {#stocks}

### Markets Inside the Book

Despite having "Economic Behavior" in its title, the book does not treat markets as two-person zero-sum games. The authors themselves write that the zero-sum restriction considerably weakens the link to economic problems (Section 56), because a zero-sum setup looks only at how to divide a pie, not how to grow it.

The simplest market the book examines consists of one seller and one buyer (Section 61). Suppose the seller values keeping a good at 900 yen, while the buyer values acquiring it at 1,100 yen (numbers supplied by the author). If a trade takes place, their combined total rises by 200 yen; trading at 1,000 yen leaves each better off by 100 yen. It is not zero-sum.

All the book's theory says here is that the price will fall between 900 yen and 1,100 yen. Where inside that interval it lands depends on factors left outside the model, such as bargaining style, so the theory leaves a range. The book's market theory is not built to produce answers of the form "buy at this price to make money."

### Where It Differs from a Poker Table

Stock trading is often compared to poker, yet viewed through the book's framework there are at least four differences.

First is the opponent. In poker, your opponents sit right in front of you competing under the same rules for the same chips. In exchange trading, you do not know who took the other side of your buy order: it might be someone drawing down retirement savings, a pension manager rebalancing back to a target weight, or a market maker earning the bid-ask spread. When the other party's objective differs from yours, one and the same trade can benefit both by their respective standards.

Second is the total. Long-term shareholders as a group collect the profits and dividends businesses generate; holding over time is not a zero-sum contest taking from someone else. By contrast, gains above the market average and shortfalls below it cancel out in dollar terms, and people who trade frequently pay commissions and bid-ask spreads on top. In a study of 66,465 households at a U.S. discount brokerage from 1991 to 1996, Barber and Odean (2000) found that the top 20% of households by turnover earned an annual return of 11.4% net of commissions and spreads, and the average household earned 16.4%, both trailing the market's 17.9%. Those results are for one firm's customers over that period; the authors note that overconfidence can help explain the high trading volume.

Third is information. In poker, the rules fix what is hidden: the opponent's cards, under identical conditions for both sides. In a market, you do not even know who knows what. When your order fills immediately, it also means someone else judged that price favorable to them. If the other side knows more than you, the mere fact that the trade went through can be bad news for you. This explanation is the author's, not from the book.

Fourth is time. The book repeatedly stresses that its theory is a static theory of a single play (Section 4.8). A market repeats without end, with participants entering and leaving and institutions changing.

### What Can Be Carried Over

Even so, parts of the book's way of thinking can be carried over into trading. What follows is the author's suggestion, not a method that guarantees profit.

One is the habit of thinking from the other side's best response. Minimax starts with the question: "What happens if others know how I act?" Suppose someone follows a rule of submitting a large market order at the exact same time on the same day every month. If the order is big enough to move the price by more than the cost of stepping ahead of it, other participants who know the rule have room to buy earlier and sell into that order. That is a hypothetical illustration of how a rigid way of executing can work against you.

A second is distinguishing utility from money. Even a bet with a positive average money return can be unfavorable for you if the stake is too large relative to your assets—that was the point of Bernoulli's example. A loss of 10,000 yen does not carry the same weight when it comes out of living expenses as when losing it leaves your daily life unchanged.

A third is separating guarantees from expectations. The minimax guarantee—"no worse than this value"—belongs to two-person games with a fixed opponent, a zero sum, and fixed lists of moves and payoffs. In markets, participants, available moves, and payoff tables are not given in that fixed form, so you cannot demand that kind of value from a market. And as the book notes, strategies that exploit others' mistakes require knowing the pattern of those mistakes—and put you in the position of being read yourself.

## Questions the Original Book Left Open {#open}

What the book laid out were two ways of posing questions. What can you guarantee regardless of how your opponent plays? And when coalitions compete, which sets of distributions satisfy the two conditions that members do not dominate one another and some member can counter any outside distribution? For the first, two-person zero-sum games received a complete answer. For the second, though a definition was given, neither whether a solution always exists nor which of several solutions will materialize was settled inside the book.

The authors also wrote down what they left untouched: an offensive theory for exploiting an opponent's mistakes; a dynamic theory covering change over time; preferences that allow options where neither can be called better; and explaining cooperation without assuming binding agreements. The Nash equilibrium and poker computations touched on in this article can be read as attempts to fill those blanks.

## References {#sources}

Summaries and translations of the book's contents above are the author's own, based on the English text of the third edition; section numbers are those of the original book.

**Original Book and Japanese Translations**

- John von Neumann and Oskar Morgenstern, *Theory of Games and Economic Behavior*, Princeton University Press. First edition 1944, second edition 1947 (adding the appendix on the axiomatic treatment of utility), third edition 1953. [Publisher's overview of the 60th-anniversary edition](https://press.princeton.edu/books/ebook/9781400829460/theory-of-games-and-economic-behavior-pdf)
- Japanese translation: *Games no Riron to Keizai Kōdō*, supervised by Hiroshi Ginbayashi, Kazumi Hashimoto, and Toshio Miyamoto, Tokyo Tosho, 5 vols., 1972–73; later [Chikuma Gakugei Bunko](https://www.chikumashobo.co.jp/product/9784480092113/), 3 vols., 2009
- Japanese translation: *Game Riron to Keizai Kōdō (60th-Anniversary Edition)*, translated by Shigeo Muto, Keiso Shobo, 2014
- Harold W. Kuhn, [Introduction](https://pup-assets.imgix.net/onix/images/9781400829460/9780691130613.pdf?fm=pdf) (Introduction to the 60th-anniversary edition, Princeton University Press, 2004)

**Subsequent Research**

- Michael Bowling, Neil Burch, Michael Johanson, Oskari Tammelin, ["Heads-up limit hold'em poker is solved"](https://doi.org/10.1126/science.1259433), *Science* 347, 2015
- Noam Brown and Tuomas Sandholm, ["Superhuman AI for multiplayer poker"](https://doi.org/10.1126/science.aay2400), *Science* 365, 2019
- Junjie Li et al., ["Suphx: Mastering Mahjong with Deep Reinforcement Learning"](https://arxiv.org/abs/2003.13590), 2020
- W. F. Lucas, ["A game with no solution"](https://doi.org/10.1090/S0002-9904-1968-11901-9), *Bulletin of the American Mathematical Society* 74, 1968
- Brad M. Barber and Terrance Odean, ["Trading Is Hazardous to Your Wealth"](https://doi.org/10.1111/0022-1082.00226), *The Journal of Finance* 55, 2000

**Mahjong Rules**

- [M-League Official Rules](https://m-league.jp/about/)
- [Tenhou Manual](https://tenhou.net/man/) (ranked match points)

## Reference Videos and Highlights {#videos}

Both are public university lectures using Nash equilibrium, a framework developed after the book. Within the scope of two-person zero-sum games, Nash equilibrium and the minimax solution coincide.

### Ben Polak — Mixed Strategies in Theory and Tennis (Yale University, 2007)

```youtube
unvJofv0wl8
9. Mixed strategies in theory and tennis
```

[Watch the original video on YouTube](https://www.youtube.com/watch?v=unvJofv0wl8)

This is Lecture 9 of Yale University's open course "Game Theory." An [official transcript](https://oyc.yale.edu/economics/econ-159/lecture-9) is available. The first half explains that the payoff of a mixed strategy is the weighted average of its components, and that if a mixed play is optimal against the opponent's strategy, every option used with positive probability must yield the same expected payoff—the same logic used to find the mix in the Holmes example that yields 40 against either choice. Past the 22-minute mark, this connects to the definition of Nash equilibrium. Past 27 minutes, probabilities are worked out using a tennis example of passing a net-rushing opponent left or right; the numbers are made up for the lecture.

### Bill Chen — Game Theory (MIT, 2015)

```youtube
MnbQjpejZt4
Game Theory
```

[Watch the original video on YouTube](https://www.youtube.com/watch?v=MnbQjpejZt4)

This is a guest lecture in MIT's open course "Poker Theory and Analytics," with a transcript on the [course page](https://ocw.mit.edu/courses/15-s50-poker-theory-and-analytics-january-iap-2015/resources/game-theory/). The first half explains the distinction that equilibrium play is not necessarily the best play, but rather play that cannot be exploited. Next, in a small game where you look at one card and decide whether to bet, the 2-to-1 ratio of genuine hands to bluffs is derived from the opponent's gain or loss when calling; though the bet sizes differ, the reasoning has the same shape as the book's poker. The second half explains the algorithm that solved heads-up limit hold'em. Near the end, it also touches on the fact that in games with three or more players, computation is not guaranteed to converge to an equilibrium, and multiple equilibria can exist.
