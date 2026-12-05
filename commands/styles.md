---
description: Show the 16 styles and 28 templates, or build a custom style from the user's brand
argument-hint: [empty | style id | brand description: colors, fonts, mood]
---

Use the `motionagentvideo` skill.

Input: $ARGUMENTS

- Empty: show the style table from `${CLAUDE_PLUGIN_ROOT}/skills/motionagentvideo/references/styles.md`
  and a short list of the 28 templates from `references/templates.md`. Offer a gallery render:
  `node ${CLAUDE_PLUGIN_ROOT}/scripts/gallery.mjs <spec.json>` (one still per style).
- A style id: describe that style and render one sample still with
  `${CLAUDE_PLUGIN_ROOT}/examples/why-is-the-sky-blue/spec.json --style <id> --still 2.5`.
- A brand or mood description: build a custom `style` object (base plus color, font and motion overrides),
  check text contrast against the background, show the JSON and render one sample still.
