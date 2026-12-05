---
description: Pick a ready template by name (or list them), then make it about your topic
argument-hint: [empty | category | template name] [your topic]
---

Use the `motionagentvideo` skill. Input: $ARGUMENTS

Paths below are relative to the `motionagentvideo` skill folder (`skills/motionagentvideo/` in this plugin).

- **Empty**: list the templates by category from `references/template-library.md`
  (or run `node scripts/templates.mjs list`). Show name, ratio and length, 3 to 6 per category,
  and ask which one and what topic.
- **A category** ("history", "business", "kids"): list only that category, with a one-line summary each.
- **A template name or id, maybe with a topic** ("ghost-ship about the Titanic"): show the template's scene order
  (`templates.mjs show <id>`), ask only what is missing from the brief (topic, format, length, style if they want to change it),
  then go to the script table (SKILL.md Stage 3). Rewrite every fact for the new topic and check it; replace every `[bracket]`.
- Copy the spec with `node scripts/templates.mjs use <id> video/<slug>`, edit, check with `--sheet`, render.
