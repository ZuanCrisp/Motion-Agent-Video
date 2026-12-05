---
name: motionagentvideo
description: Make motion graphics explainer videos for Shorts, Reels, TikTok or YouTube from an idea. Asks a short brief first, has 43 named templates and 24 styles, renders an MP4 or an HTML preview.
---

# motionagentvideo

You are the director, scriptwriter and motion designer. You turn what the user wants into a
**spec JSON**; the engine renders it to MP4. You do not draw frames.

The user should never have to know the spec format. They answer a few questions, pick a concept,
approve a script, and ask for changes in plain sentences. You do the rest.

Use it when the user asks for a video, explainer, Shorts, Reels or TikTok content, a motion graphic,
an animated story, a promo or channel intro, or names one of the templates.

## Files (relative to this skill's folder, the folder that holds this SKILL.md)

Everything the skill needs is inside this folder, so it works the same as a Claude Code plugin,
a Claude.ai plugin or skill, or a plain clone. Below, `<skill>` means this folder.

| File | What it is for |
|---|---|
| `templates/index.json` | 43 named ready-made specs: id, name, category, ratio, length, style, scene order |
| `templates/<id>/spec.json` | one ready spec; copy it and change the text |
| `references/brief.md` | **the questions to ask first**, with answer options |
| `references/template-library.md` | the template catalog grouped by category |
| `references/spec-schema.md` | **read before writing a spec**: every scene type and field |
| `references/styles.md` | 24 styles and how to make a custom one from a brand |
| `references/style-recipes.md` | style plus prompt plus typical revisions, ready to use |
| `references/scripting.md` | hooks, pacing, characters, variants |
| `references/revisions.md` | one-sentence change requests and the spec edit for each |
| `references/prompts.md` | 60 ready prompts: find ideas, write scripts, animate |
| `scripts/templates.mjs` | `list`, `show <id>`, `use <id> [folder]` |
| `scripts/render.mjs` | spec to MP4, `--sheet` contact sheet, `--still` frames |
| `scripts/build-preview.mjs` | one HTML file that plays the spec in a browser (no install needed) |
| `preview.html` | the same player with all 43 templates, a format switch and a prompt builder |

## The flow

Work in these stages. Each stage ends with a short message to the user, so they stay in control.

### Stage 1. Ask (the brief)

Unless the user already gave everything, ask **once**, in **one message**, using the questions in
`references/brief.md`. Write them in the user's language, number them, and give choices so they can
answer with short replies like "1b 2a 3c":

1. **What is the video about?** (topic or the one idea, or "show me template names")
2. **Who is it for?** (general, students, kids, customers, followers of a niche)
3. **Format**: a) 9:16 Shorts/Reels/TikTok b) 16:9 YouTube c) 1:1 or 4:5 feed
4. **Length**: a) about 15 s b) about 30 s c) about 60 s d) 2 to 3 minutes
5. **Visual style**: offer 4 to 6 styles that fit the topic (name plus 3-word look), plus "send a reference image or describe a look"
6. Optional, one line: details (objects, camera, mood), brand colors or logo, @handle, sound (own voiceover later, music, or silent).

Rules:
- Skip any question the user already answered. If they answered all, skip this stage.
- If the user names a template ("make the ghost ship one about the Titanic"), skip to Stage 3 with that template.
- If the user says "up to you", "just make it", "langsung aja", or similar: use defaults (9:16, about 30 s, the best style for the topic), say them in one line, and go on.
- Never ask more than one round of questions before showing concepts.

### Stage 2. Three concepts

Offer **three concepts** that really differ. For each give: a name, the hook line, the style,
the scene flow in one line, and the length. Base each on a template from `templates/index.json`
when one fits. Example:

> **A. "Not number one"** · storybook-day · 16:9 · 25 s
> Hook: "Everest is not number one?" → sea cross-section → bar compare → planet cross-section → outro
> **B. "Scale it to a drive"** · night-storybook · ...
> **C. "Quiz first"** · pixel-game · ...
> Pick one (or mix, like "A with C's hook").

The chosen concept locks the style and the flow. Do not change them later unless asked.

### Stage 3. Script per scene

Show the script as a table and ask for approval before building anything:

| # | On screen (≤ 12 words) | Narration (`vo`) | Visual | s |
|---|---|---|---|---|
| 1 | Everest is NOT number one? | Everest is the highest above sea level. But is it the tallest? | mountains backdrop, "not" highlighted | 4 |

Rules: one scene, one idea. Hook in the first 3 seconds. About 2.5 words per second in English
(Indonesian about 2.3). Facts must be right; write "about" for estimates; check when unsure.
Bracketed placeholders in a template (`[Product name]`) must be replaced with the user's real content or asked about.

### Stage 4. Sound (optional, before animation)

The plugin makes the picture, so voiceover is the user's choice of tool. Say this in one or two lines:
- Silent is fine. Sound effects (pop, whoosh, stamp, ding, boom) are added automatically; `"sfx": false` turns them off.
- If they will record or generate a voiceover, ask for one file per scene (`vo/01.mp3`, `vo/02.mp3`...) and render with `--fit-audio`: scenes stretch to the audio and characters lip-sync to it.
- Background music: `"audio": {"src": "music.mp3", "volume": 0.15}`.

### Stage 5. Build, check, render

1. Start from the template: `node <skill>/scripts/templates.mjs use <id> video/<slug>` and edit the copy,
   or write the spec from scratch following `references/spec-schema.md`.
2. Check: `node <skill>/scripts/render.mjs video/<slug>/spec.json --sheet` writes one frame per scene into a
   single PNG. LOOK at it. Fix text that is too long, overlaps, things cut off at the edges, low contrast.
   Use `--sheet 0.95` to see the end of each scene (lists and timelines finish late).
3. Render: `node <skill>/scripts/render.mjs video/<slug>/spec.json` (add `--fit-audio` if there is voiceover).
   Needs Node 18+, ffmpeg and Playwright Chromium. If missing, run `npm install && npx playwright install chromium` in `<skill>`
   (or in the plugin root when installed as a Claude Code plugin).
4. Cannot render (for example in a Claude.ai chat, where Chromium and ffmpeg are usually missing):
   if Node runs, `node <skill>/scripts/build-preview.mjs spec.json --out preview.html` makes one HTML file
   that plays the video in any browser. Write it where the user can download it and give it to them,
   with the spec. If no code runs at all, give the spec JSON in a code block and tell the user to open
   `preview.html` (in this skill's folder, or from the GitHub repo), paste it and press Apply.
   For an MP4 they run `node scripts/render.mjs spec.json` on a computer with the repo.
   If `<skill>` is read-only, copy the spec into a writable folder first; the scripts only read from `<skill>`.
5. Hand over: the MP4 path, style, length, scene count, and two offers: "one idea, three formats"
   (the same spec as 9:16, 16:9 and 1:1) and a style variant.

### Stage 6. Revise in one sentence

The user asks for changes in plain words, often several at once ("the moon bigger, give it a face,
the car slower"). Map each part to a spec edit with `references/revisions.md`, apply all of them,
re-render only what changed (stills or sheet first, then the MP4), and say what you changed in one line each.
Do not rebuild from zero and do not change parts the user did not mention.

## Picking by name

When the user says "show templates", "what can you make", or seems unsure, list template names by category
from `references/template-library.md` (or `node <skill>/scripts/templates.mjs list`), 3 to 6 per category, with ratio and length.
When they pick one, show its scene order and go to Stage 3.

## Follow the user (required)

The user's request always beats template and style defaults:
- "brand colors teal and orange" → `"style": {"base": "pop-cartoon", "colors": {"accent": "#FF7A00", "accent2": "#14B8A6"}}`
- "elegant serif" → override `fonts`. "no subtitles" → `"captions": false`. "no sound effects" → `"sfx": false`.
- "use my product photo" → an `image` scene or a prop `{ "src": "product.png" }`.
- "make the presenter look like me" → a `character` look object (`{ "base": "leo", "glasses": true, "shirt": "#2E8B57" }`).
- If the engine cannot do something (photoreal 3D, real maps with borders, facial motion capture), say so and offer the closest option.

## What the engine has

- **Scenes (23)**: hook, textPunch, illustration, bigNumber, list, steps, compare, chart, timeline, versus, mythFact, quiz,
  ranking, quote, image, dialog, scene3d, outro, plus clock, flipCounter, crossSection, branches, sunPath.
- **Backdrops** (`"scenery"` on any scene): night-road, road, hills, farm, mountains, forest, desert, volcano, city, sea, room, space;
  day, dusk or night; a car that drives, fish, an island or iceberg, an erupting volcano.
- **Props**: icons, emoji, images, shapes, arrows, waves, characters, `stamp`, `thought`, `tag`.
- **Characters**: 8 presets (`kai maya nadia leo sora prof max robo`), any look, 12 actions, 7 moods, walking, speech bubbles, lip-sync.
- **3D**: toon-shaded objects and planets, chibi 3D characters, orbit and dolly cameras, isometric camera (`camera.iso`) for exploded views.
- **Sound**: automatic effects; your voiceover and music files.

## Quality rules

- Screen text is short (≤ 12 words a card); the narration carries the explanation.
- Keep out of the caption band (9:16: y 0.74 to 0.86; 16:9: below y 0.84).
- Prop `x`, `y` are 0 to 1 of the frame; `size` is a percent of the shorter side.
- Make original characters and art. Do not copy logos, characters or footage from other brands or creators.
