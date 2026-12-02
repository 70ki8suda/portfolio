---
translationOf: "organizing-intelligence-ai-economy"
sourceHash: "05941b9de86e4e9e17f189c8f63bfd2657ab1212f74a265ab25d3eb4e2bb2a4e"
title: "Why the Economy Does Not Change Immediately Even as AI Gets Smarter — A Model of \"Competence\" and \"Coordination\" from DeepMind Researchers"
description: "In October 2026, Google DeepMind's Alex Imas, Andrew Koh, and Shane Legg published the paper \"Organizing Intelligence\" and an accompanying essay examining when advances in AI will transform the economy. Placing the firm rather than the individual AI as the unit of analysis, their theoretical model separates the competence to perform tasks from the coordination needed to work with teammates. Following the paper's numerical examples, this article explains how firm size, employment, wages, and prices are modeled to move, which assumptions those results depend on, and what remains unverified."
---

Every few months, AI becomes able to handle tasks that until recently were considered difficult. It answers more accurately than experts, writes production software, and tackles unsolved problems in mathematics. Yet most people still commute to much the same workplaces as before, and both firm headcounts and economy-wide productivity statistics appear barely to have moved. Google DeepMind economists Alex Imas and Andrew Koh, together with co-founder Shane Legg, begin their October 2026 essay "The Economics of Intelligence" from this mismatch.

In their paper "Organizing Intelligence," released the same month, the three authors offer one explanation for this discrepancy: what transforms the economy is not the smarts of a single AI, but whether AIs can work together effectively as an organization.

The paper is a theoretical model built out of mathematical equations, and the authors repeatedly caution that what it presents are scenarios derived from assumptions rather than forecasts of the actual economy. The paper also carries a disclaimer noting that the views expressed are those of the authors and do not represent the views or business outlook of their organization.

## Table of Contents

- [Take the Firm, Not the Individual AI, as the Unit](#unit)
- [Human Capabilities Are Uneven, and Organizations Fill the Gaps](#mosaic)
- [Two Ways AI Differs from People](#difference)
- [Competence Sets the Level; Coordination Sets the Scale](#scale)
- [How Firms and Wages Change Across Four Regimes](#regimes)
- [Two Ways Jobs Disappear](#displacement)
- [Two Effects Moving Wages](#wages)
- [Which Regime Is Today's Economy In?](#evidence)
- [What Happens When Machines Can Make Everything?](#relational)
- [What Should We Measure?](#measurement)
- [What This Model Does Not Answer](#limits)
- [Policy Essays from the Same Group](#policy)
- [References](#sources)

## Take the Firm, Not the Individual AI, as the Unit {#unit}

AI performance is usually measured by having a single AI solve a task. Benchmarks compare it against human experts on the same task to see which comes out ahead.

The authors argue that if we want to understand economic impact, this way of measuring mistakes the object of analysis. What produces and sells goods and services is not an isolated individual, but a firm; firms compete with one another, and supply and demand determine which ones survive. Workers do not enter the market alone, either—they work as members of teams composed of people with different strengths.

Accordingly, the paper constructs a mathematical model of an economy in which both humans and AIs enter firms as "workers," and firms compete against each other. For the definition of intelligence, it uses "the ability to achieve goals," proposed by Legg with Marcus Hutter in 2007. The question is: as AI capabilities rise, what kinds of firms survive, where are humans employed, and how much are they paid?

## Human Capabilities Are Uneven, and Organizations Fill the Gaps {#mosaic}

A worker in the model possesses multiple capabilities: several task-performing competencies (such as coding and writing), and one capacity for coordination—the ability to work well with other workers. Coordination encompasses things like understanding shared conventions, low communication overhead, and small misalignment of incentives.

The paper illustrates how this works with a numerical example of a small economy. There are 14 humans in the example.

| Role | Coding | Writing | Coordination | Headcount |
| --- | --- | --- | --- | --- |
| Coder | 9 | 1 | 0.75 | 6 |
| Writer | 1 | 9 | 0.75 | 6 |
| Coordinator | 1 | 1 | 0.97 | 2 |

A firm's competence is calculated from the average competence of its members. The aggregation used here is the harmonic mean, which has the property of being pulled down by weak areas. In work that involves building software and preparing documentation, great code alone does not make a product. A firm made up solely of coders has a competence of just 1.8.

When coders and writers team up half and half, the average in both skills becomes 5, and the firm's competence jumps from 1.8 to 5—nearly threefold. Even though no single person possesses both skills, combining them creates a capability higher than any individual possesses alone. The authors call this "mosaic intelligence."

Wages change as well. Wages and costs in this example are expressed in model units where the cost of running one AI (introduced later) is set to 1. Humans also have the option of not participating in production, whose value is set at 0.25. If wages fall below this level, people do not work; below, I will refer to this as "what one gets by not working." Under these conditions, a coder's wage in a coders-only economy is 1.49. Once writers join, both coders and writers earn 4.13. A coder's coding ability has not changed at all. Having partners to team up with increased total output, and that gain is reflected in wages.

On their own, coordinators are the least productive workers in this economy, earning only 0.70 if they work alone. Yet when they join a team, they raise the team's average coordination, allowing the six specialists to work in a larger team without losing efficiency. Optimal firm size grows from 6 to roughly 7, and a coordinator's wage becomes 2.41. Because the model treats inputs of humans and AIs as continuous quantities, fractional headcounts such as "4.58 workers" appear in later examples. Someone who finishes last on a solo task test earns a high reward inside an organization.

The essay also introduces a small study supporting this idea. When 100 people were given quizzes across six domains—math, language, science, pattern recognition, culture, and economics—performance in one domain poorly predicted performance in another. Pairs matched so their strengths complemented one another scored 32% higher than randomly matched pairs.

## Two Ways AI Differs from People {#difference}

Economic models often treat a new technology either as a tool that raises workers' productivity or as a machine that takes over tasks from humans one by one. The authors think AI has properties that fit into neither category.

The first is replicability. Human expertise is limited in supply. A skilled coder can only work a fixed number of hours a day and cannot simply be multiplied. When an industry expands, firms compete over those people and wages rise—a premium born of scarcity. Once AI reaches a given level of capability, any number of copies can be run simply by paying the cost of compute. In the model, for a human with the exact same capabilities as an AI, the amount a firm using AI can offer equals the cost of running one AI. The conditions under which this offer becomes the actual wage are explained later with the wage equation.

Replicability also has a weakness. Human capabilities are uneven in different directions from person to person, whereas copies of the same AI are uneven in the exact same direction. Adding a human with a missing skill fills a gap in a team, but adding another copy of the same AI only increases throughput without broadening what the team can do. For this reason, an AI that outperforms the average human can still lose in competition to a team of humans who complement one another—even if each individual human falls short of the AI.

The second is coordination. The reasons human organizations break down as they grow larger may not apply to AI. This is the centerpiece of the paper.

## Competence Sets the Level; Coordination Sets the Scale {#scale}

In 1937, economist Ronald Coase asked: if organizing work inside a firm is cheaper, why doesn't one giant firm handle all production? Subsequent organizational economics pointed to human limitations. Attention and memory are finite. Much knowledge is hard to put into words, and context drops out every time work is handed from person to person. As headcount rises, each individual's concern for promotion and evaluation diverges from the goals of the organization.

The paper captures this in a single equation. As headcount grows, division of labor advances and output per worker rises. At the same time, each person has to coordinate with more colleagues, dispersing attention. Which force wins is decided by the firm's average coordination.

As long as average coordination is below 1, output per worker reaches a peak at some headcount and falls if more workers are added. In the equation used for the numerical examples, optimal headcount is 6 at coordination 0.75, 34 at 0.95, and 174 at 0.99. The closer coordination gets to 1, the larger the optimal firm becomes.

Competence does not change this headcount. When competence rises, output per worker increases by the same proportion at every scale, while the location of the peak stays put. Competence sets the level of production, whereas coordination sets how large a firm can grow—that is the model's basic distinction.

Once coordination exceeds 1, the behavior changes. Output per worker keeps rising as headcount increases, and the peak disappears. The authors call this level "supercooperative" and describe it as breaking through the limit that constrained firm size—what they term the "Coasean ceiling." The only thing constraining a firm's size becomes the size of the market.

Copies of the same AI share identical weights and internal representations, and can pass along entire codebases, intermediate computations, and context as-is. Nor do they have individual career ambitions. The authors argue there is no necessity for the constraints that bound human coordination to apply to AI. At the same time, they write that whether AI actually crosses this threshold is an empirical question to be verified.

## How Firms and Wages Change Across Four Regimes {#regimes}

The paper places AI's competence and coordination on separate axes and defines four regimes. These are not a ladder AI climbs in sequence, but a classification by where AI sits on the two axes.

- **Minimal AGI**: Both competence and coordination match the standalone human average. However, it does not surpass the best human in each domain, and coordination remains below 1.
- **Supercompetent AI**: Surpasses every human in all competencies. Coordination remains at or below 1.
- **Supercooperative AI**: Competence does not surpass the best humans, but coordination exceeds 1.
- **Artificial Superintelligence (ASI)**: Surpasses humans in both competence and coordination, with coordination exceeding 1.

The table below shows the results of introducing each of these four types of AI into the 14-person economy described earlier. Any number of AIs can be run at a cost of 1 per unit. There are two markets: a large market where everything produced can be sold, and a small market where demand is capped. Before AI enters, wages are 4.15 for specialists (coders and writers) and 2.41 for coordinators.

| AI Regime | AI Competence / Coordination | Specialist Wage | Coordinator Wage | Employment | Large Market Structure |
| --- | --- | --- | --- | --- | --- |
| No AI | — | 4.15 | 2.41 | Everyone | 7-person firms |
| Minimal AGI | 1.69 / 0.78 | 2.90 | 1.30 | Everyone | Many ~7-unit AI firms; human firms also remain |
| Supercompetent AI | 12 / 0.78 | 0.39 | 0.48 | Everyone | Many ~7-unit AI firms; coordinators work with AI |
| Supercooperative AI | 1.69 / 1.60 | 0.41 | 0.25 | ~1 of 2 coordinators unemployed | One giant AI firm |
| ASI | 12 / 1.05 | 0.27 | 0.25 | Both coordinators unemployed | One giant AI firm |

A wage of 0.25 equals what one gets by not working. The structure of the large market is calculated as the limit when the market becomes arbitrarily large.

Under **Minimal AGI**, small all-AI firms enter both markets, yet all 14 humans remain employed. In the numerical example, the two coordinators and some specialists work in human-only firms, while the remaining specialists split into firms that include AI. Because complementary human teams are more productive than teams of average-ability AIs, human teams stay competitive. What changes are prices and wages. Since AI can be replicated endlessly, output expands and product prices fall to the cost of producing with AI. Combinations of human skills still retain value, but the scarcity premium shrinks. Without a single job lost, wages alone drop.

Under **Supercompetent AI**, firms still do not grow large. Output per AI rises in proportion to competence, yet because coordination stays the same, optimal AI firm size remains around 7 units. An industry structure in which many small firms compete is preserved, and goods become cheap and abundant. The essay calls this "abundance without concentration." On the human side, roles swap. Coordinators join AI teams in the large market, taking on the role of boosting AI output. Specialists shift to the small market. In this example, coordinators earn more than specialists.

Under **Supercooperative AI**, even if competence stays unremarkable, the shape of industry transforms. In the large market, all-AI firms gain an advantage as they grow, and production concentrates into a single giant firm. In the small market, capped demand prevents firms from exploiting economies of scale, so human-only firms and mixed human-AI firms survive side by side. All specialists remain employed, but part of the coordinators lose their jobs—because improvements in AI's own coordination make their role of tying AIs together unnecessary.

Under **ASI**, a giant AI firm supplies the large market, and both coordinators become unemployed. Specialists continue working alongside AI firms in the small market. Even when inferior to AI in every capability, if wages fall to a level reflecting the productivity gap with AI and the cost of compute, there remain cases where hiring humans is cheaper—the logic of comparative advantage. However, the wage is 0.27, barely above the 0.25 one gets by not working. The authors note that this example illustrates conditions near the ASI threshold and does not address employment if ASI advances further.

Firm size does not move in a single direction. While AI competence is rising, firms can actually shrink because more can be produced with fewer units. Once coordination crosses the threshold, firms jump to massive scale. Beyond that, if coordination rises further, fewer AIs are needed to satisfy market demand, and firm size shrinks again.

The essay's account differs in detail from the numerical examples. Regarding Minimal AGI, the essay writes that while wages fall for people whose skills AI has matched, specialists and human coordinators can command higher wages. In the paper's numerical example, wages fall for both specialists and coordinators. For ASI as well, the essay states that small markets no longer shield human teams, whereas in the numerical example specialists remain in the small market. The two documents do not match on these points, and I found no passage where the authors explain the discrepancy. The numbers explained here follow the paper's setup. My takeaway is that conclusions can shift depending on the assumed human capabilities and market structure.

On market concentration, the paper also notes the distance from reality. "Supercooperativeness" is a mathematical property of the model's production technology, and the authors' view is that in practice, regulation, competition among AI providers, capacity constraints, and rigidities in supply contracts would likely hinder concentration into a single firm.

## Two Ways Jobs Disappear {#displacement}

When AI capabilities improve gradually, does human employment decline gradually too? The paper's answer is that it depends on what kinds of firms humans and AIs work in.

The paper illustrates this by changing one condition in the 14-person economy above: raising what one gets by not working from 0.25 to 1, matching the cost of one AI. This is a separate comparison from the four-regime table; if wages fall below 1, people leave production.

When humans and AIs work together inside the same firms, firms continuously reduce the share of humans as AI improves. In this setup, fixing AI coordination at 0.96 and raising competence from 3 to 3.4 causes the specialists hired by a given firm to decline steadily from 4.58 worker-equivalents down to zero around competence 3.30.

When human-only firms and AI-only firms compete separately, the picture is different. Fixing AI competence at 4 and raising coordination from 0.80, around 0.85 the production cost of AI-only firms drops below that of human firms. At that point, human firms vanish from the market, and specialist employment drops from 12 to zero all at once. Right up until that moment, employment figures show no change at all.

Which path occurs depends on the productivity profile when humans and AIs are mixed. If human and AI skills complement each other and their coordination is comparable, mixing has an advantage and integrated firms form. If their skills are similar and there is a gap in coordination, grouping only the higher-coordination side captures scale better, so firms segregate. The paper shows an example that transitions from the former to the latter as AI coordination rises, noting that unemployment could follow a path where it increases slowly at first and then suddenly jumps.

## Two Effects Moving Wages {#wages}

In the model's equilibrium, each person's wage is determined by how much they add to the value of total output. The paper first derives the amount a firm using AI can offer to a given worker. Under the assumption that competence sets the level and coordination sets the scale, this offer takes a simple form. Translated into words, the equation is:

> Amount a firm can offer a person = Cost of one AI + Firm's valuation of capabilities × (Person's capabilities − AI's capabilities)

Since capabilities consist of multiple components—competencies and coordination—the second term on the right-hand side sums the product of each component's price and difference. Hiring someone with the exact same capabilities as an AI lets the firm cut one AI, so the offer equals the cost of one AI. Wherever a person exceeds the AI in some capability, that amount is added; wherever they fall short, it is subtracted.

That offer becomes the actual wage when certain conditions hold. When a person is employed by a firm that uses both humans and AIs and can adjust their ratio smoothly, their wage equals that firm's offer. If that offer falls short of what one gets by not working, it fails to satisfy the person's condition for working.

Capability prices differ by firm. Larger firms place a higher price on coordination, because coordination pays off more at larger scale. Consequently, people who trail AI in competence but excel in coordination are hired by large firms, while people who trail in coordination but excel in competence are hired by small firms. Even someone inferior to AI in every competence can be offered more than the cost of an AI if their advantage in coordination is valued highly enough.

The paper separates wage changes from AI progress into two components. One is the "technology effect"—the change when AI capability alone rises while firm sizes and compositions stay fixed. The other is the "reorganization effect"—the change arising as firms alter their scale, their share of AI, and the mix of human skills they hire.

These two effects can point in opposite directions. Using a different numerical example from the 14-person economy, the paper shows a case where AI competence and coordination rise together. The size of firms combining humans and AI grows from 2 to over 100, and during that stretch, human coordinators' wages rise—because larger firms place a higher price on coordination. As AI advances further, wages turn downward. If you instead calculate with firm composition frozen at its initial state, the offer to those same coordinators declines steadily from the very start. Leaving organizational restructuring out of the picture leads to misreading the direction in which wages move.

Reorganization also changes wages through which firms survive. Even a small employer can be what props up a wage premium; when such firms disappear, wages fall more sharply than their share of total production would suggest.

The model contains standard automation models widely used in economics as a special case. Models by Daron Acemoglu, Pascual Restrepo, and others assign tasks one by one to either humans or machines, and firm size does not affect the outcome. Adding coordination and scale introduces another condition for humans to stay employed. The paper illustrates this with another setup: 20 humans, an outside option of 0.6, and an AI cost of 1. Even if AI is twice as productive as humans on every task, as long as human coordination is 0.95 and AI coordination is 0.8, all 20 humans remain employed. Once AI coordination rises to 0.97, no humans are hired at all.

## Which Regime Is Today's Economy In? {#evidence}

The authors view current AI as being in a state where competence already surpasses experts in some fields, while coordination has not reached the threshold. The evidence cited in the paper is as follows.

On competence, in OpenAI's GDPval evaluation, frontier models matched or outperformed experienced professionals on 48–71% of deliverables across 44 occupations. On the other hand, in evaluations by experts in banking, consulting, law, and medicine, model performance reached 67% on single-turn tasks but fell to 24% on multi-step workflows. In R&D tasks as well, models scored four times higher than human experts on two-hour tasks, yet only half as high on 32–48 hour projects.

On coordination, output when combining multiple AIs has not scaled proportionally with the number of units. In estimates by Toby Ord cited in the paper, the exponent representing output growth relative to scale is 0.48–0.68, below the threshold of 1. The paper also cites studies where multi-AI systems failed on 41–87% of tasks, and where uncoordinated swarms of AIs amplified errors by up to 17.2x. OpenAI's Noam Brown reportedly remarked on his experience running thousands of AIs in parallel on unsolved math problems that getting them to coordinate productively is actually very hard, and that less than 10% of the results came from coordination across multiple AIs. The authors note that Ord's exponent likely underestimates the economic value of AI teams because it does not count speed advantages.

Applying the model to this regime yields the outlook that firms become smaller, and existing firms alter their staffing mix rather than their scale. The paper cites observations consistent with this: AI-native startups have 25% fewer employees and flatter hierarchies than other firms founded in the same industry and period, and chatbot adoption has barely changed overall revenue or working hours. However, the paper cautions that this evidence predates the spread of agentic AI capable of carrying out tasks autonomously.

Regarding younger workers, the paper summarizes three U.S. studies reporting that employment for young workers in AI-exposed occupations fell by 7.7–19% and entry-level pay dropped by 4.2%, while employment and wages for experienced workers held steady or rose. These figures do not come from a single study. The 19% figure is from research by Stanford University's Erik Brynjolfsson and colleagues: in U.S. payroll data, employment for ages 22–25 in AI-exposed jobs was 19% lower than it would have been had it grown at the same pace as peers in less-exposed jobs. It does not mean the headcount of that age group shrank by 19%, and the study's authors do not establish AI as the definitive cause. The 7.7% and 4.2% figures come from other studies cited alongside it (by Hosseini and Lichtinger, and by Azar et al.), whose samples and comparison methods are not identical to the Stanford study.

The authors explain why younger workers are hit first through the wage equation. New entrants have capabilities closest to what AI can reach, so the gap with AI is smallest and their wages are pushed down first, whereas experienced workers retain an edge in coordination. The clearest impact has appeared among online freelancers taking on one-off gigs, whose job counts and earnings dropped after AI arrived. The paper's reading is that solo workers lack the protective advantage of coordination.

There are also counterarguments questioning whether AI is the cause in these studies; I covered that debate in [another article](/blog/ai-work-crisis#evidence). This section of the paper gathers observations aligned with the model's direction rather than testing the model statistically.

## What Happens When Machines Can Make Everything? {#relational}

In the ASI regime, looking only at replicable goods and tasks makes it seem as though no place remains for humans to work. Here, the essay adds one sector not present in the paper's model: the "relational sector," such as healthcare, education, hospitality, and craftwork, where human involvement itself is part of the value.

The authors point to historical precedents. When automation advanced first in agriculture and then in manufacturing, goods from those sectors became cheap and abundant, making society wealthier. People spent their higher incomes on non-automated services, expanding employment and value there. If AI lowers the prices of most goods and services, spending may flow toward things that remain both valuable and scarce. In producing what machines can make, human wages are tied to the cost of compute; even so, the essay conjectures that the relational sector could expand substantially and employ many workers at high real wages.

The authors present this as "one possibility," not as a result derived from the paper's theorems or numerical examples. The essay also contains a passage pointing the other way: regarding the Supercooperative AI regime, it writes that workers leaving the large market flow into the small market and the relational sector, pushing wages down there. It does not show how many people the relational sector can absorb or at what wages.

## What Should We Measure? {#measurement}

Upon publication, Imas summarized the takeaways into two points: to understand the path of transformation, we should watch coordination among AIs much more closely; and AI's impact will likely show up in wages before it appears in market structure or employment.

If coordination is the key, current evaluations are missing what matters most. Nearly all benchmarks test a single AI solving tasks alone. According to the authors, these scores mislead about both the present and the future. For the present, a model that beats every individual on average can still lose in the market to a complementary human organization. For the future, an economy near a tipping point can be reshaped by improvements in coordination too small to show up on benchmarks, while an economy far from a tipping point may see striking gains in competence with almost no change in how firms are structured.

The same holds for employment statistics. Under Minimal AGI, wages move while employment does not fall. The essay notes that aggregate statistics like the employment rate cannot be used as evidence that AI is having no economic impact.

The paper specifies concrete data that should be collected:

- Holding compute per unit fixed, how output grows as the number of identical AI copies increases, estimating competence and coordination separately for each model generation.
- For each firm, combined scale across employees and rented compute used to run AI, and how the ratio of labor costs to AI spending changes over time.
- What share of the market is held by AI-only firms and AI-native firms.
- Matched employer-employee longitudinal data tracking which workers with which skills move to which firms, to separate technology effects from reorganization effects.

## What This Model Does Not Answer {#limits}

The paper asks *when* the economy will change, yet its answer is given not as a calendar date, but as a capability threshold. In what year AI coordination will cross 1—or whether it will cross it at all—lies outside the model. Current estimates sit well below the threshold, and the authors themselves treat crossing it as an empirical question.

The model rests on several simplifications. Below are the ones visible from the paper's description:

- AI comes in a single type and can be replicated indefinitely at constant cost; there is no cap on compute and its price does not change.
- Human capabilities are fixed; the model does not treat people retraining or acquiring new skills as AI advances.
- Coordination is represented in aggregate as how output scales with size; the actual substance of coordination—meetings, handoffs, motivation—is not depicted.
- Firms compete at zero profit. Alongside price-taking competition, the equilibrium condition assumes that if a proposal exists to reorganize the entire industry while compensating all consumers and workers so none are worse off, it replaces the status quo. Under this condition, equilibrium coincides with the allocation that maximizes total surplus—consumer value minus resource costs—a property that does not arise automatically from ordinary market competition.
- The functional forms in the numerical examples are acknowledged by the authors themselves as "somewhat ad hoc," chosen to make numbers concrete. They also note that parts of the numerical examples were verified computationally and are not general proofs for all cases.

The fourth point cannot be overlooked when thinking about distribution. In this equilibrium, total surplus is maximized, but who receives it is a separate matter. Only scarce types of workers who are all employed earn wage premiums. When AI is replicated, product prices drop; buyers gain, and the premiums of people selling the same skills vanish. Efficient outcomes coexist with falling wages and unemployment inside this model.

Ownership and the distribution of income from compute are left undecided inside the model. Model firms earn zero profit, and AI is rented at a constant cost. Who owns the compute and whose income those rental payments become lie outside the model. Even when production concentrates into a single giant AI firm, within the model that firm faces competition and earns zero profit. In my view, it cannot be read as equivalent to a real-world monopoly.

## Policy Essays from the Same Group {#policy}

What to do if wages or employment shift sharply lies outside the paper's scope. However, a policy essay from the same group appeared earlier: "Economic policy for AGI," published in September 2026 by DeepMind's Julian Jacobs and Imas.

That essay evaluates 11 policies across living standards, personal choice and participation, feasibility of implementation, and robustness across shifting scenarios. Alongside literature reviews and public opinion surveys, the evaluation used a method in which AIs given personas based on a survey of 51 real economists scored the policies. This is an exploratory evaluation—neither scored directly by the economists themselves nor an empirical measurement of policy effects.

Its conclusion is not to rely on a single policy for everything, but to switch in stages according to observable indicators. While impacts are mild: expanded unemployment insurance, earned income tax credits, and employer-involved job training. Once prolonged unemployment and falling median wages appear in the data: a "negative income tax" that automatically pays benefits to those whose income drops below a threshold. If economic growth decouples from labor and labor's share of income keeps falling: "universal basic capital," granting everyone an equity stake in capital. The last is positioned not for immediate rollout, but as preparation—designing the institution now so it can be triggered when needed.

As for a flat cash universal basic income, the essay judges it to be expensive, poorly targeted toward those in need, and failing to give people an equity stake in the output of automated sectors.

Placing the two documents side by side, the paper maps out how wages, employment, and firm structure change, while the policy essay examines what indicators can detect those changes and which institutions can absorb them. Both carry disclaimers stating that they represent the authors' ideas and research and should not be read as official Google views.

## References {#sources}

**Paper and Essay**

- Alex Imas, Andrew Koh, Shane Legg, [Organizing Intelligence](https://arxiv.org/abs/2611.05417) (arXiv:2611.05417, October 31, 2026)
- Alex Imas, Andrew Koh, Shane Legg, [The Economics of Intelligence: How and when does AGI lead to economic transformation?](https://institute.deepmind.com/essays/the-economics-of-intelligence/) (DeepMind Institute, October 29, 2026)
- Julian Jacobs, Alex Imas, [Economic policy for AGI](https://institute.deepmind.com/essays/economic-policy-for-agi/) (DeepMind Institute, September 16, 2026)
- Shane Legg, James Manyika, Demis Hassabis, [Introducing the DeepMind Institute](https://institute.deepmind.com/essays/introducing-the-deepmind-institute/) (DeepMind Institute, September 16, 2026)

**Author Announcements**

- Alex Imas, [Post on the essay's release](https://x.com/alexolegimas/status/2115822019518370172) (X, October 29, 2026)
- Andrew Koh, [Post on the paper's release](https://x.com/andrewjkoh/status/2118751196769136989) (X, November 6, 2026)

Figures from empirical studies follow the citations given in the paper and essay.
