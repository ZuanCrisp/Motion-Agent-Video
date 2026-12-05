---
name: motionagentvideo
description: Turn an idea into a motion graphics or cartoon explainer video (MP4, or an HTML preview when no renderer is available) for Shorts, Reels and TikTok (9:16), YouTube (16:9) or feeds (1:1, 4:5). Asks a short brief first (topic, audience, format, length, style), offers three concepts, gets the script approved, builds, then takes one-sentence revisions. 43 named ready templates (science, space, history, mystery, animals, geography, news, quiz, kids, story, promo, intro, 3D), 24 visual styles, illustrated backdrops, 2D characters with lip-sync and dialog, toon 3D and automatic sound effects. Use when the user asks to make a video, explainer, Shorts, Reels or TikTok content, motion graphic, animated story, promo or channel intro, or names a template.
---

# motionagentvideo (skill entry point for uploads)

This file lets the repo work as an uploaded skill (for example the GitHub "Download ZIP" uploaded to
Claude.ai as a custom skill). The full instructions are in
`skills/motionagentvideo/SKILL.md` in this same folder: **read it first** and follow it. All paths
there are relative to this folder.

## The flow in one screen

1. **Ask** in one message (skip what the user already said): topic, audience, format (9:16 / 16:9 / 1:1 / 4:5),
   length (15 s / 30 s / 60 s / 2 to 3 min), visual style (offer 4 to 6 that fit), optional details.
   Questions and style menu: `skills/motionagentvideo/references/brief.md`. "Up to you" → defaults: 9:16, 30 s, best style for the topic.
2. **Three concepts**, each based on a template from `templates/index.json`: name, hook, style, scene flow, length. Wait for the pick.
3. **Script table** per scene: on-screen text (≤ 12 words), narration, visual, seconds. Wait for OK.
4. **Sound**: silent with automatic sound effects, the user's music, or their own voiceover files later.
5. **Build** the spec JSON (start from `templates/<id>/spec.json`; schema in `skills/motionagentvideo/references/spec-schema.md`).
6. **Deliver**, depending on what this environment can run:
   - Node + ffmpeg + Playwright Chromium available: `node scripts/render.mjs spec.json --sheet` to check, then `node scripts/render.mjs spec.json` for the MP4.
   - Only Node available: `node scripts/build-preview.mjs spec.json --out preview.html` (no dependencies), and give the user the HTML file. It plays the video in any browser.
   - No code execution: give the spec JSON in a code block and tell the user to open `preview.html` from the repo, paste it, and press Apply. To get an MP4 they run `node scripts/render.mjs spec.json` on their computer.
7. **Revise** from plain sentences ("the moon bigger, give it a face, the car slower") with `skills/motionagentvideo/references/revisions.md`.

## Picking by name

"Show me the templates" → list names by category from `skills/motionagentvideo/references/template-library.md`.
"Use ghost-ship for the Titanic" → load `templates/ghost-ship/spec.json`, keep the scene order, rewrite every fact, check them.
