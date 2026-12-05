# The brief: what to ask before making a video

Ask these in **one message**, in the user's language, numbered, with lettered options so the user can
reply "1 ice floating, 2a, 3a, 4b, 5c". Skip anything they already said. Never ask a second round
before showing the three concepts.

## Message to send (English version; translate it)

> Before I start, five quick picks (answer with the letters, or "up to you"):
>
> **1. What is it about?** The topic or the one idea. Not sure? Say "show templates" and I'll list them by name.
>
> **2. Who is it for?**
> a) everyone (general audience) b) students c) kids d) customers / buyers e) a niche: ___
>
> **3. Format**
> a) 9:16 vertical (TikTok, Reels, Shorts) b) 16:9 horizontal (YouTube) c) 1:1 square d) 4:5 feed
>
> **4. Length**
> a) about 15 s b) about 30 s c) about 60 s d) 2 to 3 min
>
> **5. Visual style** (pick one or describe a look / send a reference)
> a) [style 1]: [3-word look] b) [style 2]: ... c) [style 3]: ... d) [style 4]: ...
>
> **Optional, one line**: things that must appear (objects, a character, your product), camera feel
> (calm, fast, zooming in), mood, brand colors or logo, @handle, sound (silent, music, or your own voiceover later).

Fill question 5 with 4 to 6 styles that fit the topic, taken from the table below.

## Style menu by topic

| Topic | Offer these styles |
|---|---|
| Science, "why does X happen" | `pop-cartoon` (bright, bold, playful) · `night-storybook` (flat night landscapes) · `storybook-day` (sunny flat illustration) · `low-poly` (soft geometric 3D look) |
| Space, astronomy | `night-science` (dark, stars, glow) · `night-storybook` · `holo-hud` (sci-fi screen) · `low-poly` |
| History, kingdoms, legends | `royal-manuscript` (gold on indigo) · `history-archive` (old paper) · `vintage-map` (sepia map) · `painted-dusk` (dramatic dusk) |
| Disasters, deep time, volcanoes | `painted-dusk` · `night-science` · `holo-hud` |
| Geography, travel, nature | `storybook-day` · `vintage-map` · `calm-nature` (soft greens) · `paper-collage` (cut paper) |
| Animals, quirky facts | `paper-collage` · `storybook-day` · `pop-cartoon` · `comic-halftone` (comic dots) |
| Mystery, unsolved | `night-science` · `history-archive` · `comic-halftone` |
| "What if" simulations, tech | `holo-hud` · `cyber-neon` (neon, scanlines) · `minimal-swiss` (clean grid) |
| News, trending | `breaking-news` (red, black, yellow) · `neo-brutal` (hard shadows) · `minimal-swiss` |
| Business, product, promo | `neo-brutal` · `retro-pastel` (pastel, checker) · `luxury-gold` (black and gold) · `minimal-swiss` |
| Tutorials, tips | `school-notebook` (ruled paper, handwriting) · `pop-cartoon` · `neo-brutal` |
| Kids | `kids-play` (rainbow, round) · `storybook-day` · `pop-cartoon` |
| Religion, reminders | `islamic-serene` (cream, green, gold) · `calm-nature` · `luxury-gold` |
| Motivation, sports | `sport-energy` (black and neon) · `neo-brutal` · `luxury-gold` |
| Gaming, quizzes | `pixel-game` (8-bit) · `cyber-neon` · `pop-cartoon` |

If the user describes a look in words ("3D realistic", "anime", "like a children's book", "dark and cinematic"),
pick the nearest style and say what is different. This engine draws flat vector art, toon 3D and paper styles;
it does not make photoreal or anime-painted frames. Offer the closest: "toon 3D (`low-poly` + `scene3d`)",
"bold cel look (`comic-halftone`)", "storybook (`night-storybook`/`storybook-day`)".

If they send a reference image, read its palette and fonts and build a custom style
(`"style": {"base": "...", "colors": {...}, "fonts": {...}}`; see `styles.md`).

## Defaults when the user says "up to you"

| Question | Default |
|---|---|
| Audience | general |
| Format | 9:16 |
| Length | about 30 s (6 to 8 scenes) |
| Style | first row of the style menu for the topic |
| Sound | silent with automatic sound effects |

State the defaults in one line ("Going with 9:16, about 30 s, `night-storybook`, silent with sound effects.") and continue.

## Length → number of scenes

| Length | Scenes | Words of narration |
|---|---|---|
| ~15 s | 3 to 4 | ~35 |
| ~30 s | 6 to 8 | ~70 |
| ~60 s | 10 to 14 | ~140 |
| 2 to 3 min | 20 to 35 | 300 to 450; split into chapters with a `textPunch` between them |

## The ready prompt (Racik Prompt)

After the answers, you can restate everything as one prompt. Show it when the user wants to reuse it
in another chat or agent. Format:

```
Make a [length] [format] video about [topic] for [audience].
Style: [style id] ([look]). Details: [objects], camera [feel], mood [mood].
Hook: [hook line]. Flow: [scene 1] → [scene 2] → ... → outro with "[call to action]".
Brand: [colors / logo / @handle]. Sound: [silent + sound effects | music file | my voiceover per scene].
```

Example:

```
Make a 30-second 9:16 video about why ice floats for students.
Style: pop-cartoon (bright, bold, playful). Details: an iceberg, molecules, fish under a frozen lake; camera calm; mood curious.
Hook: "Ice is solid. So why does it float?" Flow: hook → iceberg 90% under water → weight per liter bars → molecules with gaps → fish under the ice → outro "Follow for more".
Brand: @myhandle. Sound: silent + sound effects.
```
