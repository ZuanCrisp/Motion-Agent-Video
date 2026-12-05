# AGENTS.md: motionagentvideo

Instructions for coding agents (Codex, Cursor, Antigravity, Gemini CLI, Claude Code and others) that open this repo.

When the user asks for a video, follow `skills/motionagentvideo/SKILL.md`. In short:

1. **Ask first** (one message): topic, audience, format, length, visual style, optional details. Questions and options: `skills/motionagentvideo/references/brief.md`.
2. **Offer three concepts** (name, hook, style, scene flow, length), each based on a template in `skills/motionagentvideo/templates/index.json`. Wait for the pick.
3. **Show the script** per scene (on-screen text, narration, visual, seconds). Wait for OK.
4. **Sound**: silent with automatic sound effects, the user's music, or the user's own voiceover files.
5. **Build** from the template, **check** with a contact sheet, **render** the MP4.
6. **Revise** from plain sentences with `skills/motionagentvideo/references/revisions.md`.

Read these before writing a spec:
- `skills/motionagentvideo/references/spec-schema.md`: every scene type, props, backdrops, characters, dialog, 3D, sound, safe zones
- `skills/motionagentvideo/references/template-library.md`: 43 ready templates by category
- `skills/motionagentvideo/references/styles.md` and `style-recipes.md`: 24 styles and how to use them
- `skills/motionagentvideo/references/scripting.md`: hooks, pacing, characters, variants
- `skills/motionagentvideo/references/prompts.md`: 60 prompts to offer when the user is stuck

Everything the skill uses (engine, templates, scripts, examples, preview) lives in `skills/motionagentvideo/`.

Commands (from the repo root):
```
npm install && npx playwright install chromium   # once; needs ffmpeg on PATH
node skills/motionagentvideo/scripts/templates.mjs list   # templates by category
node skills/motionagentvideo/scripts/templates.mjs use <id> video/<slug>   # copy a template to edit
node skills/motionagentvideo/scripts/render.mjs <spec.json> --sheet   # one frame per scene in one PNG, to check
node skills/motionagentvideo/scripts/render.mjs <spec.json> [--style <id>] [--out result.mp4] [--fit-audio]
node skills/motionagentvideo/scripts/build-preview.mjs <spec.json> --out preview.html
node skills/motionagentvideo/scripts/gallery.mjs <spec.json>   # one still per style
```

Do not change the engine files (`skills/motionagentvideo/engine/*.js`) for a single video. Use the spec or a `style` override.
Engine changes are fine when the user asks for a new feature. Afterwards, re-render `examples/*/spec.json` and a few `templates/*/spec.json` (both in the skill folder) with `--sheet` to make sure nothing broke.
New scene types, props and icons can be added without touching the core: `MotionAgent.registerScene`, `registerProp` and `registerIcon` (see `skills/motionagentvideo/engine/scenery.js`).
