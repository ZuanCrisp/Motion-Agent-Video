# motionagentvideo

A Claude Code plugin that turns one sentence into a motion graphics MP4.
The agent writes the script, picks a template and a style, lays out the scenes and renders the video.
Characters can walk, point and talk, two of them can hold a conversation, and some scenes can be 3D.
There is also a prompt version for ChatGPT, Gemini and other chat agents.

<p align="center">
  <img src="docs/demo.gif" width="300" alt="Clip from the example video: How far away is the Moon?, with a waving character, a 3D Earth and Moon, and a dialog between two characters">
</p>

<p align="center">
  Made from <a href="examples/moon-trip/spec.json">one spec file</a>.
  Full 37-second video: <a href="docs/demo-moon-trip.mp4">docs/demo-moon-trip.mp4</a>
</p>

## From prompt to MP4

You tell the agent:

```
/motionagentvideo:create 35-second short "how far away is the Moon?", cartoon style, a character explains it, handle @myaccount
```

The agent then:

1. Picks a video outline (here the `scale` template: hook, 3D orbit, key number, 3D comparison, a short dialog, outro).
2. Writes the script per scene. The script also becomes the captions.
3. Writes `spec.json`: scene types, lengths, screen text, icons, characters and their actions, 3D objects and camera moves.
4. Renders a few frames as PNGs, looks at them and fixes overlaps or anything cut off.
5. Renders a 1080×1920 MP4.

The engine is plain HTML, SVG and three.js. Every visual property is computed from the time,
so frame 500 renders without playing frames 1 to 499. Headless Chromium captures each frame and
ffmpeg joins them. On the 4-core machine used for testing, the 38.6-second sky example
(1,158 frames) took about 30 seconds to capture, and the 37-second Moon example with two 3D scenes took about 32.

## Install

### Claude Code

```
/plugin marketplace add ZuanCrisp/Motion-Agent-Video
```

```
/plugin install motionagentvideo@motionagentvideo-marketplace
```

The renderer needs Node 18+, ffmpeg and Chromium for Playwright. Run this once in the plugin folder:

```bash
npm install && npx playwright install chromium
```

If they are missing, the agent usually offers to run it for you.

### ChatGPT, Gemini, Claude.ai or another chat agent

Copy [`portable/SYSTEM_PROMPT.md`](portable/SYSTEM_PROMPT.md) into a Custom GPT, a Gem or
Project instructions. The agent answers with a spec JSON. Open [`preview.html`](preview.html)
in a browser, paste the JSON and press Apply. The preview plays, scrubs and switches styles.
Turning it into an MP4 still needs the renderer on your computer (`node scripts/render.mjs spec.json`).

### Codex, Cursor, Antigravity, Gemini CLI

Clone this repo and open the folder. [`AGENTS.md`](AGENTS.md) points the agent to the same skill.

## Commands

| Command | What it does |
|---|---|
| `/motionagentvideo:create <prompt>` | A full video from a prompt |
| `/motionagentvideo:variants <topic>` | Three versions (style, hook, pace) side by side |
| `/motionagentvideo:styles [brand]` | The style catalog, or a custom style from your brand colors and fonts |

Plain prompts work too, for example "make a Reels promo for my palm sugar iced latte, brand colors
brown and cream, product photo in `product.png`".

## Characters, dialog and 3D

![Hook with a waving character, 3D Earth and Moon, a professor pointing at a number, a 3D rocket, a dialog with speech bubbles, and an outro](docs/characters-and-3d.png)

**Characters.** Eight 2D cartoon presets (`kai maya nadia leo sora prof max robo`), each with
a jointed body, blinking eyes and mouth shapes. They can `walk run jump wave point talk think cheer shrug nod sit`,
with moods from happy to surprised. They walk to a spot, turn to face where they go, and show speech bubbles.
Hair, skin, clothes, hijab, glasses, beard, cap and coat can all be changed, so a host can look like you or your mascot:

```jsonc
{ "character": { "base": "leo", "glasses": true, "shirt": "#2E8B57" },
  "x": 0.2, "y": 0.8, "size": 30, "action": "point", "talk": true,
  "walkTo": { "x": 0.35, "at": 0.5, "dur": 1.5 } }
```

**Lip-sync.** With `"talk": true` the mouth follows the scene's script text. If you add your own
audio file (`"voFile"`, recorded or generated with any tool), the mouth follows its loudness frame by frame instead.

**Dialog.** The `dialog` scene puts a cast on a stage and plays their lines one after another, each with a bubble, an action and a mood.

**3D.** The `scene3d` scene renders toon-shaded objects with ink outlines: primitives (box, sphere, gem, torus, coin and more),
ready models (earth, moon, sun, planet, tree, house, rocket, cloud) and chibi 3D characters that share the 2D presets.
Objects spin, float, orbit or move; the camera orbits, dollies and rises; labels follow the objects.

## 16 visual styles

![One scene rendered in 16 styles](docs/style-gallery.png)

Top row from the left: `pop-cartoon`, `night-science`, `school-notebook`, `neo-brutal`, `breaking-news`,
`minimal-swiss`, `retro-pastel`, `history-archive`.
Bottom row: `cyber-neon`, `calm-nature`, `comic-halftone`, `pixel-game`, `luxury-gold`,
`islamic-serene`, `kids-play`, `sport-energy`.

Each style has its own palette, fonts, way of moving, scene transition, caption shape and background pattern.
`pixel-game` moves in steps with an 8-bit font, while `school-notebook` wobbles slightly like handwriting.
Spec colors are written as tokens (`@accent`, `@warm`), so characters and 3D objects recolor too,
and the same spec re-renders in another style:

```bash
node scripts/render.mjs examples/moon-trip/spec.json --style night-science
```

The full list and a guide to picking one are in [`references/styles.md`](skills/motionagentvideo/references/styles.md).

## 18 scene types

![Scenes from the sky example](docs/scenes-sky-blue.png)

![Timeline, versus, chart, quiz, steps and ranking scenes](docs/scenes-coffee.png)

`hook` and `textPunch` open a video. `illustration` is a free stage for icons, emoji, images,
arrows, waves and characters. `bigNumber` counts a number up. `list` and `steps` reveal points one by one.
`compare` and `chart` show data. `timeline` orders events. `versus` sets A against B. `mythFact` flips
a myth card into a fact. `quiz` has a timer and an answer. `ranking` counts down a top 5. Then `quote`,
`image` (photos with a Ken Burns move), `dialog`, `scene3d` and `outro`.

Every layout adapts to the ratio. The sky spec in 16:9 for YouTube:

![The same scenes in 16:9](docs/format-16x9.png)

There are 21 built-in cartoon icons (sun, earth, molecule, rocket, a small waving mascot and more).
They take the colors of the active style. Every field is documented in
[`references/spec-schema.md`](skills/motionagentvideo/references/spec-schema.md).

## 28 templates

A template sets the scene order. The agent picks the best fit, and you can ask for another order.

| Group | Templates |
|---|---|
| Education and facts | why, myth-fact, top-n, wild-number, what-is, scale, quiz, kids |
| History and stories | short-history, mystery, biography, plot-twist |
| Tutorials and tips | tutorial, recipe, quick-tips, before-after |
| Business and promotion | product-promo, launch, a-vs-b, data-report, event |
| News and opinion | news-60, opinion, motivation |
| Characters and 3D | character-story, two-person-chat, explainer-3d, product-3d |

The structure of each one is in [`references/templates.md`](skills/motionagentvideo/references/templates.md).

## It follows your request

Your request always beats the style and template defaults. A few requests and how they land in the spec:

```jsonc
// "my brand colors are teal and orange, use Poppins"
"style": {
  "base": "pop-cartoon",
  "colors": { "accent": "#FF7A00", "accent2": "#14B8A6" },
  "fonts": { "display": "Poppins", "body": "Poppins", "google": "Poppins:wght@600;800" }
}

// "no captions"
"captions": false

// "use my product photo and logo"
{ "type": "image", "src": "product.png", "frame": "polaroid", "title": "Palm sugar iced latte" }
"meta": { "logo": "logo.png", "handle": "@coffeeshop" }

// "just slide between scenes"
"style": { "base": "neo-brutal", "transition": "slide" }

// "a robot and a girl argue about it"
{ "type": "dialog", "cast": [{ "id": "maya", "character": "maya" }, { "id": "robo", "character": "robo" }],
  "lines": [{ "who": "maya", "text": "Could we drive there?" }, { "who": "robo", "text": "No road. No air.", "action": "shrug" }] }
```

Ratios: 9:16, 16:9, 1:1 or 4:5. Background music goes in `"audio"`.

## Sound

The plugin makes the picture. It does not generate a voiceover, so you can use whatever you like:
your own recording, a TTS service, or nothing and add sound later in an editor.
If you drop audio files into the spec (`"voFile"` per scene or per dialog line), `--fit-audio` stretches
each scene to its audio, mixes it into the MP4 and drives the lip-sync.

## Rendering from the terminal

```bash
node scripts/render.mjs spec.json                   # MP4 in the spec's style
```

```bash
node scripts/render.mjs spec.json --still 1,6,12    # PNGs at given seconds, for checking
```

```bash
node scripts/render.mjs spec.json --style history-archive --out history.mp4
```

```bash
node scripts/gallery.mjs spec.json                  # one frame per style, tiled into one image
```

```bash
node scripts/build-preview.mjs spec.json --out preview.html
```

## Repo layout

```
.claude-plugin/     plugin and marketplace manifests
commands/           /create, /variants, /styles
skills/motionagentvideo/
  SKILL.md          the agent's workflow
  references/       spec schema, 28 templates, 16 styles, scripting guide
engine/             motion-engine.js, character.js, three-scene.js, styles.json, player.html
engine/vendor/      three.js r170 (MIT), bundled so 3D works offline
scripts/            render.mjs, gallery.mjs, build-preview.mjs
portable/           prompt for ChatGPT, Gemini and other agents
examples/           moon-trip (characters, dialog, 3D), why-is-the-sky-blue (main 2D example),
                    coffee-showcase (every data scene type)
preview.html        standalone preview, opens without a server
```

To add a scene type or prop without editing the core, register it from your own script:
`MotionAgent.registerScene(type, { build, autoDuration })` and `MotionAgent.registerProp(key, build)`.
`engine/character.js` and `engine/three-scene.js` are both built this way.

## Limits

- Characters are 2D puppets with a fixed body plan. They do not do hand gestures beyond the listed actions, and lip-sync is mouth shapes from text or loudness, not phoneme-accurate.
- 3D is built from simple shapes and toon shading. It does not load external 3D models (GLB, FBX) or render photoreal scenes.
- No voiceover is generated. Bring your own audio if you want sound.
- Fonts come from Google Fonts, so the first render needs internet.
- Emoji look like the emoji font of the machine that renders.
- The agent can get facts wrong. Check numbers and claims before you post.

## License

[MIT](LICENSE), © 2026 ZuanCrisp. The bundled three.js in `engine/vendor/` is MIT licensed by the three.js authors ([license](engine/vendor/THREE-LICENSE.txt)).
