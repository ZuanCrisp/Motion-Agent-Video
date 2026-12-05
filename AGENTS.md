# AGENTS.md: motionagentvideo

Instructions for coding agents (Codex, Cursor, Antigravity, Gemini CLI, Claude Code and others) that open this repo.

When the user asks for a video, follow `skills/motionagentvideo/SKILL.md`. It covers the whole flow:
what the user wants → template → script → `spec.json` → check stills → render MP4.

Read these before writing a spec:
- `skills/motionagentvideo/references/spec-schema.md`: every scene type, props, characters, dialog, 3D and safe zones
- `skills/motionagentvideo/references/templates.md`: 28 video outlines
- `skills/motionagentvideo/references/styles.md`: 16 styles and how to build a custom one
- `skills/motionagentvideo/references/scripting.md`: hooks, pacing, characters and variants

Commands:
```
npm install && npx playwright install chromium        # once; needs ffmpeg on PATH
node scripts/render.mjs <spec.json> --still 1,6,12     # check frames
node scripts/render.mjs <spec.json> [--style <id>] [--out result.mp4]
node scripts/build-preview.mjs <spec.json> --out preview.html
node scripts/gallery.mjs <spec.json>                   # one still per style
```

Do not change the engine files (`engine/*.js`) for a single video. Use the spec or a `style` override.
Engine changes are fine when the user asks for a new feature. Afterwards, re-render `examples/*/spec.json` to make sure nothing broke.
New scene types and props can be added without touching the core: see `MotionAgent.registerScene` and `MotionAgent.registerProp` in `engine/character.js` for a worked example.
