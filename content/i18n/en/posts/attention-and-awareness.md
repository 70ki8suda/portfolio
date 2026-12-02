---
translationOf: "attention-and-awareness"
sourceHash: "fb53d2ea023571d0240efdae3a16dfb1add32fb9ea2538c72d1a42da6a96af3a"
title: "Where to Place Weight in the Same Day — \"Attention Is All You Need\" and Buddhist Awareness"
description: "The Transformer architecture, which became the foundation for text-generating AI, calculates weights on every input to determine how much each word in a sentence refers to every other word. Drawing on the 2017 paper \"Attention Is All You Need\" to trace how that mechanism works, this essay places it alongside a dialogue in which Tatsumitsu Ono speaks of gratitude arising when attention turns to small things, and early Buddhist texts that teach how the way attention is directed can either nourish or diminish mental defilements. Through the author's comparison, it examines both the shared idea—that even within the same world, what we receive changes depending on what we attend to—and a key difference: the Theravada doctrinal distinction between the mental factor that directs the mind toward an object and the separate factor that keeps us from losing sight of where it is turned."
---

In 2017, a paper titled "Attention Is All You Need" was published. Its title means that attention is all that is required. The Transformer architecture, proposed for machine translation, went on to become the foundation of AI that writes text.

The calculation at the heart of this mechanism is more modest than the title suggests. When processing a given word in a sentence, how much should it refer to each of the other words? The model outputs a numerical value for that proportion for every pair of words. The paper called this "attention." Even when reading the same sentence, if those proportions are placed differently, what gets drawn out of it changes.

Something similar happens in a person's day. From waking up in the morning to going to sleep at night, what enters our eyes and ears is much the same as yesterday. Depending on which of those things our attention turns toward, the very same day is received differently. For over two thousand years, Buddhism has discussed this way of directing attention in connection with suffering. By placing the paper, a certain dialogue, and early Buddhist scriptures side by side, I examine how far this overlap holds.

## Table of Contents

- [What Is Machine Attention Calculating?](#mechanism)
- [The Weights of the Same Day Shift](#weights)
- [Directing the Mind, and Not Losing Sight of Where It Points](#two-words)
- [Habits Are Built Through Repetition](#habit)
- [Where Does Gratitude Sit on the Path?](#gratitude)
- [Differences That Appear Side by Side](#difference)
- [References](#sources)
- [Reference Video and Highlights](#videos)

## What Is Machine Attention Calculating? {#mechanism}

A Transformer divides a sentence into words or word fragments and replaces each one with a sequence of several hundred numbers—a vector. This vector is how a word is represented inside the model.

The model in the paper consists of an encoder that reads the source text and a decoder that produces the translation. Here, let us take the layer called self-attention in the encoder as an example. In this layer, components called heads sit side by side, and each head performs the following calculation for every position in the sentence. First, it creates three vectors from each position's representation—in the paper's terms, a query, a key, and a value. Taking the dot product of a given position's query with the keys of all positions yields numbers corresponding to the strength of relevance between positions. Dividing these by the square root of the key's dimension and passing them through a function called softmax produces a set of numbers that are all 0 or greater and sum to 1. These are the attention weights. Finally, using those weights, the values of all positions are summed together ([Vaswani et al., 2017](https://arxiv.org/abs/1706.03762), Section 3.2). On the decoder side, usage differs slightly—for example, masking out future positions that have not yet been output so they cannot be referenced.

The input sentence itself does not change. What changes is the internal representation. Information gathered from other positions according to the weights is added to each position's representation, and the result is passed to the next layer. The paper's encoder stacks six such layers, and as a representation moves up through the layers, each word's representation comes to incorporate information from the words around it.

Let us construct an example to illustrate. In English, "bank" can refer to a financial institution or a riverbank. The initial embedding vector assigned to the word "bank" is the same in either sentence. Because a sentence with words like "river" or "water" nearby supplies different surrounding information than a sentence with words like "account" or "deposit," the representation of "bank" after passing through the layers becomes a different thing. Inside an actual model, such distinctions unfold across many layers and components, so this is a simplification to grasp the mechanism.

There are two distinct things in this calculation that are worth keeping separate. One is the transformations that produce the queries, keys, and values. These are parameters of the model: they are adjusted during training and remain fixed when the model is used. The other is the attention weights themselves. These are not stored in advance; they are computed each time a sentence is input, from the contents of that sentence. What training acquires is a tendency regarding which kinds of words to associate with which other kinds. Where the weights fall in the sentence right in front of the model is decided each time by combining that tendency with the sentence.

Let us also verify the paper's place in the research. The attention mechanism was not invented by this paper. In 2014, Bahdanau and colleagues proposed a mechanism in which a translation model automatically searches for relevant parts of the source text each time it outputs a translated word ([Bahdanau et al., 2014](https://arxiv.org/abs/1409.0473)). Self-attention connecting positions within a single sentence also had prior work, which Vaswani et al. cite. What was new in the 2017 paper was building the entire architecture around attention without using the recurrent or convolutional networks that were mainstream at the time. Being able to connect distant words in a single step and to run computations in parallel are cited as its advantages.

Although the title says "Attention Is All You Need," the model is not made of attention calculations alone. It combines embeddings that turn words into vectors, positional encodings that convey word order, fully connected networks in each layer, and residual additions and normalizations across layers. The result the paper demonstrated was accuracy in machine translation, surpassing the highest scores of the time on English-to-German translation. The subsequent development of language models also depended on other factors, such as pretraining on vast amounts of text and scaling up compute.

In the appendix of the paper, there is a figure that isolates only the attention weights coming from the word "its." The authors write that several of the attention components appear to be involved in resolving what the pronoun refers to. It is cautious phrasing. They do not claim that looking at the weights tells you what the word refers to.

## The Weights of the Same Day Shift {#weights}

Tatsumitsu Ono stepped down as CEO of the livestreaming app "17LIVE" in 2022 and ordained as a monk in India. His background and his reflection that while chasing numbers, the numbers themselves had replaced his original purpose were introduced in [another article](/blog/quantification-and-postcapitalism#ono). In a dialogue released in November 2025, Ono spoke with YouTuber Suit and host Shun Fukuda about living happily within capitalism.

According to Ono, the joy of attaining social status or large numbers was intense. Yet it lasted only a moment; the sense of fulfillment did not stay, and he found himself repeating a cycle of chasing the next thing. What he names as his joy now is of a different kind. When he wakes up in the morning, there is a ceiling overhead. It is cool and comfortable. When he walks, people greet him. He is able to breathe ([Ono's remarks: 12:30–](https://www.youtube.com/watch?v=ZAilJ_NMISc&t=750s)).

A little later, Ono summarizes and restates this. Breathing, the air in the room, the circumstance that brought the three of them together here—when attention turns to the accumulation of such small things, gratitude arises there. His point is that there are endless things to feel grateful for and rejoice in, and a different kind of joy from before begins to emerge ([17:00–](https://www.youtube.com/watch?v=ZAilJ_NMISc&t=1020s)).

What Ono cites as his present joys—a ceiling, greetings, breathing—are things close at hand. Unlike status or numbers, they are not things newly acquired. And in Ono's telling, gratitude arises after attention has turned toward them. The sequence is not that he forced himself to feel grateful.

In this account, I read a pattern echoing the mechanism seen in the previous section: even when facing the same things, where one places weight changes what one receives. Ono's daily life changed greatly before and after ordination, so he is not literally spending the same day as before. The parallel is my own reading, not something Ono himself states. In machine attention, the weights sum to 1, so giving a large share to one word leaves less for the others. In the same dialogue, Ono looks back on the time when his mind was occupied entirely with growing revenue and market capitalization ([4:00–](https://www.youtube.com/watch?v=ZAilJ_NMISc&t=240s)). While we cannot say human attention is bound by a mathematical sum-to-one constraint, most people have experienced how, while we stay fixed on one thing, other things become hard to notice.

A similar shift appears in Suit's responses. He says he has started to find the blowing wind or the presence of green around him interesting, whereas his former self would probably only have thought about whether a plant was artificial or real ([13:00–](https://www.youtube.com/watch?v=ZAilJ_NMISc&t=780s)). Right after Ono's remarks in the dialogue, he also says he has stopped trying to become happier. His reason is that trying to become happier feels as though it simultaneously creates the raw material for unhappiness—the sense that one *must* become happier ([17:30–](https://www.youtube.com/watch?v=ZAilJ_NMISc&t=1050s)).

## Directing the Mind, and Not Losing Sight of Where It Points {#two-words}

The idea that what we receive changes according to how we direct attention is written clearly in early Buddhist scriptures.

The second discourse of the Pali *Majjhima Nikāya* deals with how mental defilements arise and how they are abandoned. There, the Buddha teaches that there are two ways of directing the mind. When one directs it unwisely, unarisen defilements arise and arisen defilements grow. When one directs it wisely, defilements do not arise and arisen ones are abandoned ([MN 2](https://suttacentral.net/mn2/en/sujato)). Wise direction of the mind is called *yoniso manasikāra* in Pali (and *nyori sa'i* [如理作意] in Sino-Japanese translation). As examples of unwise attention, the discourse lists repeatedly pondering questions such as whether one existed in the past, whether one will exist in the future, or what one is.

Another discourse compares this to food. Repeatedly directing the mind unwisely toward an attractive aspect becomes food for desire; directing the mind in the same way toward an irritating aspect becomes food for anger ([SN 46.51](https://suttacentral.net/sn46.51/en/sujato)). Rather than the object itself, it is the manner of attending and its repetition that are at issue.

Buddhist scriptures and treatises contain many terms for mental functions. Here, let us take up two of them.

One is the term just mentioned: attention, or *manasikāra* (作意). The *Abhidhammattha Saṅgaha*, a compendium summarizing Theravada doctrine, counts *manasikāra* as one of the seven mental factors common to every state of consciousness. The commentary by Bhikkhu Bodhi and others explains *manasikāra* as the factor that directs the mind toward an object, comparing it to a rudder that steers a ship toward its destination ([A Comprehensive Manual of Abhidhamma](https://birminghambuddhistvihara.org/assets/resources/course-books/comprehensive-manual-of-abhidhamma-Kh_ULYB.pdf), Chapter 2). Under this classification, *manasikāra* is operating even when one is pulled by greed or overcome by anger. Attention is always turned somewhere; what is in question is how it is directed.

The other is mindfulness, or *sati* (念). According to the same commentary, *sati* derives from a root meaning "to remember," and as a mental factor it refers to not letting the mind drift away from its object—not forgetting it. One of its manifestations is said to be "guarding." Unlike *manasikāra*, it is not classified as accompanying every state of consciousness, but is counted among the mental factors accompanying the kind of consciousness called "beautiful" (*sobhana*).

The scriptures compare mindfulness to a gatekeeper. A frontier citadel has six gates, and a wise gatekeeper keeps out strangers while letting in those who are known. The six gates are the six sense faculties such as the eyes and ears, and the gatekeeper is mindfulness, the discourse explains ([SN 35.245](https://suttacentral.net/sn35.245/en/sujato)). The tenth discourse of the *Majjhima Nikāya*, which teaches how to cultivate mindfulness, lists the body, feelings, mind, and phenomena (*dhammas*) as objects of observation. Feelings include both pleasant and painful ones ([MN 10](https://suttacentral.net/mn10/en/sujato)). That means it is not an exercise in selectively looking only at what feels pleasant.

In contemporary usage, *sati* is translated as "mindfulness" and is sometimes explained alongside metacognition, in the sense of stepping back to observe the movements of one's own mind. There is overlap. However, *sati* is originally a term tied to memory, carries a sense of direction regarding what to guard and what to turn away, and is taught in the scriptures as part of a training combined with ethical restraint, concentration, and wisdom. It cannot be replaced by a single word.

Let us set *manasikāra* and *sati* alongside machine attention. From here on, this is my own comparison. Insofar as it turns toward objects and determines which ones to take in and to what degree, machine attention resembles *manasikāra*. Nothing corresponding to *sati* is found in the Transformer's equations. Weights are calculated, applied, and passed on to the next layer. There is no gatekeeper in the blueprint watching where the weights are leaning at any given moment.

In the dialogue as well, there is a scene close to this second function. Asked how to step away from suffering, Ono prefaces his answer by saying it is strictly his own interpretation. Suffering arises from clinging strongly to the wish that things be as we want them to be. To step away from it, we train to see facts accurately and view ourselves objectively. Because the mind darts about on its own, the practices for understanding that nature and living with it are summarized as the Eightfold Path ([40:30–](https://www.youtube.com/watch?v=ZAilJ_NMISc&t=2430s)).

At the start of that explanation, Ono states that the Buddha taught only two things: the mechanism by which suffering arises, and the way to escape it. In the scriptures, there is a passage where the Buddha says, "Formerly and now, what I teach is suffering and the cessation of suffering" ([MN 22](https://suttacentral.net/mn22/en/sujato)). Translator Bhikkhu Bodhi has pointed out that reading this as "I teach *only* that" is a mistranslation ([Tricycle, 2013](https://tricycle.org/magazine/i-teach-only-suffering-and-end-suffering/)). It seems best to take Ono's phrasing as his own personal summary.

## Habits Are Built Through Repetition {#habit}

In the first section, I wrote that machine attention involves two things: parameters adjusted during training, and weights computed on each input.

During training, the model processes vast numbers of sentences, nudging its parameters slightly in the direction that reduces output error. Over an enormous number of repetitions, a tendency takes shape regarding which words to associate with which others. At inference time, this tendency is fixed. When a new sentence enters, the weights for that moment are computed from the tendency and the contents of the sentence. There is no one sitting there choosing the weights on the spot, yet neither are the weights fixed in advance.

We can think of a similar two-layer structure in human attention. This too is my own comparison. What attention turns toward at this very moment happens on the spot. Yet the habit of what easily draws us has been shaped by what we have repeatedly turned our attention toward up until now.

Two stories in the dialogue illustrate how such habits are built.

One is Ono's own story. He started his business out of a desire to make people happy. The total amount of happiness created could be measured by a number: revenue. From there it followed that the larger the number, the more valuable he was, until before he knew it, he was thinking solely about how to inflate the figures. Looking back, he says that at the time it felt like the right thing to do, and he could not notice anything strange about it ([4:30–](https://www.youtube.com/watch?v=ZAilJ_NMISc&t=270s)). In that recollection, what had become the target of his attention were metrics like revenue and market capitalization.

The other is host Fukuda's story. After putting the proceeds from selling shares into investments, the more he checked his brokerage screen, the more attached he became, sometimes opening it once an hour. He tried deleting the app, yet found himself still preoccupied with it, and says he dislikes becoming aware of that part of himself ([1:00:00–](https://www.youtube.com/watch?v=ZAilJ_NMISc&t=3600s)).

In neither story did the person choose their destination of attention from scratch. There were metrics evaluating companies, and tools allowing prices to be checked at any moment; by repeatedly turning toward them, the habit formed—that is how I read these accounts.

On how to break free, the word Ono uses repeatedly is "training." He says that even if people vary in natural aptitude, the ability to see things from multiple angles can be cultivated to some extent through training—like a muscle, it grows when used and weakens when unused ([1:07:30–](https://www.youtube.com/watch?v=ZAilJ_NMISc&t=4050s)). Regarding the practice of stepping away from suffering as well, he explains that it is not solved merely by reading about it; rather, like memorizing vocabulary, through repetition one's clinging gradually diminishes without one even noticing ([42:00–](https://www.youtube.com/watch?v=ZAilJ_NMISc&t=2520s)).

The scriptures' approach is also close to a skill or technique. The twentieth discourse of the *Majjhima Nikāya* teaches that when the mind turns toward an object giving rise to thoughts connected with greed or anger, one should first redirect it to another object connected with what is wholesome; if that settles the mind, good, and if not, it lays out a sequence of further steps in order ([MN 20](https://suttacentral.net/mn20/en/sujato)).

Machine training and human practice are not the same thing. Machine training is a calculation that minimizes an externally given error metric. The single point I want to place side by side here is this: the direction of attention in the moment involves tendencies built by prior repetition. If so, one way to alter a habit is to examine what we are repeatedly turning our attention toward.

From this perspective, another implication follows: we should not treat the direction of attention purely as a matter of personal attitude. What fills those repetitions is not decided by the individual alone. Institutions that evaluate people and companies by numbers, and tools engineered to make you want to open them again and again, sit on the side that manufactures habits of attention. On the critique that teaching calmness of mind as an individual technique ends up preserving the conditions that produce suffering, I took this up in [my article on reading *Capitalist Realism*](/blog/solarpunk-capitalist-realism-and-spirituality#buddhism).

## Where Does Gratitude Sit on the Path? {#gratitude}

In Ono's account, gratitude arose wherever attention turned. Where is gratitude placed in the Buddhist scriptures?

Early scriptures have several passages teaching gratitude—knowing a kindness done (*kataññutā*). A good person knows a kindness and feels grateful for it; a person who is not does not ([AN 2.32](https://suttacentral.net/an2.32-41/en/sujato)). Two kinds of people are rare in the world: one who initiates a kindness, and one who knows and appreciates a kindness received ([AN 2.119](https://suttacentral.net/an2.118-129/en/sujato)). In the *Sutta Nipāta*, the "Maṅgala Sutta" lists contentment and gratitude side by side among the highest blessings ([Snp 2.4](https://suttacentral.net/snp2.4/en/sujato)).

In these passages, gratitude is taught as a human virtue and as a blessing for the person who has it. It is not positioned as one of the stages leading to liberation from suffering.

There is a discourse that sets out the path to liberation as a chain of conditions. One discourse in the *Saṃyutta Nikāya* states that liberation has a supporting condition, and traces those conditions backward: the condition for liberation is dispassion; the condition for that is disenchantment; the condition for that is knowing and seeing things as they truly are; the condition for that is mental concentration. Tracing further back, it runs through happiness, tranquility, rapture, gladness, and faith, and the condition given for faith is suffering ([SN 12.23](https://suttacentral.net/sn12.23/en/sujato)). The sequence starts from suffering, passes through gladness, reaches concentration and insight, and from there moves toward letting go.

Gratitude does not appear as an item in this chain. What appears is gladness. And on how that gladness arises, another discourse states: a person who keeps their conduct upright has no regret; a person without regret has no need to wish "may gladness arise in me"; it is natural that gladness arises where there is no regret ([AN 11.2](https://suttacentral.net/an11.2/en/sujato)). Joy is written not as something to generate by trying, but as something that arises when the conditions are in place.

On the cause of suffering as well, the scriptural explanation is clear. The discourse teaching the Four Noble Truths places the origin of suffering in craving—continuing to thirst and want ([SN 56.11](https://suttacentral.net/sn56.11/en/sujato)). There is no explanation here that a lack of gratitude is the cause of suffering.

Setting these side by side makes clear that a single linear path—"if you notice, gratitude arises; if you are grateful, you are freed from suffering"—is not written in these scriptures, at least. Buddhism branched into many schools over its long history, and the place of gratitude differs across them. Even so, there is one overlap between Ono's way of speaking and the way the scriptures are written. In my reading, both treat gratitude or joy not as something one *ought* to generate, but as something that *occurs*. Ono's sequence was: attention turns, and there gratitude arises. The scripture writes: when the conditions are in place, gladness arises without needing to wish for it.

This sequence avoids a difficulty often carried by injunctions to be grateful. A person told "you should be grateful" can easily end up with one more reason to blame themselves for failing to feel grateful. For someone already suffering, that can become another form of suffering. Saying that if what attention turns toward changes, gratitude may arise, does not turn gratitude itself into a task.

The etymology of the Japanese word *arigatai* ("grateful / thankful") also comes to mind here. According to the dictionary, it originally came from *arigatashi*, meaning "hard to exist" or "rare." From there it developed the sense of being extraordinarily fine or precious, and only later spread as an expression of gratitude for another person's kindness ([Seisenban Nihon Kokugo Daijiten](https://kotobank.jp/word/%E6%9C%89%E9%9B%A3%E3%81%84-428214)). This is a shift in word meaning over time, not a description of the psychological sequence when a person feels grateful. Still, I find myself wanting to overlay this history—in which the sense of rarity came first and the sense of gratitude was added afterward—onto the relationship between attention and gratitude. At the end of the dialogue, Ono himself describes the encounter that day as *arigatasa* in the sense of something rare and unlikely to exist ([1:53:00–](https://www.youtube.com/watch?v=ZAilJ_NMISc&t=6780s)).

## Differences That Appear Side by Side {#difference}

We have placed machine attention and human attention side by side. What they share is that even when facing the same material, where weight is placed changes what gets drawn out—and that how weight is placed in the moment emerges from tendencies built by prior repetition.

There is also much to learn from the differences.

The first is the gatekeeper already mentioned. The attention calculation described here consists of dot products, normalization via softmax so the weights sum to 1, and weighted summation; it can be written out in equations from start to finish. Explaining it requires positing nothing that is aware of how the weights are leaning. Whether AI could have subjective experience is a separate question that cannot be settled here, but the attention calculation itself operates without awareness. The Theravada classification we looked at earlier counted a factor that keeps sight of where the mind is turned separately from the factor that directs the mind. From a taxonomy in which attention is operating even when one is pulled by greed, we can read the idea that for human beings, merely having attention directed somewhere is not enough. That is my reading.

The second is the yardstick used to judge whether weights are good or bad. For the paper's model, good weighting is weighting that reduces translation error. For the scriptures, good direction of the mind is direction that does not nourish defilements and reduces suffering. The question of where it is good to place weight cannot be separated from the question of *what for*. For a machine, that purpose is supplied from outside as a training objective. In the human case, what Ono and Fukuda described was how metrics like revenue or stock prices had quietly taken that seat without their noticing.

The third is that seeing the weights does not mean knowing the reason. Because attention weights can be plotted, they are sometimes used to explain what a model based its decision on. Against this, experiments examining tasks such as text classification have reported that the distribution of attention weights often did not serve as an explanation for the model's prediction—entirely different weight distributions could yield the same prediction ([Jain & Wallace, 2019](https://arxiv.org/abs/1902.10186)). There are counterarguments to that conclusion, and the debate continues. For humans too, knowing where one is looking is one thing, and knowing why one is drawn there is another. Fukuda notices himself opening the app. Even when he notices, the preoccupation does not stop.

Even so, being aware and being unaware are different states. Ono looked back on his time as an executive by saying he could not notice anything was off. Fukuda can see himself being preoccupied. If I borrow the scripture's metaphor, the citadel gate is still wide open, only now a gatekeeper has taken up post.

The paper's title declares that attention is all you need. Its substance was that a model built around attention, without recurrence or convolution, achieved the best translation scores of its time. For a human day, what I take from the Theravada classification and scriptures read here is a different question. Attention is always turned somewhere. Can we keep from losing sight of where it is turned right now? The scriptures teach practices for that alongside many other practices. Whether gratitude lies beyond it probably depends on the person. In Ono's case, there was a ceiling, greetings, and breath.

## References {#sources}

**Transformers and Attention Mechanisms**

- Ashish Vaswani et al., [Attention Is All You Need](https://arxiv.org/abs/1706.03762) (2017)
- Dzmitry Bahdanau, Kyunghyun Cho, Yoshua Bengio, [Neural Machine Translation by Jointly Learning to Align and Translate](https://arxiv.org/abs/1409.0473) (2014)
- Sarthak Jain, Byron C. Wallace, [Attention is not Explanation](https://arxiv.org/abs/1902.10186) (2019)
- Sarah Wiegreffe, Yuval Pinter, [Attention is not not Explanation](https://arxiv.org/abs/1908.04626) (2019)

**Buddhist Scriptures and Treatises**

- [MN 2 "All the Defilements"](https://suttacentral.net/mn2/en/sujato), [MN 10 "Mindfulness Meditation"](https://suttacentral.net/mn10/en/sujato), [MN 20](https://suttacentral.net/mn20/en/sujato), [MN 22](https://suttacentral.net/mn22/en/sujato)
- [SN 12.23](https://suttacentral.net/sn12.23/en/sujato), [SN 35.245](https://suttacentral.net/sn35.245/en/sujato), [SN 46.51](https://suttacentral.net/sn46.51/en/sujato), [SN 56.11](https://suttacentral.net/sn56.11/en/sujato)
- [AN 2.32](https://suttacentral.net/an2.32-41/en/sujato), [AN 2.119](https://suttacentral.net/an2.118-129/en/sujato), [AN 11.2](https://suttacentral.net/an11.2/en/sujato)
- [Snp 2.4 "Maṅgala Sutta"](https://suttacentral.net/snp2.4/en/sujato)
- Bhikkhu Bodhi (ed.), [A Comprehensive Manual of Abhidhamma](https://birminghambuddhistvihara.org/assets/resources/course-books/comprehensive-manual-of-abhidhamma-Kh_ULYB.pdf) (Buddhist Publication Society, first published 1993; explanations of *manasikāra* and *sati* are in Chapter 2)
- Bhikkhu Bodhi, [I Teach Only Suffering and the End of Suffering](https://tricycle.org/magazine/i-teach-only-suffering-and-end-suffering/) (Tricycle, Winter 2013)

The scriptural contents above are summarized by the author based on Bhikkhu Sujato's English translations published on SuttaCentral. Discourse numbering also follows the same site.

**Language**

- Seisenban Nihon Kokugo Daijiten, [Arigatai (有難い)](https://kotobank.jp/word/%E6%9C%89%E9%9B%A3%E3%81%84-428214) (Kotobank)

**Dialogue**

- M&A CAMP, ["When I Let Go, I Gained Everything": Learning "How to Let Go of Attachment" from an Enlightened Suit and a Former 10-Billion-Yen CEO](https://www.youtube.com/watch?v=ZAilJ_NMISc) (November 2025)

Statements made in the dialogue reflect the speakers' experiences and interpretations at the time of recording.

## Reference Video and Highlights {#videos}

### Tatsumitsu Ono, Suit, and Shun Fukuda — M&A CAMP (November 2025)

```youtube
ZAilJ_NMISc
"When I Let Go, I Gained Everything": Learning "How to Let Go of Attachment" from an Enlightened Suit and a Former 10-Billion-Yen CEO
```

[Watch the original video on YouTube](https://www.youtube.com/watch?v=ZAilJ_NMISc)

- [4:00: Looking back on the time spent focused solely on growing numbers](https://www.youtube.com/watch?v=ZAilJ_NMISc&t=240s)
- [12:30: Ceiling, greetings, breath—joy in small things](https://www.youtube.com/watch?v=ZAilJ_NMISc&t=750s)
- [17:00: When attention turns to small things, gratitude arises](https://www.youtube.com/watch?v=ZAilJ_NMISc&t=1020s)
- [40:30: How suffering arises, and training to step away from it](https://www.youtube.com/watch?v=ZAilJ_NMISc&t=2430s)
- [1:00:00: Checking a brokerage app over and over](https://www.youtube.com/watch?v=ZAilJ_NMISc&t=3600s)
- [1:07:30: Seeing things from multiple angles grows with training](https://www.youtube.com/watch?v=ZAilJ_NMISc&t=4050s)
- [1:53:00: *Arigatasa* in the sense of "hard to exist"](https://www.youtube.com/watch?v=ZAilJ_NMISc&t=6780s)
