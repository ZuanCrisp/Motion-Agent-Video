---
description: Make a motion graphics or explainer video from a prompt (script → storyboard → MP4)
argument-hint: <topic or video prompt> [style] [ratio] [length]
---

Use the `motionagentvideo` skill to make a video from this request:

$ARGUMENTS

Steps:
1. Read `${CLAUDE_PLUGIN_ROOT}/skills/motionagentvideo/SKILL.md` and `references/spec-schema.md`.
2. Pick a template from `references/templates.md` and a style from `references/styles.md`
   (the user's request always wins over defaults). State your assumptions in one to three lines.
3. Write the script and the spec JSON at `video/<slug>/spec.json` in the user's working folder.
4. Render stills to check: `node ${CLAUDE_PLUGIN_ROOT}/scripts/render.mjs video/<slug>/spec.json --still <3-4 times>`,
   look at them, fix overlaps and anything cut off.
5. Render the MP4: `node ${CLAUDE_PLUGIN_ROOT}/scripts/render.mjs video/<slug>/spec.json`.
6. Report the MP4 path, style, length and scene count, then offer a style variant or a 16:9 version.
