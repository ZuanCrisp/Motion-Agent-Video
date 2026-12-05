# Script, pacing, characters and variants

## Hook formulas (first 3 seconds)

Pick one and fit it to the topic:

| Formula | Example |
|---|---|
| A question everyone has wondered about | "Why does the Moon seem to follow you?" |
| Contradict a common belief | "Everest is not the tallest mountain. Really." |
| A surprising number | "Sharks are older than trees." |
| A challenge | "Only 1 in 10 people get this right." |
| Start in the middle of the action | "In 1815, summer simply did not arrive…" |
| The viewer's problem | "Your coffee always tastes bitter? Here's why." |

The on-screen hook is 3 to 7 words (a `hook` or `textPunch` scene); highlight one key word with `highlight`.

## Pacing

- Casual English narration runs about **2.5 words per second**. Other languages differ (Indonesian about 2.3, Spanish about 2.7); adjust.
- Scene length ≈ words ÷ 2.5 + 0.8 seconds (breath plus entrance animation). Minimum 2.5 seconds.
- Change the visual every 3 to 6 seconds. A Short works best with 6 to 10 scenes.
- At most about 12 words on one card; leave the rest in `vo`.
- End with a payoff (the answer or conclusion) and a short call to action.

## Language and tone

- Default: write in the user's language, plain and friendly ("you", "we", "turns out").
- Follow the user's request: formal, slang, a regional language, English, and so on.
- Short sentences. One idea per scene. Explain any jargon.
- Facts and numbers must be accurate. Use "about" or "estimated" for approximate figures.

## Characters

- Give a character a job in the scene: a host who introduces (`wave`, `talk`), a pointer who directs the eye (`point` toward the number or object), a reactor (`shrug`, `surprised`, `cheer`).
- Movement should mean something: walk toward the thing you explain next, run when the topic is speed, sit when the pace slows.
- Keep dialog lines short (3 to 10 words). A bubble with 20 words is a paragraph, not a line.
- Two characters with different looks read better than two similar ones; `robo` and a human preset is an easy pair.
- Standing characters go to the left or right of the caption pill, or above it. Check with a still.

## Variants ("other possibilities")

When the user asks for options, is unsure, or the prompt is open, make 3 variants that
really differ, not just recolored:

| Variant | Visual style | Hook angle | Pacing |
|---|---|---|---|
| A: safe | the style that fits the topic best | question | standard (~35 s) |
| B: bold | a contrasting style (for example `comic-halftone`, `breaking-news`) | contradiction or surprising number | fast (~25 s, more `textPunch`) |
| C: premium or a different audience | `minimal-swiss`, `luxury-gold` or `kids-play`; or a character-led version | story | calmer (~45 s) |

Quick way: the same spec with a different `--style` (props use `@...` tokens).
Full way: three spec files with different hooks and scene orders.
Show the user: the variant name, one sentence on how it differs, and a still or MP4 of each.

## Checklist before rendering

- [ ] Hook within 3 seconds, with a highlighted word
- [ ] Every scene has `vo` (or is silent on purpose)
- [ ] No card with more than about 12 words
- [ ] Props and characters stay out of the caption band and inside the frame
- [ ] Numbers and facts are checked
- [ ] The outro has a call to action (follow, comment, buy, save)
