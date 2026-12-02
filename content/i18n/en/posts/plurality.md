---
translationOf: "plurality"
sourceHash: "da656b5b58c73a1decb89458cfc18f423a14a7e19eed046fba69c28354f1a73a"
title: "An Introduction to Plurality — Technology for Deciding Together Without Erasing Differences"
description: "Plurality refers to both technology and an approach for enabling people with differing positions to collaborate while keeping their differences intact. Drawing on the book published by Audrey Tang, E. Glen Weyl, and collaborators, this article organizes its three-layer definition, Taiwan's practices and their limits, and how tools gather opinions and surface bridging proposals. It also adds Vitalik Buterin's assessment and the author's comparison with d/acc."
---

When divisive issues are decided by majority vote alone, the losing side is left dissatisfied. When people try to decide through discussion, the larger the group gets, the longer it takes, and the louder voices tend to prevail. Social media created a space where anyone can speak, yet it suffers from the problem that posts stoking conflict spread more easily.

Plurality is an approach that responds to this situation not by trying to erase differences in position, but by cultivating technology that lets people collaborate while preserving their differences. It was presented in the book *Plurality: The Future of Collaborative Technology and Democracy*, written by Audrey Tang, Taiwan's first Minister of Digital Affairs, and economist E. Glen Weyl together with many collaborators. The text was written openly on GitHub and anyone can read it under CC0, which waives copyright. [Book introduction page](https://plurality.net/about/)

The Japanese edition is *PLURALITY: Tairitsu o Sozo ni Kaeru, Kyodo Tekunoroji to Minshushugi no Mirai* (translated by Hiroo Yamagata, commentary by Ken Suzuki, Cybozu Shiki Books, May 2025). [Cybozu Shiki Books introduction](https://cybozushiki.cybozu.co.jp/books/2025/04/plurality.html) This article is based on the publicly available English text.

## Table of Contents

- [Defining It in Three Layers](#definition)
- [A Third Way Against Two Visions of the Future](#third-way)
- [What Happened in Taiwan](#taiwan)
- [How the Tools Work: Gathering Opinions and Finding Bridging Proposals](#tools)
- [Limits the Book Itself Acknowledges](#limits)
- [Vitalik Buterin's Assessment and Differences from d/acc](#dacc)
- [Treating Nature as a Partner in Collaboration](#environment)
- [Five Questions for Reading Plurality](#questions)
- [Reference Videos and Highlights](#videos)

## Defining It in Three Layers {#definition}

The book defines Plurality in one phrase as "technology for collaborative diversity" ("collaborating across social differences"). It then explains the concept in three layers. [What is ⿻?](https://www.plurality.net/read/3-0/)

| Layer | Content | Thinker the book connects it to |
| --- | --- | --- |
| Descriptive | Society is neither a collection of isolated individuals nor a monolithic whole. It is woven from diverse, overlapping groups, and an individual's identity is formed from that overlap | Hannah Arendt |
| Normative | Diversity is the fuel for social progress. Fuel can explode into conflict, but used well it becomes an engine of growth | Danielle Allen |
| Prescriptive | Digital technology should aim to build mechanisms that draw out the power of diversity while preventing it from exploding | Audrey Tang |

The symbol "⿻" on the book's cover is shaped like two overlapping squares. The term "數位" used in Taiwan carries both meanings: "digital" and "plural." This word also appeared in the title of the post Tang held. The book uses this overlap as the name for its technical direction.

Of the three layers, the starting point is the first. The book criticizes both libertarianism and technocracy for viewing the world solely through two entities—"the individual" and "society as a whole"—and calls that view "monistic atomism." People belong simultaneously to many groups: family, workplace, local community, faith, and hobby circles. What the book seeks to make the object of technology is this overlap.

## A Third Way Against Two Visions of the Future {#third-way}

The book cites two influential views of the future of technology and positions Plurality as a path distinct from both. [A Widening Gulf](https://www.plurality.net/read/2-0/)

The first it calls "technocracy." This is the outlook that AI will make everything cheap and abundant, eliminating material scarcity. Because that abundance risks concentrating in the hands of the few who control AI, redistribution such as universal basic income becomes necessary. And because AI also carries the danger of slipping beyond human control, strong—and in many cases centralized—governance is required. The book cites words from OpenAI's Sam Altman as an example of this view.

The second it calls "libertarianism." This is the outlook that cryptography and network mechanisms will replace collective organizations and politics, allowing individuals to participate in markets free from the "coercion" of governments and similar institutions. The book notes that this view is influential in communities formed around cryptocurrencies such as Bitcoin.

According to the book, while these two views clash over whether authority should rest with the whole or with the individual, they share the premise of thinking about society solely in terms of the individual and the whole. Plurality turns its attention to the diverse groups in between and the collaboration among those groups.

These two categories are the book's own framing; the people labeled by them do not necessarily describe themselves that way.

In an interview on a Japanese television program, Tang said that in 2016 they wrote in their job description a phrase to the effect that whenever you hear people say the singularity is near, remember that plurality is already here. [TBS CROSS DIG: 53:00–](https://www.youtube.com/watch?v=yIepQ8UIHRw&t=3180s) Rather than waiting for a single point at which AI surpasses humans, the contrast is about strengthening collaboration among people using the technology available now.

## What Happened in Taiwan {#taiwan}

What the book writes about in detail as a concrete example of Plurality is Taiwan. It was not a story that began inside the government; the starting point was on the side of citizens. [The Life of a Digital Democracy](https://www.plurality.net/read/2-2/)

**g0v.** In 2012, civic programmers dissatisfied with the quality of government digital services and the transparency of data formed a group called g0v (pronounced "gov-zero"). Their activity was to take data from government websites (`gov.tw`) and publish redesigned, easier-to-read alternative versions at `g0v.tw`. The redesigned versions were often used more widely, and the government side began adopting their designs.

**The Sunflower Movement.** In 2014, students and others occupied the Legislative Yuan in protest against deliberations on a trade-in-services agreement with China. Participants from g0v handled live broadcasting, archiving, and organizing information. According to the book, through this experience the administration at the time came to recognize the value of g0v's approach, and cabinet ministers began attending g0v meetings. Tang later took a cabinet post overseeing open government and related areas.

**vTaiwan.** This is a mechanism developed by g0v for deliberating on policy controversies. It moves through stages of proposal, opinion expression, reflection, and legislation, and is known for using a tool called Polis, explained in the next section. The book writes that at its peak it had around 200,000 users (roughly 1% of the population), held detailed deliberations on 28 issues, and 80% of those led to legislative action. The topics were mainly technology regulation, such as ridesharing regulation, responses to non-consensual sexual imagery, regulatory sandboxes for financial technology, and AI regulation. These figures are reported by the authors, and no independent evaluation was verified for this article.

**Join.** This is a government-run platform for gathering opinions and proposals from a broader public. It has a rule that once a proposal gathers sufficient support, the responsible government officials must respond. The book writes that cumulatively roughly half the population has used it, with an average of 11,000 visitors per day. All figures in this section are as of when the book was written, not current values.

**Other initiatives.** In the early stages of COVID-19, civic programmers used data published by the government to build apps displaying mask inventory on a map. In responding to misinformation, an initiative born from g0v called Cofacts has participating citizens answer questions about circulating claims and forwarded messages.

The 2015 debate over the ridesharing service Uber is often cited as an example of vTaiwan. In 2018, a Singaporean public-sector media outlet reported the following based on interviews with Taiwanese government officials: passengers, taxi drivers, transport authorities, researchers, and Uber representatives debated on Polis, seven principles took shape, and the government pledged to ratify them. These included allowing ridesharing apps to operate as long as they did not undercut existing fares, having Uber pay local taxes, and requiring drivers to obtain commercial licenses. [GovInsider article](https://govinsider.asia/intl-en/article/taiwan-pdis-shuyang-lin-audrey-tang) This article is based on the government's account; independent verification of the course and outcomes of this case could not be reviewed here.

## How the Tools Work: Gathering Opinions and Finding Bridging Proposals {#tools}

The common flow across Plurality tools can be explained in the following four stages. This breakdown is the author's own.

**1. Participate.** Anyone can submit short statements. Up to this point, it is the same as social media.

**2. Make the distribution of opinions visible.** On Polis, users cannot reply to or repost others' statements. For someone else's statement, they choose whether to agree, disagree, or pass and move to the next one ([explanation by the developer](https://compdemocracy.org/polis/)). They can also write new statements of their own. From that agreement/disagreement data, statistical methods identify clusters of people who answer in similar ways. On screen, users can see what opinion groups exist and which statements represent each group. [Augmented Deliberation](https://www.plurality.net/read/5-4/)

**3. Highlight bridging statements.** Ordinary social media pushes up posts that draw the most engagement. Polis highlights statements that receive agreement from both sides of divided groups. Seeing those, participants add further statements likely to be accepted by both sides. Because statements accepted by the other group stand out more than posts trying to score points against opponents, the intent of the design is to change how people write.

**4. Connect to decisions.** How a government or organization handles the synthesized opinions lies outside the tool itself. vTaiwan carried no obligation for the government to respond. Join obligates a response to proposals that gather a certain threshold of support. This difference relates to the limits discussed in the next section.

The same idea is used in Community Notes on X (formerly Twitter). Users attach notes to potentially misleading posts, and other users rate those notes. What gets displayed is not the note with the highest total ratings, but a note rated "helpful" by both groups of users who normally disagree in their ratings.

The book also covers tools outside discussion.

- **Quadratic Voting.** A voting method that reflects intensity of preference in votes. The more votes one casts on a given issue, the higher the cost per vote becomes. In Taiwan, it was used in the government-sponsored Presidential Hackathon to select winning proposals. [⿻ Voting](https://www.plurality.net/read/5-6/)
- **Quadratic Funding.** An allocation method in which projects supported in small amounts by many people receive a larger share of matching funds. [Social Markets](https://www.plurality.net/read/5-7/) I covered this in the [d/acc article](/blog/solarpunk-and-dacc#sharing) as one mechanism for funding public goods.

Different tools measure different things. Polis and Community Notes highlight agreement that spans groups that usually disagree. Quadratic voting deals with each individual's intensity of interest. Quadratic funding gives weight to having many supporters even in small amounts. The basic form of quadratic mechanisms does not directly measure which groups people belong to. The book separately discusses extensions to the basic form that factor in group relationships, such as discounting support among people who are closely connected.

## Limits the Book Itself Acknowledges {#limits}

The book itself writes about the limits of the Taiwanese cases and the tools.

**Sustaining participation is hard.** Regarding vTaiwan, the book acknowledges that participation fell off after in-person meetings stopped during the COVID-19 pandemic. It cites three reasons: the heavy burden on volunteers, the lack of an obligation for the government to respond, and the narrow scope of topics covered. Since then, the book notes, vTaiwan participants have sought new roles, such as engaging in international deliberations on AI governance.

**Listening broadly is costly.** Technology for delivering one person's speech to many has advanced greatly, yet having one person listen carefully to and digest the opinions of many still takes time and effort. The book explains this as a limit on the budget of attention: the more diverse the opinions handled, the harder it becomes to read each one deeply.

**Language has limits.** Deliberation is an exchange in words. The book states that what words can capture is only a small part of human experience, and holds that deliberation cannot replace other forms of collaboration. Talk takes time, and some decisions cannot wait.

**The process is hard to inspect.** When AI is used in gathering and summarizing opinions, it becomes difficult to explain in a way everyone finds convincing what went in and how the output was produced. The book writes that voting and administrative rules are easier to make transparent, and that for the time being mechanisms to verify how deliberation is conducted remain necessary. It also touches on the risk that AI, following prompts, could drop particular perspectives.

**Consensus is not the sole goal.** Deliberation is sometimes idealized as a means to overcome division and arrive at a "true common will." The book states that while broad overlapping consensus is indispensable for collective action, regenerating diversity and productive conflict is just as indispensable.

Nor can the effect of individual tools be asserted from Taiwan's overall performance. The book cites that Taiwan scores highly on democracy indices, has low polarization, and had low early COVID-19 deaths. At the same time, it explicitly notes that tracing the causal effects of individual initiatives is beyond the scope of the book. It also writes that during the period when vaccine rollout became key, performance was not as standout as in the early phase, and that progress on climate change has been modest. How much of Taiwan's performance is due to Plurality tools cannot be determined from the book.

## Vitalik Buterin's Assessment and Differences from d/acc {#dacc}

Ethereum co-founder Vitalik Buterin wrote a long commentary on the book in August 2024. [Plurality philosophy in an incredibly oversized nutshell](https://vitalik.eth.limo/general/2024/08/21/plurality.html)

Vitalik summarizes the book in four elements: Weyl's view of our era as squeezed into a narrow path between conflict and centralization, requiring a high-performance digital democracy distinct from both; the overall sensibility of not stretching one model where it does not fit and valuing human connections; mathematical mechanisms that make not only individuals but the connections among individuals the object of design; and Tang's practical work in Taiwan.

He calls Plurality an "attempt to reinvent liberalism" and praises its effort to rally people around principles rather than a single issue. At the same time, he writes of his dissatisfaction. The book's stated goals—raising workplace economic output by 10%, extending lifespan by 20 years, healing media polarization—are ambitious as 10-year targets. Yet what he himself wants from technology is not a future 1.2x better than today, but an order-of-magnitude change; he writes that rather than a comfortable environment when one's body grows frail, he wants technology that can make one strong again. This is Vitalik's personal assessment and does not define an upper bound on what the book aims for.

Vitalik's proposed d/acc and Plurality sit close to each other. As seen in the [d/acc article](/blog/solarpunk-and-dacc#power), in his 2023 essay he called pol.is—which finds consensus points among divided groups—"accelerating democracy," and wrote that for those who support Weyl's Plurality, d/acc is a framework that can incorporate those coordination technologies. His positive assessment of Community Notes is shared as well.

The difference lies in the central question. The comparison below is the author's synthesis.

| | Plurality | d/acc |
| --- | --- | --- |
| Central question | How to enrich collaboration across different groups | How to favor defense over offense and avoid concentration of power |
| Main tools | Mechanisms for deliberation, voting, and funding allocation | Resilient infrastructure, pandemic defenses, cryptography, information defense |
| Context of practices covered in this article | Taiwanese civic movements and collaboration with government | Cryptography communities and debates over AI risks |
| Expectations for technology | In Vitalik's view, its stated outcomes are modest | Large-scale change extending to human augmentation |

The two are not opposed. d/acc includes coordination technologies, and Plurality is likewise wary of concentrated power. The difference is a matter of where the center of gravity sits.

## Treating Nature as a Partner in Collaboration {#environment}

The book has a chapter on the environment. Its claim is that "collaborating across differences" is not solely a matter among humans. [Environment](https://www.plurality.net/read/6-4/)

The book places the way technology has historically been seen as a means to dominate nature alongside the way technology has been seen as a means to dominate other people. It then explores using data to assist communication and cooperation with nature.

One concrete example is Taiwan's LASS. It is an open-source observation network in which citizens place sensors themselves and collect and publish air and river data. The book explains this as an initiative where residents measure things themselves rather than waiting for authoritative institutions to explain the situation.

Another is the movement to grant legal personhood to rivers. The book cites the Magpie River in Canada, the Whanganui River in New Zealand, and the Ganges and Yamuna rivers in India as examples of efforts to recognize inherent rights of rivers and appoint guardians. Conditions vary across locations. In India, the government stated in a parliamentary reply that in July 2017 the Supreme Court stayed the implementation of a March 2017 High Court order ([Indian government parliamentary reply, December 2017](https://sansad.in/getFile/loksabhaquestions/annex/13/AU925.pdf?source=pqals)). Subsequent developments were not verified in this article.

The book goes further to state a vision of training AI models on shared environmental data to serve as a means of "dialogue" with nature. This is a vision; it has not been verified that a model can accurately represent the interests of a river or a forest. Institutions granting legal personhood to rivers and the vision of representing nature through data and models need to be read as distinct things.

Environmental problems hit vulnerable populations first and hardest. The book emphasizes enabling local residents to participate and speak on equal terms in development and resource allocation processes, and shifting residents from subjects of study to agents who use data.

The Solarpunk Manifesto speaks of diverse communities, local solutions, and humans becoming stewards of nature. In treating nature not as an object but as a partner in relationship, I read its direction as close to this chapter. This connection is the author's comparison; the word "solarpunk" does not appear in the publicly available English text reviewed here.

## Five Questions for Reading Plurality {#questions}

| Question | What to look at specifically |
| --- | --- |
| Who is participating? | Number and skew of participants. If participation requires time and skill, who gets left out? |
| What is the criterion for bridging? | Agreement across which groups counts as "bridging"? Who decides how groups are partitioned? |
| How are the results used? | Is the government or organization obligated to respond, or is it merely advisory? |
| Can the process be verified? | Are the methods of aggregation and summarization public? If AI is used, who audits it? |
| Is conflict preserved? | How are opinions that did not reach consensus recorded and handled? |

Tools do not work merely by being deployed. What the book repeatedly writes about the Taiwanese examples is that both autonomous action on the part of citizens and a willingness to respond on the part of the government were present.

## Reference Videos and Highlights {#videos}

### Audrey Tang — TBS CROSS DIG with Bloomberg (June 2025)

```youtube
yIepQ8UIHRw
【人類に残る選択肢は2つ】台湾のオードリー・タンが語る次世代AI／民主主義のバグはプルラリティで解消／合意形成と速度の適切なバランス／言論の自由を守る仕組み／日本と台湾は明るい【FUTURECARD】
```

[Watch the original video on YouTube](https://www.youtube.com/watch?v=yIepQ8UIHRw)

- [4:30: The 2015 Uber debate and how Polis was used](https://www.youtube.com/watch?v=yIepQ8UIHRw&t=270s)
- [7:00: How it differs from referendums](https://www.youtube.com/watch?v=yIepQ8UIHRw&t=420s)
- [19:30: Community Notes and the bridging mechanism](https://www.youtube.com/watch?v=yIepQ8UIHRw&t=1170s)
- [53:00: Singularity and Plurality](https://www.youtube.com/watch?v=yIepQ8UIHRw&t=3180s)

### Audrey Tang, E. Glen Weyl, and Yoshihisa Aono — Cybozu Shiki (July 2025)

```youtube
OGMZQa4IT00
オードリー・タンとグレン・ワイルに聞く日本の未来／分断を生まないSNSの仕組み／国でのプルラリティは幻想なのか／アジア初の同性婚法制化の裏側【オードリー・タン×グレン・ワイル×青野慶久】
```

[Watch the original video on YouTube](https://www.youtube.com/watch?v=OGMZQa4IT00)

- [8:30: On the content added to the Japanese edition](https://www.youtube.com/watch?v=OGMZQa4IT00&t=510s)
- [18:30: Applications to organizations outside politics](https://www.youtube.com/watch?v=OGMZQa4IT00&t=1110s)
