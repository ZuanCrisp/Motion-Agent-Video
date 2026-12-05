---
description: Show the 24 styles, or build a custom style from the user's brand colors and fonts
argument-hint: [empty | style id | brand description: colors, fonts, mood]
---

Use the `motionagentvideo` skill.

Paths below are relative to the `motionagentvideo` skill folder (`skills/motionagentvideo/` in this plugin).

Input: $ARGUMENTS

- Empty: show the style table from `references/styles.md`
  and point to `/motionagentvideo:template` for the 43 ready templates. Offer a gallery render:
  `node scripts/gallery.mjs <spec.json>` (one still per style).
- A style id: describe that style and render one sample still with
  `examples/why-is-the-sky-blue/spec.json --style <id> --still 2.5`.
- A brand or mood description: build a custom `style` object (base plus color, font and motion overrides),
  check text contrast against the background, show the JSON and render one sample still.
