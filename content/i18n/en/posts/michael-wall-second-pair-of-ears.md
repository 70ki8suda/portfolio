---
translationOf: "michael-wall-second-pair-of-ears"
sourceHash: "2013c7fc5553a39caf82bb4e7d82bb5dcd830991346a84e6fca96a9c07aeec52"
title: "Hearing Your Own Music for the First Time — Michael Wall’s Second Pair of Ears"
description: "Michael Wall had an AI listen to more than 500 of his recordings twice. His trumpet practice, reconstructions of improvised piano fingerings and experiments with silent film show how a transcription error can become a compositional choice."
---

A composer can write a piece, record it, release it and still have no idea what the people in it are saying.

In “Lucky,” a piece by dance composer Michael Wall, people describe harsh conditions in prison. Choreographer Lucky Kele asked Wall to arrange the words by ear, without a translation. Wall knew the subject. He finished the piece without knowing the words of each speaker. [“Lucky” on Remote Works](https://music.amazon.co.uk/albums/B07DWPYKY2)

Years later, Wall gave the recording to an AI and asked for a translation. He says it tentatively identified speech from several South African communities and used the release date to trace the commission back some two decades through his Gmail. The correspondence gave the system context for its English rendering.

A speaker of the languages in the recording would have to judge the translation. Even so, once Wall had a sense of what the familiar voices were saying, his own piece sounded different. It is one use for what he calls a second pair of ears in [his essay on GPT-6.3 Astra for professional musicians](https://x.com/sound4movement/status/2131466762399162531).

## Contents

- [Listening to 500 pieces twice](#catalogue)
- [Pitch can be measured. What about fingering?](#fingers)
- [Scoring an air conditioner](#score)
- [Stretching a minute of piano into eight](#stretch)
- [A friend at the mixing desk and a room full of dancers](#feedback)

## Listening to 500 pieces twice {#catalogue}

Wall earns a living distributing and licensing his music. Imagine trying to find an old piece for a particular dance. You want triple meter, with instruments entering one at a time. Even if the title escapes you, notes on meter, instrumentation and structure could narrow the search.

What happens if someone mislabels the meter? The choreographer never gets a chance to hear the piece. The more precisely the filter works, the more thoroughly it hides the mislabeled track.

Wall ran more than 500 of his compositions through GPT-6.3 Astra and had it listen to the entire collection again. In the process of identifying keys, tempos, meters, instruments and forms, it flagged several possible errors that could affect search results. As an early tester, Wall used [the audio and video capabilities described by OpenAI](https://openai.com/index/introducing-gpt-6-3-astra/) to check the records of his own working life.

Getting the same answer twice offers less independent support than agreement between two transcribers. Consider six eighth notes. Do you hear two groups of three or three groups of two? The melody and accompaniment may suggest different groupings. A choreographer might learn more from a timestamp marking where the interpretations diverge than from a change to a single meter label.

## Pitch can be measured. What about fingering? {#fingers}

Wall spends about half an hour a day on trumpet, playing long tones, lip slurs and scales. He already recorded his practice and listened back. He set up a practice folder in Codex for software to work on trumpet, piano and ear training. When he shared his recordings, he got suggestions about how long to rest between exercises as well as comments on pitch and tone.

As an undergraduate, Wall recorded ear training exercises on a Walkman, playing them himself and speaking the answers. Now his software gives him an interval to sing and estimates his pitch deviation in cents. A semitone in equal temperament spans 100 cents. You might name an interval correctly and still land a little flat when you sing it. You can check the difference against the recording.

On piano, even the right notes leave a question open. Revisit a short improvised phrase. Where did the thumb pass under? Did the left hand or the right pick up that note in the middle?

MIDI captured in Ableton Live from an 88-key controller can tell you which key went down and when. The note number stays the same whether the index or middle finger plays it. Wall asked for a 3D reconstruction in Blender using iPhone footage of his hands and the sound of the performance.

[The arpeggios and Satie’s Gnossienne No. 1 in Wall’s essay](https://x.com/i/article/2131455583412965376) explicitly label the motion and fingering as estimates. Even a richly detailed anatomical model can accommodate several plausible movements for a finger hidden behind a hand. Once you put the proposed fingering over the notes, you can put your own fingers on the keys in that order. Playing it again becomes a way to investigate what the camera missed.

## Scoring an air conditioner {#score}

In 1995, during his first year at Rutgers, Wall received an odd assignment from composer Daniel Goode. Find something that seems impossible to notate, write it down and perform it in class.

Wall chose the sound of an industrial ventilation system in a large room with passing foot traffic. The performers used a pump organ and a pair of shoes that clicked against the floor. Listen past the sources and a pattern emerges. A sustained sound runs beneath intermittent short ones. Another instrument and a moving body can reproduce that relationship.

Some thirty years later, Wall built a system that extracts features of frequency, loudness and timbre from recordings and uses them to shape images. At first it rendered a video for each piece. Eventually it responded to music as it played. His essay includes a demonstration with “heavens dust 3.”

Then he reversed the direction. What would the images sound like if read as music? He also tried a separate silent film. Changes in the picture could drive a synthesizer written in C++, or the system could produce [MusicXML](https://www.musicxml.com/publications/makemusic-recordare/notation-and-analysis/introduction/) for use in a notation program.

Imagine two players sustaining the same pitch and taking turns getting louder. If the thickness of a line records only their combined volume, the handoff might disappear. Play that line back on one instrument and you might hear one extraordinarily even tone. What you keep in the image can change the instrumentation of the next performance.

**For a transcriber, losing the second player is a mistake. For a composer, it may be the discovery of a part one person can play.**

## Stretching a minute of piano into eight {#stretch}

Wall has also experimented with training a model from scratch to generate raw audio from a small collection of his recordings. Much of the early output was so distorted that he could salvage little besides attacks for percussion. Eventually he could work toward particular tempos, meters and faint suggestions of harmonic motion.

“boldly go” began as a minute of piano-like sound made this way. Wall used [PaulStretch](https://github.com/paulnasca/paulstretch_cpp) to draw it out to eight minutes.

The next step is particularly revealing. Wall describes converting the stretched audio to MIDI in Ableton Live, then having AI compare the sound with the notes Live detected and revise them. An expanded string quartet arrangement can spread the material across seven parts, including detailed swells and fades. Render the performance to audio and it can go through the visualizer again.

Live can extract pitches from recordings of several simultaneous notes. It uses markers for attacks to decide where one note ends and another begins. Moving the markers before conversion affects where the resulting notes land. [Ableton Live 12 manual](https://www.ableton.com/en/manual/converting-audio-to-midi/)

Stretch even the attack of a piano note eightfold and the ear may struggle to place the next onset. A composer now has a choice. Should a single keystroke become one note again, or could a fluctuation audible inside it cue the entrance of another string player?

## A friend at the mixing desk and a room full of dancers {#feedback}

Hours in front of studio monitors tire the ears even at low volume. Wall uses Python audio analysis libraries and meters alongside repeated passes over a mix. On one occasion he came back from a break to a suggestion about the stereo width below 100 Hz that helped bring the mix together.

When he asks a friend what they think of a piece, Wall knows the answer will be particular to that friend. When he accompanies dancers, the response comes back immediately in the movements of a room full of people. He counts that feedback among the pleasures of working in dance.

Where would you divide the stretched piano sound? At the very point where a closer look at the waveform leaves you undecided, a dancer might take a step that makes you want to put the next beat there. In Wall’s account of what he can ask a machine to hear over and over, what stands out is the answer that comes only once, in the moment of accompaniment.
