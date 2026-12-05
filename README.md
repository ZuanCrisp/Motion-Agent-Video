# motionagentvideo

A plugin for Claude Code and other chat agents that turns an idea into a motion graphics MP4:
the explainer Shorts, Reels and TikTok kind, with a cartoon backdrop, big titles, icons, characters and captions.

It works like a small studio. The agent asks what you want, offers three concepts, shows you the
script, builds the video from one of 43 named templates, and then changes it from plain sentences such as
"the moon bigger, give it a face, the car slower".

<p align="center">
  <img src="docs/demo.gif" width="300" alt="Clip from the example video: How far away is the Moon?, with a waving character, a 3D Earth and Moon, and a dialog between two characters">
</p>

<p align="center">
  Made from <a href="skills/motionagentvideo/examples/moon-trip/spec.json">one spec file</a>.
  Full 37-second video: <a href="docs/demo-moon-trip.mp4">docs/demo-moon-trip.mp4</a>
</p>

## How a video gets made

1. **The agent asks first.** One message with numbered questions and lettered options:
   topic, audience, format (9:16, 16:9, 1:1, 4:5), length (15 s, 30 s, 60 s, 2 to 3 min), visual style
   (it offers 4 to 6 that suit the topic) and optional details such as objects, mood, brand colors and your @handle.
   It skips anything you already said. Answer "up to you" and it uses 9:16, 30 s and the best style for the topic.
2. **Three concepts.** Each has a name, a hook line, a style, the scene order and a length, and each starts from a template.
3. **The script.** A table per scene: on-screen text (12 words at most), narration, what you see, seconds. You approve it or change it.
4. **Sound.** Silent with automatic sound effects, your music, or your own voiceover files.
5. **Build, check, render.** The agent writes `spec.json`, renders one frame per scene into a contact sheet,
   looks at it, fixes anything cut off or overlapping, then renders the MP4.
6. **Revise in one sentence.** "Moon bigger, give it a face, car slower" becomes three spec edits, one line each in the reply.

A conversation can start as short as this:

```
/motionagentvideo:create
```

or carry the whole brief at once, so the agent skips the questions it no longer needs:

```
/motionagentvideo:create why does the Moon follow our car, 16:9, 30 seconds, night storybook style, for kids
```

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

### Claude.ai chat, Claude Desktop and Cowork (upload the ZIP)

1. On GitHub, press **Code > Download ZIP** (or download **Source code (zip)** from the
   [latest release](https://github.com/ZuanCrisp/Motion-Agent-Video/releases/latest)). Do not unzip it.
2. In Claude, open **Customize > Plugins**, choose **Add > Upload plugin** and pick the ZIP.
3. Start a new chat and ask for a video, or type the name of a template.

The ZIP holds `.claude-plugin/plugin.json` inside one top-level folder, which is the layout the plugin upload
expects. It leaves out `docs/` (demo videos and README images, 13 MB), so it is about 0.5 MB.
Plugins in Claude chat need a paid plan, and the skill needs **Settings > Capabilities > Code execution and file creation** turned on.

To upload it as a single skill instead (**Customize > Skills**), use `motionagentvideo-skill.zip` from the
[latest release](https://github.com/ZuanCrisp/Motion-Agent-Video/releases/latest). A skill ZIP must contain one folder
named after the skill, so the GitHub source ZIP does not work there. To build it yourself: `npm run pack:skill`.

In the chat sandbox Chromium and ffmpeg are usually missing, so the agent builds an HTML file that plays
the video in any browser, and gives you the spec. The MP4 is rendered on a computer with the renderer installed.

### ChatGPT, Gemini or another chat agent

Copy [`portable/SYSTEM_PROMPT.md`](portable/SYSTEM_PROMPT.md) into a Custom GPT, a Gem or
Project instructions (it is under the 8,000-character limit of Custom GPT instructions).
The agent follows the same flow and answers with a spec JSON. Open [`preview.html`](skills/motionagentvideo/preview.html)
in a browser, paste the JSON and press Apply. Turning it into an MP4 needs the renderer on your
computer (`npm run render -- spec.json`).

### Codex, Cursor, Antigravity, Gemini CLI

Clone this repo and open the folder. [`AGENTS.md`](AGENTS.md) points the agent to the same skill.

## Commands

| Command | What it does |
|---|---|
| `/motionagentvideo:create [idea]` | The full flow: questions, three concepts, script, video |
| `/motionagentvideo:template [name or category] [topic]` | List the templates, or use one by name for your topic |
| `/motionagentvideo:brief [topic]` | Five quick questions that end in a ready prompt you can reuse |
| `/motionagentvideo:revise <change>` | Change a video with one plain sentence |
| `/motionagentvideo:variants <topic>` | Three versions (style, hook, pace) side by side |
| `/motionagentvideo:styles [brand]` | The 24 styles, or a custom style from your brand colors and fonts |

Plain prompts work too: "use ghost-ship for the Titanic", "show me the history templates",
"make a Reels promo for my palm sugar iced latte, brand colors brown and cream, product photo in `product.png`".

## 43 templates

Each template is a complete, rendered video spec. Pick one by name and the agent keeps its scene order
and look, then rewrites every fact for your topic. The frames below are from the templates as they ship.

![Hook frames of the 27 vertical templates](docs/templates-9x16.png)

![Hook frames of the 16 horizontal templates](docs/templates-16x9.png)

| Category | Templates |
|---|---|
| Science | `ice-floats`, `moon-follows-us`, `two-person-chat`, `what-if-hole`, `why-is-the-sky-blue` |
| Astronomy | `day-without-shadow`, `earth-day-length`, `how-far-is-it`, `moon-trip`, `planet-3d` |
| Space | `fell-from-space` |
| Geography | `greenland-vs-africa`, `lake-was-volcano`, `not-number-one` |
| Nature | `deep-sea`, `hidden-giant` |
| Animals | `animal-myth`, `living-dinosaur`, `older-than`, `weird-animal-fact` |
| History | `frozen-city`, `lost-kingdom`, `route-of-labor`, `year-without-summer` |
| Mystery | `ghost-ship` |
| Everyday facts | `why-seven-days` |
| Health | `body-explainer` |
| News | `news-60`, `news-feature` |
| Education | `quiz-3` |
| Kids | `kids-animals` |
| Stories | `folk-tale` |
| Religion | `ramadan-habits` |
| Motivation | `kinetic-quote` |
| Entertainment | `top-5` |
| Tutorial | `how-to-steps` |
| Business | `before-after`, `brand-intro`, `coffee-showcase`, `data-report`, `event-invite`, `product-ad` |
| 3D | `isometric-exploded` |

The fact templates hold checked facts on their topic (Skylab falling on Esperance in 1979, Mauna Kea
against Everest, Tambora and the year without a summer). The business and news templates hold
`[bracketed]` placeholders to fill in. What each one contains, scene by scene, is in
[`references/template-library.md`](skills/motionagentvideo/references/template-library.md). From the terminal:

```bash
npm run templates -- list history
```

```bash
npm run templates -- use ghost-ship video/titanic
```

## Preview in the browser

[`preview.html`](skills/motionagentvideo/preview.html) opens without a server or install. It has:

- a template picker with all 43 templates by category,
- a format switch (9:16, 16:9, 1:1, 4:5) and a style switch,
- a prompt builder: topic, audience, format, length, style, details, brand and sound turn into a prompt you copy into any chat agent,
- a box to paste a spec JSON from an agent and play it.

To build a preview for one spec: `npm run preview -- spec.json --out my-video.html`.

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
An isometric camera (`"iso": true`) gives exploded views where layers lift apart one by one.

## 24 visual styles

![One scene rendered in 24 styles](docs/style-gallery.png)

Row 1 from the left: `pop-cartoon`, `night-science`, `school-notebook`, `neo-brutal`, `breaking-news`,
`minimal-swiss`, `retro-pastel`, `history-archive`.
Row 2: `cyber-neon`, `calm-nature`, `comic-halftone`, `pixel-game`, `luxury-gold`,
`islamic-serene`, `kids-play`, `sport-energy`.
Row 3: `night-storybook`, `storybook-day`, `paper-collage`, `royal-manuscript`, `vintage-map`,
`holo-hud`, `painted-dusk`, `low-poly`.

Each style has its own palette, fonts, way of moving, scene transition, caption shape and background pattern.
`pixel-game` moves in steps with an 8-bit font, `paper-collage` cuts titles into ransom-note letters,
and `school-notebook` wobbles slightly like handwriting.
Spec colors are written as tokens (`@accent`, `@warm`), so characters and 3D objects recolor too,
and the same spec re-renders in another style:

```bash
npm run render -- skills/motionagentvideo/examples/moon-trip/spec.json --style night-science
```

[`references/styles.md`](skills/motionagentvideo/references/styles.md) lists them with what each suits, and
[`references/style-recipes.md`](skills/motionagentvideo/references/style-recipes.md) pairs each look with backdrops, scenes and a ready prompt.

## 23 scene types and 12 backdrops

![Scenes from the sky example](docs/scenes-sky-blue.png)

![Timeline, versus, chart, quiz, steps and ranking scenes](docs/scenes-coffee.png)

`hook` and `textPunch` open a video. `illustration` is a free stage for icons, emoji, images,
arrows, waves and characters. `bigNumber` counts a number up. `list` and `steps` reveal points one by one.
`compare` and `chart` show data. `timeline` orders events. `versus` sets A against B. `mythFact` flips
a myth card into a fact. `quiz` has a timer and an answer. `ranking` counts down a top 5. Then `quote`,
`image` (photos with a Ken Burns move), `dialog`, `scene3d` and `outro`. Five more cover the explainer formats:
`clock` (a dial that sweeps through hours), `flipCounter` (a year rolling like an odometer),
`crossSection` (Earth layers or rock strata), `branches` (a family tree) and `sunPath` (the sun crossing
the sky while a shadow shrinks).

Any scene can sit on an illustrated backdrop: `night-road`, `road`, `hills`, `farm`, `mountains`, `forest`,
`desert`, `volcano`, `city`, `sea`, `room` or `space`, by day, dusk or night, with a driving car, a moon or sun
with a face, clouds, fish, an island, an iceberg or an erupting volcano. Props add stamps ("MYTH?"),
thought bubbles and number tags.

Every layout adapts to the ratio. The sky spec in 16:9 for YouTube:

![The same scenes in 16:9](docs/format-16x9.png)

There are 31 built-in cartoon icons (sun, moon, earth, molecule, rocket, car, ship, volcano, dino, wombat and more).
They take the colors of the active style. Every field is documented in
[`references/spec-schema.md`](skills/motionagentvideo/references/spec-schema.md).

## Sound

The plugin makes the picture and does not generate a voiceover, so you can use whatever you like:
your own recording, a TTS service, or nothing.

Sound effects are on by default: a whoosh at each scene change, a pop on the hook, a stamp when a fact card
flips, a ding when a quiz answer shows or a number finishes counting. They are generated with ffmpeg, so no
audio files ship with the plugin. Turn them off with `"sfx": false`, or place your own per scene.

If you add voiceover files to the spec (`"voFile"` per scene or per dialog line), `--fit-audio` stretches
each scene to its audio, mixes it into the MP4 and drives the lip-sync. Music goes in `"audio"`.

## It follows your request

Your request always beats the style and template defaults. A few requests and how they land in the spec:

```jsonc
// "my brand colors are teal and orange, use Poppins"
"style": {
  "base": "pop-cartoon",
  "colors": { "accent": "#FF7A00", "accent2": "#14B8A6" },
  "fonts": { "display": "Poppins", "body": "Poppins", "google": "Poppins:wght@600;800" }
}

// "the moon bigger, give it a face, the car slower"
"scenery": { "scenery": "night-road", "moonSize": 1.6, "moonFace": true, "car": { "dur": 9 } }

// "no captions"
"captions": false

// "use my product photo and logo"
{ "type": "image", "src": "product.png", "frame": "polaroid", "title": "Palm sugar iced latte" }
"meta": { "logo": "logo.png", "handle": "@coffeeshop" }

// "a robot and a girl argue about it"
{ "type": "dialog", "cast": [{ "id": "maya", "character": "maya" }, { "id": "robo", "character": "robo" }],
  "lines": [{ "who": "maya", "text": "Could we drive there?" }, { "who": "robo", "text": "No road. No air.", "action": "shrug" }] }
```

[`references/revisions.md`](skills/motionagentvideo/references/revisions.md) maps common requests to spec edits, and
[`references/prompts.md`](skills/motionagentvideo/references/prompts.md) has 60 prompts for finding ideas, writing scripts and revising.

## Rendering from the terminal

```bash
npm run render -- spec.json                   # MP4 in the spec's style
```

```bash
npm run render -- spec.json --sheet           # one frame per scene in one PNG, for checking
```

```bash
npm run render -- spec.json --still 1,6,12    # PNGs at given seconds
```

```bash
npm run render -- spec.json --style history-archive --out history.mp4
```

```bash
npm run gallery -- spec.json                  # one frame per style, tiled into one image
```

```bash
npm run preview -- spec.json --out my-video.html
```

## Repo layout

```
.claude-plugin/     plugin and marketplace manifests
assets/icon.png     plugin icon
commands/           /create, /template, /brief, /revise, /variants, /styles
skills/motionagentvideo/
  SKILL.md          the agent's workflow
  references/       brief questions, spec schema, template library, styles, style recipes,
                    revisions, 60 prompts, scripting guide
  templates/        43 ready specs, one folder each, and index.json
  examples/         moon-trip (characters, dialog, 3D), why-is-the-sky-blue, coffee-showcase
  engine/           motion-engine.js, scenery.js, character.js, three-scene.js, styles.json, player.html
  engine/vendor/    three.js r170 (MIT), bundled so 3D works offline
  scripts/          render.mjs, templates.mjs, gallery.mjs, build-preview.mjs
  preview.html      standalone preview with the template picker and prompt builder
portable/           prompt for ChatGPT, Gemini and other agents
docs/               README images and demo videos (not in the ZIP download)
```

To add a scene type, prop or icon without editing the core, register it from your own script:
`MotionAgent.registerScene(type, { build, autoDuration })`, `MotionAgent.registerProp(key, build)` and
`MotionAgent.registerIcon(name, draw)`. `scenery.js`, `character.js` and `three-scene.js` in the engine folder are built this way.

## Limits

- Characters are 2D puppets with a fixed body plan. They do not do hand gestures beyond the listed actions, and lip-sync is mouth shapes from text or loudness, not phoneme-accurate.
- 3D is built from simple shapes and toon shading. It does not load external 3D models (GLB, FBX) or render photoreal scenes.
- Backdrops are flat cartoon scenes. There are no real maps, photos of places or painted illustration.
- No voiceover is generated. Bring your own audio if you want a voice.
- Fonts come from Google Fonts, so the first render needs internet.
- Emoji look like the emoji font of the machine that renders.
- The agent can get facts wrong. Check numbers and claims before you post.

## License

[MIT](LICENSE), © 2026 ZuanCrisp. The bundled three.js in `skills/motionagentvideo/engine/vendor/` is MIT licensed by the three.js authors ([license](skills/motionagentvideo/engine/vendor/THREE-LICENSE.txt)).
