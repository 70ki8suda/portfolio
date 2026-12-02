---
translationOf: "randomness-strategy-and-tarot"
sourceHash: "273b4e58c6c07043d6cfcd709ee52bb96343a0fed6301f895d4f7d6f560c45a8"
title: "What Does It Mean to Put Randomness into Strategy? Game Theory, Search Algorithms, and Using Tarot in Decision-Making"
description: "Is introducing chance when indecisive simply a careless abdication of judgment? Tracing mixed strategies in game theory, explore–exploit, simulated annealing, coin-toss experiments, and aleatory creative techniques, this post lays out the conditions and concrete examples for using tarot not as a predictive oracle, but as a mirror to unsettle thinking in decision-making."
---

When people think of rational decision-making, they normally picture gathering information, weighing pros and cons, and narrowing options down to the single best choice. Handing judgment over to chance—a die, a coin, or a deck of cards—looks like a defeatist refusal to think.

Yet when you look across game theory, computer science, economics, and creative practice in turn, situations repeatedly appear where rigid step-by-step rules hit a dead end and deliberately building in randomness makes more sense. Can tarot cards—with richer imagery and layouts than a two-sided coin—be placed before a decision, not as fortune-telling to predict the future, but as an instrument for shaking up one's assumptions and observing one's own reactions? After checking how randomness works and the scope of empirical evidence across each field, I will lay out the boundaries and concrete examples for using tarot.

## Table of Contents

- [Randomness to Avoid Being Read: Mixed Strategies in Game Theory](#mixed-strategy)
- [Randomness to Escape Local Optima: Explore–Exploit and Simulated Annealing](#exploration)
- [Breaking Habits and Status Quo Bias: An Anthropological Hypothesis, Creative Methods, and Coin-Toss Experiments](#breaking-habits)
- [Why Tarot Instead of a Coin?](#why-tarot)
- [Boundaries of Evidence and Pitfalls: Divination, the Barnum Effect, and Shifting Blame](#boundaries)
- [Designing a Practice for Life Decisions](#practice)
- [Sources](#sources)
- [Reference Videos and Highlights](#videos)

## Randomness to Avoid Being Read: Mixed Strategies in Game Theory {#mixed-strategy}

The clearest case where randomness is not a compromise but part of an optimal strategy is a mixed strategy in game theory. In *Theory of Games and Economic Behavior* (1944), John von Neumann and Oskar Morgenstern showed that in two-player zero-sum games—where one player's gain equals the other's loss—fixing on a single move can allow an opponent to read you and exploit it. The detailed procedure, including numerical examples, is covered in [the post on *Theory of Games and Economic Behavior*](/knowdes/game-theory-economic-behavior).

A mixed strategy does not mean scattering choices haphazardly. What probability to assign to each option is determined by the payoff matrix. As economist Ben Polak explains using tennis in an open Yale lecture, because the expected payoff of a mixed strategy is the weighted average of the payoffs of its component pure strategies, when a mixture is a best response to the opponent's strategy, every option played with positive probability yields the same expected payoff. Even if the opponent knows your probability distribution, calibrating the mix so that no response changes their average gain or loss makes your play unexploitable even when seen through.

This structure does not stay on paper. Economist Ignacio Palacios-Huerta (2003) analyzed professional soccer penalty kicks and reported that kickers' and goalkeepers' choices closely match the predictions of minimax mixed strategies. In an environment where an opponent reads your habits and anticipates your next move, refusing to lock in your own next action—even to yourself—becomes a rational defense.

Still, this logic cannot be carried straight into life decisions. Most choices about careers, moving, relationships, or study are not two-player zero-sum games against a single adversary trying to outsmart you. Even so, randomness still matters—because there are situations where the obstacle is not an opponent, but the narrowness of your own search or fixation on past successes.

## Randomness to Escape Local Optima: Explore–Exploit and Simulated Annealing {#exploration}

The problem of what to choose in an environment with unfamiliar options is framed in computer science and cognitive science as the "explore / exploit" trade-off. Repeatedly choosing an option you already know is decent is exploitation; trying a new option that might miss in order to gather information is exploration.

Jonathan D. Cohen, Samuel M. McClure, and Angela J. Yu (2007) note that from choosing ice cream flavors to picking research topics or marriage partners, humans and animals constantly face the choice between staying with a "known, reasonably good option" and stepping toward an "uncertain option that might turn out even better." In a changing world, sticking only to an answer found once can quietly cause you to miss better alternatives elsewhere.

In computer science, probabilistic search has long been used to tackle this problem. William R. Thompson (1933) proposed a method of allocating trials probabilistically according to uncertainty about which option is superior (later known as Thompson sampling). In their book *Algorithms to Live By* (2016) and in a public talk at Google, Brian Christian and Tom Griffiths point out that this exact trade-off shows up in everyday choices: your favorite restaurant versus a new spot, a favorite album versus the radio, spending time with close family and friends versus having lunch with a colleague you just met. They add that the key to setting the ratio between exploration and exploitation is the time remaining: if you have just moved to a city, it makes sense to try new restaurants widely (explore), whereas if you are about to leave, it makes more sense to return to your favorites (exploit).

Another mechanism that helps make sense of stagnation in life is "Simulated Annealing," published in *Science* by Scott Kirkpatrick, C. D. Gelatt Jr., and Mario P. Vecchi (1983).

A procedure that moves only in directions guaranteed to improve the immediate next step (hill climbing) stops the moment it reaches the top of a small hill (a local optimum). Crossing over to a taller mountain requires descending into a valley first and temporarily making the state worse. Borrowing an analogy from the physics of annealing—heating metal to a high temperature and cooling it slowly—simulated annealing probabilistically accepts even temporarily worse moves early in the search (when the "temperature" is high). As time passes, the temperature is lowered, reducing random jumps in later stages so the search settles into a stable solution.

This is a mechanism inside a combinatorial optimization algorithm; it does not mean a human life has a mathematically defined optimal solution. Even so, the idea of "temperature" in simulated annealing offers a clear map for understanding both how optimizing endlessly around small wins can trap you out of other trajectories, and why injecting temporary turbulence early on—or when stuck—can make sense.

## Breaking Habits and Status Quo Bias: An Anthropological Hypothesis, Creative Methods, and Coin-Toss Experiments {#breaking-habits}

Viewing randomness as an external device for breaking one's own habits and status quo also emerges from three distinct fields: anthropology, the arts, and empirical economics.

### An Anthropological Hypothesis: Naskapi Scapulamancy

Sociologist Omar Khayyam Moore (1957) examined a ritual among the Naskapi (Innu) people of Canada's Labrador Peninsula, who held caribou shoulder blades over fire and read the cracks and scorch marks (scapulamancy) to decide which direction to hunt. Moore proposed the hypothesis that this ritual functioned as a randomization device that broke human habits. People unconsciously drift back to places where they succeeded in the past, whereas interposing an uncontrollable external cue like cracks in bone could prevent over-focusing on the same hunting grounds.

However, this explanation has not been accepted as an established ethnographic fact. Later, Lothar Georg Vollweiler and Alison B. Sanchez (1983) argued in *Ethnology* that Moore's functionalist model lacked empirical backing regarding how literally hunters actually randomized their routes. Moore's paper is therefore best read not as proof of how divination worked in practice, but as an early articulation of the theoretical model that introducing external chance can disrupt habitual bias from the outside.

### Creative Practice: The *I Ching* and *Oblique Strategies*

Twentieth-century artists deliberately brought chance into their work to gain distance from repeating their own preferences. Beginning with his 1951 piano piece *Music of Changes*, composer John Cage adopted chance operations using the Chinese *I Ching*, separating decisions about pitch, duration, dynamics, and silence from his own tastes and memory (as discussed in his book *Silence*, 1961).

The card deck *Oblique Strategies* (subtitled *Over One Hundred Worthwhile Dilemmas*), created in 1975 by musician Brian Eno and painter Peter Schmidt, is a more down-to-earth device for breaking creative deadlocks. As Eno himself recounted in a BBC Click interview, the starting point came during his Roxy Music days: working in the studio on a tight budget and under heavy pressure, he noticed that panic pushed observation aside, causing him to forget good ideas and fall back into the same ruts.

The very first line Eno jotted down was *"Honour thy error as a hidden intention."*—a reminder to himself that when listening back to live recordings, mistakes often turn out to be the most interesting part, yet in the rush of working you immediately discard them. He added a dozen or so more lines to make a list, but as Eno put it, "the list didn't work." Looking down a list, people pick the item most convenient to them—meaning whichever item lets them keep doing what they were already doing. That is why Eno turned them into cards to be drawn at random, one at a time.

The deck includes lines such as:

- *"Work at a different speed."*
- *"What would your closest friend do?"*

Of the latter card, Eno explained that the instant you play something you made to a friend, you start hearing it through their ears rather than your own, abruptly unlocking a more critical perspective from a different angle. Because choosing from a list lets existing habits win, turning the prompts into cards aims to insert a single constraint or viewpoint by chance and shift the assumptions behind your thinking.

### Empirical Economics: Coin Tosses and Status Quo Bias

What actually happens when chance is introduced into major life choices? University of Chicago economist Steven D. Levitt recruited people online who were agonizing over tough decisions—such as "Should I quit my job?", "Should I break up with my partner?", or "Should I go back to school?"—and conducted a large-scale field experiment using a virtual coin toss to assign "make a change (heads)" or "maintain the status quo (tails)" (NBER Working Paper 22487, 2016; published in *The Review of Economic Studies*, 2021).

According to the NBER working paper (2016), the analysis covered 22,511 valid coin tosses. Among important questions, the single largest category was "Should I quit my job?" (2,186 tosses), with 13,935 follow-up responses collected at two months and 8,159 at six months. Happiness was self-reported on a 1–10 scale and supplemented by verification surveys sent to third parties such as friends and family.

At two months, roughly 63 percent of respondents acted in line with the coin's recommendation, and participants who landed heads (change) were 26 percentage points more likely to make a change than those who landed tails (status quo). (Restricted to "important decisions," compliance dropped to 56.10 percent at two months and 55.82 percent at six months, still above the 50 percent baseline of chance.)

Using the coin-toss outcome as an instrumental variable (2SLS) to estimate the causal effect of actually making a change prompted by the coin, no statistically significant difference appeared at two months. By six months, however, making a change was estimated to produce a statistically significant increase of 0.476 points across all questions on the 1–10 happiness scale (standard error 0.214). Moreover, the effect was concentrated in "important decisions": restricted to important questions, the six-month 2SLS coefficient reached 2.153 points (standard error 0.652, roughly one standard deviation in Levitt's description), whereas "less important decisions" such as dyeing one's hair showed no significant difference at either two or six months.

Levitt's own caveats are essential here. The experiment does not measure an effect across the general population; it estimates a local average treatment effect (LATE) among "marginal decision makers" who were already hovering so close to the edge of uncertainty that they went to a website to flip a coin. Participants are a self-selected, non-representative group, alongside attrition in follow-ups and the limits of self-reported happiness metrics. The finding is not that "anyone who lets a coin decide job changes or divorces will be happier." What can be said is that when people are already agonizing over a major change, status quo bias tends to make them overly cautious, and a small nudge from chance can serve as the trigger that breaks the deadlock.

Furthermore, Danish poet and scientist Piet Hein captured another effect of flipping a coin in his short poem "A Psychological Tip" in *Grooks* (1966). You do not flip a coin to leave the decision passively to chance; rather, the moment the coin spins in the air, you suddenly realize which side you are truly hoping for. Before functioning as a tool that dictates a conclusion, chance serves to bring into the open the real inclination hidden beneath rationalizations.

## Why Tarot Instead of a Coin? {#why-tarot}

If all you need is chance, a coin, a die, or *Oblique Strategies* might seem enough. Let's look at what changes when you bring in tarot, from both a historical and structural perspective.

### What Tarot Actually Is

What I mean by tarot here is the widely circulated 78-card deck typified by the Rider-Waite-Smith edition, published in 1909 under Arthur Edward Waite's direction with illustrations by Pamela Colman Smith.

First, a common misconception about tarot needs to be cleared away. Tarot is not an esoteric book of ancient Egyptian wisdom. As philosopher Michael Dummett traced meticulously from historical records in *The Game of Tarot* (1980), tarot originated in fifteenth-century northern Italy as a card game for the nobility—a trick-taking game known as *carte da trionfi* or *tarocchi*. Among the earliest surviving examples are portions of the Visconti-Sforza deck made in Milan around 1450 (including MS M.630 at the Morgan Library).

Tarot became linked with divination and occultism only in late eighteenth-century France. Antoine Court de Gébelin proposed an ancient Egyptian origin in his 1781 work *Le Monde Primitif*, and Etteilla subsequently popularized a system for fortune-telling. Later, the Rider-Waite-Smith deck became today's standard by illustrating concrete scenes with figures and landscapes across all 78 cards—the 22 Major Arcana and the 56 Minor Arcana across four suits, including the numbered pip cards.

### Structural Differences Among Coins, Word Cards, and Tarot

Lined up as chance devices for aiding decisions, a coin, *Oblique Strategies*, and a 78-card tarot deck differ clearly in how their inputs and outputs are structured.

| Device | Required input | Output | Main role in decision-making |
| --- | --- | --- | --- |
| Coin / die | Options (A or B) must already be narrowed down in advance | Binary choice or number (1 to a few bits) | Maintaining equilibrium, breaking ties between evenly matched options, revealing true preference mid-toss |
| *Oblique Strategies* | Creative or problem-solving deadlock | Around 100+ short verbal prompts | Shifting work procedures or constraints sideways to prompt a new attempt |
| Tarot (78 cards) | Works even for vague indecision before options are fixed | 78 visual symbols depicting figures, actions, contrasts, and turns, plus layout (spread) structure | Putting pre-verbal unease into words and surfacing overlooked perspectives or emotional reactions |

A coin can only be used after you have already framed the choice as "Option A or Option B." Yet much of life's indecision stalls precisely because that binary framing is too narrow, or because you have not yet put into words what you are actually afraid of.

Tarot functions distinctly at this stage—*before* options are even designed. There are two reasons why.

The first is polysemous visual imagery. Across the 78 cards, recurring human experiences—departure, stagnation, attachment, letting go, conflict, collaboration, isolation, overload—are rendered through specific postures and compositions. Because they are pictures rather than imperatives, seeing a card leaves room the instant you look at it to associate: "Which part of my current situation does this snag on?" Researcher in education and semiotics Inna Semetsky (2006), in a theoretical study, analyzes tarot reading not as prophecy, but as a projective technique of self-reflection in which one projects one's inner state onto visual symbols.

The second is the framework of a spread (layout). For instance, if you assign positions in a three-card draw beforehand—"the assumption I am currently relying on," "an easily overlooked constraint or fear," and "a move from another angle"—then drawing three cards at random creates a procedure that forces you to inspect viewpoints you normally avoid. Just as Eno switched from a list to cards, because you do not choose them yourself, questions inconvenient to your present self still land on the table.

### A Hypothetical Example: A Three-Card Draw for Six Months of Career Indecision

Let's walk through the procedure step by step using actual cards. What follows is a **hypothetical example** to illustrate the mechanism.

Suppose an office worker has spent six months wavering over whether to stay at their current job or move to another one. Before drawing any cards, they first write down just three lines on paper about their current situation:

- Default option currently leaning toward: Stay at the current job for now
- Reason for wavering: Compensation is stable, yet a sense of growth feels thin; at the same time, criteria for a new role are not fully pinned down
- Thing most wanted to avoid: Switching impulsively and regretting it

Next, they assign meanings to three positions—"Card 1: Current assumption," "Card 2: Easily overlooked constraint or fear," "Card 3: Untried angle"—and draw three cards at random from the 78-card Rider-Waite-Smith deck.

- **Card 1 (Current assumption): Two of Swords** — A blindfolded figure sits on a stone bench, holding two crossed swords balanced evenly across both shoulders. Behind them lie calm water, distant rocky islands, and a crescent moon in the sky. Looking at this scene, the person realizes: "I thought I was maintaining balance by refusing to decide until every condition lined up, but maybe I'm really just putting on a blindfold and refusing to look outward."
- **Card 2 (Easily overlooked fear): Eight of Cups** — Seen from behind, a figure in a red cloak walks with a staff up a mountain path, turning their back on eight neatly stacked cups. What you observe here is not a guidebook's lucky or unlucky omen, but your own immediate reaction to the picture. Does a strong resistance surge up—"I don't want to let go of the reputation and stability I've built"—or does relief come first—"I've done enough here and want to leave"? If strong relief surfaces first, for instance, it reveals that while outwardly claiming "criteria aren't pinned down yet," inwardly they are already leaning toward leaving the current setting.
- **Card 3 (Untried angle): Three of Pentacles** — Inside a building, a stonemason standing on a bench carves an arch with mallet and chisel while a monk holding a blueprint and another figure look up and confer below. From this composition, the person reframes their situation: "I've been trying to decide whether to stay or quit entirely inside my own head, skipping the step of laying out the blueprints and checking with people outside."

The conclusion here is not "Eight of Cups came up, so hand in your resignation." Just as in Piet Hein's poem, the crucial information lies not on the back of the card, but in your own reaction and the shaking of your assumptions when confronted with unexpected imagery. The next step the person chooses is a small, reversible test: "Reach out to an acquaintance in the industry I was considering and see how my experience is actually valued outside."

Note that if a different person drew the exact same three cards, completely different associations would emerge. Someone who finds deep fulfillment in their current job might look at the Eight of Cups, feel sharp pushback—"I have no intention of walking away yet"—and turn their attention instead to unfinished challenges right where they are. The image does not dictate the answer; the difference in reaction itself is the clue.

## Boundaries of Evidence and Pitfalls: Divination, the Barnum Effect, and Shifting Blame {#boundaries}

The more sympathetically we trace the possibilities of randomness and tarot, the more clearly we need to draw lines around the evidence. Three boundaries must be kept distinct.

### 1. Evidence from Other Fields Does Not Prove Tarot Works

Mixed strategies in game theory, multi-armed bandits, simulated annealing, and Levitt's coin-toss experiment each demonstrate mathematical properties or empirical effects within tightly defined problem setups. Lining them up does not scientifically prove that "drawing tarot cards improves life decision outcomes." Nor is there any basis for claiming that tarot predicts the future or hits upon external facts unknown to the reader. Using tarot in decision-making must be positioned strictly as a secular, practical technique for self-observation and disrupting perspective.

### 2. The Forer Effect (Barnum Effect) and Confirmation Bias

Psychologist Bertram R. Forer (1949) gave 39 psychology students a personality test, then handed every student the exact same generic personality sketch compiled from astrology books and similar sources, telling each it was their personalized result, and asked them to rate its accuracy from 0 to 5. The average rating came out remarkably high, at 4.26.

This tendency to feel that vague descriptions applicable to almost anyone specifically describe oneself is called the Forer effect (or Barnum effect). Because tarot symbols are inherently polysemous and easily linked to broad situations, combining them with confirmation bias makes it easy to fall into the illusion that whatever card appears is "uncannily accurate."

That property becomes a trap when tarot is believed as an oracle delivering truth from outside. Conversely, if you remain aware that "it is my own mind supplying the meaning, not the card," it can be turned inside out into a clue for observing which parts provoked a strong reaction in you. Still, discipline is indispensable so you never confuse "this resonated" with "reality will unfold this way."

### 3. Domains That Must Not Be Handed Over to Chance or Cards

Not every judgment should have chance mixed into it. Randomization and card associations must not be used as decision criteria in situations like these:

- Decisions requiring fact-checking or specialist verification, such as medical, legal, safety, contractual, or financial matters
- Irreversible wagers carrying large losses or irreparable harm
- Decisions affecting the lives or rights of non-consenting others
- Excuses that offload responsibility for your own choice onto "the card came up that way"

Chance does not replace checking facts or taking responsibility; it remains merely an aid beforehand to widen one's field of view.

## Designing a Practice for Life Decisions {#practice}

From here on, what follows is my own practical proposal grounded in the mechanisms and boundaries above. To weave a 78-card tarot deck or randomness safely into everyday judgment, framing the practice with the following four rules makes it easier to handle.

**1. Separate "temperature" by domain, like simulated annealing**
In exploratory domains where choices are reversible and the cost of failure is small—the next book to read, a small side-project experiment, how to spend a weekend, a conversation with someone new, an angle for creative work—keep the "temperature" relatively high and actively introduce fluctuations through chance. Conversely, for decisions hard to undo, such as large debt, health, or long-term contracts, lower the temperature and prioritize verifying facts, numbers, and stakeholders.

**2. Do not confuse "delegating a decision" with "disrupting perspective"**
Preventing decision fatigue on trivial choices, or tipping the scale on a genuinely 50–50 binary after thorough research, is the job of a coin. Tarot, by contrast, is used not as a substitute for deciding, but to widen your view before you decide. Never create any obligation to follow the direction a card suggests.

**3. Write down your current default and sticking points before drawing**
To keep confirmation bias from rewriting your memory, jot down three lines before pulling a card. Putting "the option I am currently leaning toward," "why I am wavering," and "what I most want to avoid" onto paper first lets you compare calmly afterward how your perception shifted after seeing the cards.

**4. Write down your own reaction and next verification step, not card meanings**
Once you draw one or three cards from the deck (for example: overlooked assumption / current constraint / untried angle), instead of accepting a guidebook's fortune wholesale, write down only these three things:

- What emotion surfaced first the moment you saw the picture? (relief, irritation, pushback, curiosity)
- Which unspoken assumption of yours did that card rattle?
- Rather than leaving it as a mental association, what small next step can you verify in reality?

Putting randomness into strategy means shaking from the outside a frame of thought that easily closes in on itself when left solely to your predictions and habits—and then bringing the unease or hypotheses surfaced there back to real-world testing and your own responsibility. Distinct from both the simplicity of a coin and the short verbal cues of *Oblique Strategies*, a 78-card tarot deck with concrete figures and compositions functions as a tool for mirroring your assumptions and emotional reactions at the stage before options have even taken shape in words.

## Sources {#sources}

**Game theory, search algorithms, and optimization**

- John von Neumann and Oskar Morgenstern, *Theory of Games and Economic Behavior*, Princeton University Press, 1944 (3rd ed., 1953). For explanations of mixed strategies and minimax, see [the post on *Theory of Games and Economic Behavior*](/knowdes/game-theory-economic-behavior)
- Ignacio Palacios-Huerta, ["Professionals Play Minimax"](https://doi.org/10.1111/1467-937X.00249), *The Review of Economic Studies* 70(2): 395–415, 2003
- W. R. Thompson, ["On the Likelihood that One Unknown Probability Exceeds Another in View of the Evidence of Two Samples"](https://doi.org/10.1093/biomet/25.3-4.285), *Biometrika* 25(3–4): 285–294, 1933
- Jonathan D. Cohen, Samuel M. McClure, and Angela J. Yu, ["Should I stay or should I go? How the human brain manages the trade-off between exploitation and exploration"](https://doi.org/10.1098/rstb.2007.2098), *Philosophical Transactions of the Royal Society B: Biological Sciences* 362(1481): 933–942, 2007
- S. Kirkpatrick, C. D. Gelatt Jr., and M. P. Vecchi, ["Optimization by Simulated Annealing"](https://doi.org/10.1126/science.220.4598.671), *Science* 220(4598): 671–680, 1983
- Brian Christian and Tom Griffiths, *Algorithms to Live By: The Computer Science of Human Decisions*, Henry Holt, 2016

**Anthropology, creative methods, and coin-toss experiments**

- Omar Khayyam Moore, ["Divination—A New Perspective"](https://doi.org/10.1525/aa.1957.59.1.02a00060), *American Anthropologist* 59(1): 69–74, 1957
- Lothar Georg Vollweiler and Alison B. Sanchez, ["Divination: 'Adaptive' from Whose Perspective?"](https://doi.org/10.2307/3773462), *Ethnology* 22(3): 193–210, 1983
- John Cage, *Silence: Lectures and Writings*, Wesleyan University Press, 1961 (*Music of Changes* dates from 1951)
- Brian Eno and Peter Schmidt, *Oblique Strategies: Over One Hundred Worthwhile Dilemmas*, 1975
- Steven D. Levitt, ["Heads or Tails: The Impact of a Coin Toss on Major Life Decisions and Subsequent Happiness"](https://www.nber.org/papers/w22487), NBER Working Paper No. 22487, 2016; published version in [*The Review of Economic Studies* 88(1): 378–405](https://doi.org/10.1093/restud/rdaa016), 2021 (sample sizes, follow-up counts, and 2SLS estimates in the text are based on NBER WP 22487)
- Piet Hein, "A Psychological Tip", *Grooks*, 1966

**Tarot history, iconography, and psychology**

- Michael Dummett, *The Game of Tarot: From Ferrara to Salt Lake City*, Duckworth, 1980
- The Morgan Library & Museum, [Visconti-Sforza Tarot (MS M.630, ca. 1450)](https://ica.themorgan.org/manuscript/beam/181534)
- Arthur Edward Waite, *The Pictorial Key to the Tarot*, William Rider & Son, 1910 (companion volume to the Rider-Waite-Smith deck published in 1909)
- Inna Semetsky, ["Tarot as a projective technique"](https://doi.org/10.1002/shi.252), *Spirituality and Health International* 7(4): 187–197, 2006
- Bertram R. Forer, ["The fallacy of personal validation: a classroom demonstration of gullibility"](https://doi.org/10.1037/h0059240), *The Journal of Abnormal and Social Psychology* 44(1): 118–123, 1949

## Reference Videos and Highlights {#videos}

### Brian Eno — How To Beat Creative Block (BBC Click)

```youtube
tURRSJ-q4bg
Brian Eno: How To Beat Creative Block - BBC Click
```

[Watch original video on YouTube](https://www.youtube.com/watch?v=tURRSJ-q4bg)

A short interview in which Brian Eno himself talks about how *Oblique Strategies* came about. Around 1:52, he explains how during his Roxy Music days, working under a tight budget and pressure caused him to forget good ideas and fall into the same ruts, leading him to write the first card, *"Honour thy error as a hidden intention."* Around 3:04, he explains why he switched from a list—where you end up picking whatever item suits you—to drawing cards, and around 3:22, he describes *"What would your closest friend do?"* as a device for stepping outside your own head and hearing with someone else's ears.

### Brian Christian & Tom Griffiths — Algorithms to Live By (Talks at Google)

```youtube
OwKj-wgXteo
Algorithms to Live By | Brian Christian & Tom Griffiths | Talks at Google
```

[Watch original video on YouTube](https://www.youtube.com/watch?v=OwKj-wgXteo)

A public talk by the two authors of *Algorithms to Live By*. Around the 23-minute mark, they take up the explore–exploit trade-off, explaining how the same structure appears in everyday choices such as a favorite restaurant versus a new one, a familiar album versus the radio, or spending time with close family and friends versus having lunch with a new colleague.

### Ben Polak — Mixed Strategies in Theory and Tennis (Yale University)

[Yale Open Courses Econ 159, Lecture 9 (with official transcript)](https://oyc.yale.edu/economics/econ-159/lecture-9)

A lecture explaining through tennis examples that the expected payoff of a mixed strategy is a weighted average of its pure strategies, and therefore that when a mixed strategy is a best response, every move played yields the same expected payoff.
