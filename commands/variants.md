---
description: Make 3 variants of a video (different style, hook and pacing) so the user can pick one
argument-hint: <topic, or the path to an existing spec.json>
---

Use the `motionagentvideo` skill. Paths below are relative to its folder (`skills/motionagentvideo/` in this plugin).

Make 3 variants of:

$ARGUMENTS

Follow `references/scripting.md` § Variants:
- A, safe: the best-fitting style, a question hook, standard pacing.
- B, bold: a contrasting style, a contradiction or number hook, fast pacing.
- C, premium or a different audience: a calm style or a character-led version, a story hook.

If the input is an existing spec, at minimum re-render it in 3 different styles (`--style`).
Save each variant in `video/<slug>/variant-a|b|c/`. Render a still at the same second for all three
and join them into one comparison image (ffmpeg hstack), then render the MP4 of the variant the user picks
(or all three if asked). Finish with a table: variant, style, hook, length, path.
