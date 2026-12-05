# Spec JSON: full schema

```jsonc
{
  "title": "Internal title",
  "format": "9:16",            // "9:16" | "16:9" | "1:1" | "4:5"
  "fps": 30,
  "style": "pop-cartoon",      // a style id, OR an override object (see styles.md)
  "captions": true,            // captions generated from each scene's `vo` (false = off)
  "progress": true,            // progress bar at the top (if the style has one)
  "meta": {
    "handle": "@yourhandle",   // corner watermark and outro handle
    "logo": "logo.png",        // optional, path relative to spec.json
    "locale": "en-US"          // number format (5.8 vs 5,8)
  },
  "audio": { "src": "music.mp3", "volume": 0.15 },   // optional background music
  "sfx": true,                 // automatic sound effects (false = off)
  "sfxVolume": 0.55,           // sound effect volume
  "scenes": [ /* see below */ ]
}
```

## Fields shared by every scene

| Field | Meaning |
|---|---|
| `type` | scene type (table below) |
| `duration` | seconds (default 4; `dialog` computes its own) |
| `vo` | the narration script; becomes the captions and drives text-based lip-sync |
| `caption` | caption text when it should differ from `vo` |
| `voFile` | optional audio the user supplies for this scene; mixed into the MP4 and drives lip-sync for characters with `talk: true` (render with `--fit-audio`) |
| `voDelay` | seconds before `voFile` starts (default 0.15) |
| `highlight` | words to color or mark, written exactly as in the text (punctuation included) |
| `props` | free illustration elements (see § Props) |
| `bg` | scene background color, for example `"@bg2"` or `"#101010"` |
| `transition` | transition INTO this scene: `wipe` `slide` `zoom` `flash` `cut` |
| `scenery` | illustrated backdrop behind the scene: a kind name (`"night-road"`) or an object (§ Scenery) |
| `sfx` | `false` = no sound effects in this scene; or a list `[{ "at": 1.2, "sound": "pop", "volume": 0.8 }]` to add some |

## 23 scene types

| type | Use | Specific fields |
|---|---|---|
| `hook` (alias `title`) | opener / big title | `kicker`, `title`, `sub`, `size`, `y` |
| `textPunch` | punchy line, word by word | `lines` [..] or `text`, `stack` (keep all lines), `size` |
| `illustration` | free stage for props, title and note | `title`, `note`, `noteAt`, `noteY` |
| `bigNumber` (alias `stat`) | big number counting up | `title`, `value`, `from`, `decimals`, `prefix`, `suffix`, `label`, `icon`, `countDur`, `y` |
| `list` | points appearing one by one | `title`, `items`: [string \| {icon, head, text, color}], `times` |
| `steps` | numbered steps, active step highlighted | same as `list` |
| `compare` | horizontal bars comparing values | `title`, `items`: [{label, value, icon, color, unit}], `unit`, `max`, `decimals` |
| `chart` | vertical bar chart | `title`, `items`: [{label, value, color, highlight}], `unit`, `prefix`, `highlightIndex`, `max`, `decimals` |
| `timeline` | history or process timeline | `title`, `events`: [{year, text, icon, color}] |
| `versus` | A vs B | `title`, `a`/`b`: {name, icon, sub, color, points[]}, `rows`: [{label, a, b, win:"a"\|"b"}] |
| `mythFact` | MYTH card that flips to FACT | `title`, `myth`, `fact`, `revealAt`, `mythLabel`, `factLabel` |
| `quiz` | question, options, timer, answer | `question`, `options` [..], `answer` (0-based index), `revealAt` |
| `ranking` | countdown item (#5 … #1) | `rank`, `title`, `desc`, `icon` |
| `quote` | quotation | `text`, `author`, `icon` |
| `image` | user photo with Ken Burns motion | `src`, `frame`: "full"\|"polaroid", `title`, `credit`, `tilt`, `kenBurns` {from,to,panX,panY} |
| `dialog` | characters talking, with bubbles and lip-sync | `title`, `cast` [..], `lines` [..], `groundY`, `ground`, `gap`, `startAt` (see § Dialog) |
| `scene3d` | toon-shaded 3D stage | `title`, `note`, `noteY`, `camera`, `objects` [..], `floor`, `floorRadius` (see § 3D) |
| `outro` | closing and call to action | `title`, `sub`, `cta`, `handle` |
| `clock` | a dial whose hand sweeps (a day, a year as a day) | `title`, `hours` (24), `from`, `to`, `sweepAt`, `sweepDur`, `segments` [{from, to, color}], `marks` [{at, label, time, color}], `label`, `showTime`, `ease`, `y` |
| `flipCounter` | odometer that rolls to a year or number | `title`, `value` (string, e.g. "1872"), `from`, `label`, `spins`, `rollDur`, `tileColor`, `digitColor`, `plate` |
| `crossSection` | layers of a planet (`mode: "sphere"`) or of the ground (`mode: "strata"`) | `layers` [{name, color, r, note, h}], `hole` {at, dur, color} (sphere), `chamber` {at} (strata), `note`, `noteY`, `noteAt`, `times`, `top`, `bottom` |
| `branches` | family tree from one root to several tips, one branch lights up | `root`, `tips` [{emoji \| icon \| src, label}], `highlight` (index), `hlColor`, `highlightAt`, `growDur`, `note`, `highlightWords`, `top`, `bottom` |
| `sunPath` | the sun's arc over a pole or icon, with a moving shadow | `noonAltitude` (90 = straight overhead), `subject` ("pole", icon or emoji), `from`, `to` (hours), `sweepDur`, `holdNoon`, `noonNote`, `showTime`, `groundColor`, `subjectSize` |

Tip: `list` and `steps` items appear evenly from 0.55 s to about 72% of the scene; set `times: [0.5, 1.8, 3.1]` to match the narration.

## Props (illustration, usable in any scene)

Position `x`, `y` = 0 to 1 relative to the frame (0,0 is top left). `size` = percent of the frame's shorter side.

```jsonc
{ "icon": "sun", "face": true, "x": 0.8, "y": 0.2, "size": 22,
  "at": 0.4,                 // seconds after the scene starts
  "enter": "drop",           // pop | rise | drop | slide-left | slide-right | zoom | spin | slam | fade | none
  "loop": "float",           // float | bob | spin | pulse | wiggle | sway | shake | none
  "loopAmt": 1,              // loop strength
  "moveTo": { "x": 0.3, "y": 0.5, "at": 1.5, "dur": 1.2 },   // move somewhere
  "exitAt": 3.2,             // disappear
  "rotate": 0, "flip": false, "z": 1, "opacity": 1 }
```

Visual source (pick one):
- `"icon"`: built-in cartoon icon that follows the style's colors and outline:
  `sun moon cloud earth molecule eye star bulb check cross question heart coin clock book rocket crown flag pin fire buddy`
  (`buddy` is a small mascot that waves and blinks; `face: true` adds a face to other icons).
- `"emoji"`: any emoji (🍜 🦖 🏯 …).
- `"src"`: a user image (transparent PNG works best), `round: true` for a circle crop.
- `"character"`: an animated 2D character (see § Characters).
- `"shape"`:
  - `circle` / `rect` (`color`, `h`, `radius`, `outline:false`), `burst` (star burst behind an object),
  - `text` (`text`, `size`, `color`, `weight`),
  - `wave`, an animated wave: `x`,`y` left point, `width`, `wavelength`, `amplitude`, `speed`, `stroke`, `color`, `label`, `dur` (draw time),
  - `arrow` / `line`: `from` [x,y], `to` [x,y], `curve`, `dashed`, `stroke`, `headSize`, `color`, `label`, `dur`.

Colors are hex (`"#FF4D4D"`) or style palette tokens: `@bg @bg2 @ink @line @card @accent @accent2 @accent3 @warm @cool @green @muted`.
Use tokens so a style change recolors everything.

### Stamp, thought and tag props

```jsonc
{ "stamp": "MYTH?", "x": 0.6, "y": 0.35, "at": 1.2, "rotate": -8, "size": 9, "color": "@accent" }   // rubber stamp that slams in
{ "thought": ["🌳", "🏠", "🌙"], "x": 0.66, "y": 0.3, "from": [0.4, 0.5], "at": 0.6 }               // thought cloud with trailing bubbles from `from`
{ "tag": "Distance to the Moon", "value": "384,400 km", "x": 0.3, "y": 0.3, "at": 0.4 }             // label card with a big value
```

Extra icons for props: `car ship volcano mountain tree fish house dino magnifier wombat`.

## Characters

A `character` prop is a jointed 2D cartoon puppet. `x`, `y` is where its feet stand; `size` is its height in percent.

```jsonc
{ "character": "maya",       // preset: kai maya nadia leo sora prof max robo
                             // or a look object: { "base": "kai", "hairStyle": "curly", "shirt": "#2E8B57", "glasses": true }
  "x": 0.2, "y": 0.8, "size": 30, "at": 0.3,
  "face": "right",           // right | left (turns automatically while walking)
  "action": "wave",          // idle walk run jump wave point talk think cheer shrug nod sit
  "mood": "happy",           // happy neutral sad surprised angry thinking excited
  "actions": [ { "at": 2, "action": "point" }, { "at": 4, "action": "cheer" } ],   // timeline
  "moods":   [ { "at": 2, "mood": "surprised" } ],
  "walkTo": { "x": 0.7, "at": 0.5, "dur": 2 },             // walk in a straight line
  "path": [ { "x": 0.5, "at": 1.5 }, { "x": 0.8, "y": 0.75, "at": 3 } ],   // or several stops
  "moveAction": "run",       // gait while moving (default walk)
  "talk": true,              // lip-sync to this scene's vo / voFile
  "say": [ { "at": 1, "dur": 2, "text": "Hi there!" } ],   // speech bubbles
  "enter": "rise", "exitAt": 5 }
```

Look keys you can override: `skin hair hairStyle (short|long|bun|curly|spiky|bald|cap|hijab) shirt pants shoes hijab cap coat tie glasses beard robot metal panel light`.
Colors accept palette tokens, so characters follow the style.

`talk` can also be a list of windows: `[{ "from": 0.5, "to": 2.4, "text": "first sentence" }]`.
Without audio the mouth shapes come from the text; with a user-supplied `voFile` they follow the audio loudness.

## Dialog

```jsonc
{ "type": "dialog", "title": "Road trip?",
  "cast": [
    { "id": "maya", "character": "maya" },
    { "id": "robo", "character": "robo", "x": 0.75 }
  ],
  "lines": [
    { "who": "maya", "text": "So could we just drive there?", "action": "think", "mood": "thinking" },
    { "who": "robo", "text": "No road. No air.", "action": "shrug" }
  ] }
```

- Cast members stand on a ground band (`groundY`, default 0.7 portrait, 0.84 landscape) and face each other. Cast entries accept every character prop field.
- Each line shows a bubble over the speaker, plays its action and mood, then returns to idle.
- Timing: lines start at `startAt` (0.5 s), last `dur` (default from word count), with `gap` 0.25 s between them. Set `at` on a line to place it by hand.
- A line may carry the user's own audio as `voFile`; with `--fit-audio` the line lasts as long as its audio and the speaker lip-syncs to it.

## 3D

```jsonc
{ "type": "scene3d", "title": "The Moon circles Earth", "note": "One lap takes about 27 days",
  "camera": { "distance": 12, "dollyTo": 10, "orbit": 35, "angle": 0, "height": 3, "heightTo": 3, "fov": 40, "target": [0, 1.3, 0] },
  "floor": false,
  "objects": [
    { "shape": "earth", "pos": [0, 1.3, 0], "scale": 2, "spin": [0, 25, 0], "label": "Earth" },
    { "shape": "moon", "scale": 0.6, "orbit": { "radius": 2.4, "speed": 45, "center": [0, 1.3, 0] }, "at": 0.5 }
  ] }
```

Object fields:

| Field | Meaning |
|---|---|
| `shape` | `box sphere cylinder cone torus capsule gem ico knot coin planet earth moon sun cloud tree house rocket character` |
| `pos`, `scale`, `rot` | position [x,y,z] (y is up, floor at 0), size (number or [x,y,z]), rotation in degrees |
| `color` | hex or palette token; `ringColor` (planet), `roofColor` (house), `noseColor` (rocket) |
| `material` | `toon` (default) `standard` `metal` `glass` `flat` `glow` |
| `outline`, `shadow` | `false` to turn off the ink outline or the blob shadow |
| `spin` | degrees per second [x,y,z] |
| `float` | bob height |
| `at`, `enter`, `enterDur`, `exitAt` | appear time, `pop drop rise spin none`, length, disappear time |
| `moveTo` / `walkTo` | `{ pos, at, dur }`; `walkTo` turns a character toward where it walks |
| `orbit` | `{ radius, speed, center, phase }` |
| `label`, `labelOffset` | screen label that follows the object |
| `character`, `action`, `look` | for `shape: "character"`: preset or look, and `idle walk run wave cheer jump point` |

Camera: `distance` (default 13.5 portrait, 8 landscape) and `dollyTo`, `orbit` (degrees turned during the scene, default 25), `angle` (start angle),
`height` and `heightTo`, `fov`, `target`. `floor` (default true) draws a round floor of `floorRadius` 4.2.
In portrait frames keep objects within about x -1.8 to 1.8 at the default distance.
Isometric: `"camera": { "iso": true, "zoom": 9, "zoomTo": 7, "orbit": 8 }` switches to an orthographic camera at 45° (diorama look).
`zoom` is the visible height in world units (default 11 portrait, 7 landscape). Good for exploded views: flat `box` layers with `label`s
and a `moveTo` each, started 0.2 s apart (see the `isometric-exploded` template).

## Scenery (illustrated backdrops)

Any scene can sit on a backdrop. Short form: `"scenery": "forest"`. Long form: an object.
Loose titles and notes get a soft halo automatically when the sky would make them hard to read.

| Kind | Draws |
|---|---|
| `night-road` | night sky, moon, hills, trees, a road (night by default) |
| `road` | road with lane marks in the chosen time of day |
| `hills`, `farm`, `mountains`, `forest`, `desert` | layered landscapes (farm has a barn and fence, desert has cacti) |
| `volcano` | a volcano with smoke; `"erupt": true` adds lava (dusk by default) |
| `city` | skyline with lit windows at night |
| `sea` | waves, underwater light, bubbles, fish, sand bed; `island` or `iceberg` |
| `room` | wall, floor, window, sofa, screen |
| `space` | stars and nebula |

| Option | Meaning |
|---|---|
| `time` | `day`, `dusk` or `night` (default from the style: dark styles get night) |
| `horizon` | y of the horizon, 0 to 1 |
| `sky`, `ground` | colors (`["#top", "#bottom"]` for the sky) |
| `pan` | parallax drift speed (units per second) |
| `clouds` | number of clouds, or `false` |
| `sun`, `moon` | `true`, `false` or a position `[x, y]` |
| `sunSize`, `moonSize` | size multiplier (1 = default) |
| `sunFace`, `moonFace` | `true` draws a friendly face |
| `car` | `{ "color", "from", "to", "at", "dur", "size", "dir" }`: a car that drives along the road |
| `roadSpeed` | how fast the lane marks scroll |
| `fish` | number of fish (sea) |
| `island` | `{ "x", "top", "width" }`: a mountain rising from the sea floor |
| `iceberg` | `true` or `{ "x", "width", "depth", "above" }`: a small tip above water, most of it below |
| `seabed` | `false` hides the sand |
| `erupt` | lava for `volcano` |
| `window`, `screen`, `sofa`, `outside`, `wall`, `floor` | room details (`window`/`screen` take an x position or `false`; `outside` is the window's time of day) |
| `dim` | darken the backdrop (0 to 1) |
| `seed` | changes the random layout of trees and stars |

Example: `"scenery": { "scenery": "night-road", "car": { "from": 0.2, "to": 0.7, "dur": 4 }, "moon": [0.8, 0.3], "moonSize": 1.5, "moonFace": true }`

## Sound effects

On by default. The renderer places them by itself: a whoosh at each scene change, a pop on the hook, a stamp when a fact card flips or a stamp prop lands, a ding when a quiz answer shows or a number finishes counting, a boom on a ranking reveal, quiet pops when icons appear. At most one sound every 0.12 s. Sounds are generated by ffmpeg, so no audio files ship with the plugin. Turn off with `"sfx": false` (whole video or one scene); add your own with a scene's `sfx` list (`pop whoosh stamp ding tick swoosh boom`, or a file path).

## Safe zones

| Format | Title | Content | Caption |
|---|---|---|---|
| 9:16 | y ≈ 0.15 | y 0.25 to 0.70 | y ≈ 0.79 (avoid 0.74 to 0.86 in the middle) |
| 16:9 | y ≈ 0.14 | y 0.27 to 0.80 | y ≈ 0.88 (keep content above 0.84) |

## Render commands

```
node scripts/render.mjs spec.json                       # MP4 in the spec's style
node scripts/render.mjs spec.json --style night-science --out variant.mp4
node scripts/render.mjs spec.json --still 1,5.5,12      # PNGs for checking
node scripts/render.mjs spec.json --sheet               # one frame per scene in one PNG (--sheet 0.95 = end of each scene)
node scripts/render.mjs spec.json --fit-audio           # scene length follows the user's voFile audio
node scripts/build-preview.mjs spec.json                # interactive HTML preview
```
