---
description: Change a video with one plain sentence ("the moon bigger, give it a face, the car slower")
argument-hint: <what to change> [path to spec.json]
---

Use the `motionagentvideo` skill. Change request: $ARGUMENTS

1. Find the spec: the path given, or the most recent `video/*/spec.json` in the working folder.
2. Split the sentence into separate changes. Map each one to a spec edit with
   `${CLAUDE_PLUGIN_ROOT}/skills/motionagentvideo/references/revisions.md`. Change nothing else.
3. Check with `node ${CLAUDE_PLUGIN_ROOT}/scripts/render.mjs <spec> --sheet` (or `--still` at the changed moments) and look at it.
4. Render the MP4 again and reply with one line per change ("Moon: 1.6× larger with a face. Car: 50% slower.").
