---
description: Build a ready-to-paste video prompt by answering 5 quick questions (format, length, style, details)
argument-hint: [optional topic]
---

Use the `motionagentvideo` skill. Topic so far: $ARGUMENTS

Paths below are relative to the `motionagentvideo` skill folder (`skills/motionagentvideo/` in this plugin).

Ask the brief from `references/brief.md` in one message:
topic, audience, format (9:16 / 16:9 / 1:1 / 4:5), length (15 s / 30 s / 60 s / 2 to 3 min),
visual style (4 to 6 options that fit the topic, or a reference), and optional details
(objects, camera feel, mood, brand, sound).

When the user answers, write the **ready prompt** in a code block (format in brief.md § The ready prompt)
so they can copy it into any chat agent. Then ask: "Make it now?" If yes, continue with SKILL.md Stage 2 (three concepts).
