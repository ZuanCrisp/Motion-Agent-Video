---
description: Make a video from an idea. Asks a short brief first, offers 3 concepts, shows the script, then renders the MP4
argument-hint: [topic or idea] [style] [ratio] [length]  (or leave empty and answer the questions)
---

Use the `motionagentvideo` skill (`${CLAUDE_PLUGIN_ROOT}/skills/motionagentvideo/SKILL.md`). Request:

$ARGUMENTS

Follow the flow in SKILL.md:
1. **Ask**: send the brief from `references/brief.md` in one message, in the user's language, skipping what the request already answers.
   If the user said "just make it" or similar, use the defaults and say them in one line.
2. **Three concepts**: name, hook, style, scene flow, length. Base them on templates in `${CLAUDE_PLUGIN_ROOT}/templates/index.json`. Wait for the pick.
3. **Script table**: on-screen text, narration, visual, seconds per scene. Wait for OK or changes.
4. **Sound**: one or two lines on voiceover (bring your own, per-scene files), music, and the automatic sound effects.
5. **Build and check**: start from the template (`node ${CLAUDE_PLUGIN_ROOT}/scripts/templates.mjs use <id> video/<slug>`),
   edit it, run `node ${CLAUDE_PLUGIN_ROOT}/scripts/render.mjs video/<slug>/spec.json --sheet`, look at the sheet, fix problems.
6. **Render** `node ${CLAUDE_PLUGIN_ROOT}/scripts/render.mjs video/<slug>/spec.json`, report path, style, length, scene count,
   and offer the same video in 16:9 and 1:1, or another style.
7. Changes come as plain sentences: apply them with `references/revisions.md`.
