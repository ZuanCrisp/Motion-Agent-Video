# Revisions in one sentence

Users ask for changes in plain words, often several in one sentence:
"the moon bigger, give it a face, the car slower". Split the sentence into parts, apply each part
as a spec edit, check with `--sheet` or `--still`, then render. Reply with one line per change.

If a request is vague ("make it better", "more fun"), make one concrete change from the matching row
and say which, instead of asking.

If you cannot tell which scene the user means, pick the scene where that thing appears; if it appears in
several, change all of them and say so.

## Size, position, timing

| The user says | Edit |
|---|---|
| "X bigger / smaller" | the prop's `size` × 1.3 or × 0.75 (backdrop moon or sun: `"moonSize": 1.6` or `"sunSize": 1.6`; move it with `"moon": [x, y]`) |
| "move X left / right / up / down" | prop `x` ± 0.1 or `y` ± 0.08 (stay in 0.05 to 0.95 and out of the caption band) |
| "X appears too late / early" | prop `at` − / + 0.5 s |
| "slower / calmer" | scene `duration` × 1.25; for a moving prop raise `moveTo.dur`; `"car": {"dur": ...}` higher; style `"motion": "smooth"` |
| "faster / more energy" | scene `duration` × 0.8 (minimum 2.5 s); `"motion": "crisp"`; add a `textPunch` between scenes |
| "the car slower" | scenery `car.dur` × 1.5 (or `roadSpeed` lower) |
| "the clock/counter spins slower" | `sweepDur` or `rollDur` × 1.5 |
| "hold the number longer" | raise that scene's `duration`, keep the count timing |
| "shorter video" | remove the weakest middle scene, then trim `duration`s; tell the user which scene went |
| "longer video" | add a scene of a new type (`mythFact`, `quiz`, `compare`) with a real fact, not padding |

## Look

| The user says | Edit |
|---|---|
| "give it a face" | icon prop `"face": true`; backdrop moon or sun: `"moonFace": true` or `"sunFace": true` |
| "different color for X" | `"color": "#hex"` or a token like `"@accent2"` on that prop or object |
| "darker / night version" | style to a dark one (`night-science`, `night-storybook`) or scenery `"time": "night"` |
| "brighter / daytime" | scenery `"time": "day"`, or a light style |
| "more dramatic" | `painted-dusk` or `night-science`; scenery `"time": "dusk"`; transition `"flash"` |
| "cuter / for kids" | `kids-play` or `storybook-day`; add a character that waves; emoji props with `"loop": "bob"` |
| "more premium / elegant" | `luxury-gold` or `minimal-swiss`; fewer props; `"motion": "smooth"` |
| "my brand colors are A and B" | `"style": {"base": "<current>", "colors": {"accent": "A", "accent2": "B"}}` |
| "another font" | `"style": {"base": "<current>", "fonts": {"display": "Name", "body": "Name", "google": "Name:wght@600;800"}}` |
| "no captions" | `"captions": false` |
| "captions as a black box" | `"style": {"base": "<current>", "caption": "box"}` |
| "no background pattern" | `"style": {"base": "<current>", "pattern": "none"}` |
| "make it vertical / YouTube / square" | `"format": "9:16"` / `"16:9"` / `"1:1"`, then check the sheet: layouts adapt, props may need new `x`/`y` |
| "use my photo / logo" | `{"type": "image", "src": "photo.jpg"}` or prop `{"src": "logo.png"}`; `"meta": {"logo": "logo.png"}` |

## Backdrops and objects

| The user says | Edit |
|---|---|
| "put it on a road / in a city / at sea / in space" | `"scenery": "road"`, `"city"`, `"sea"`, `"space"` (see spec-schema § Scenery) |
| "add clouds / remove the sun" | scenery `"clouds": 4` / `"sun": false` |
| "the volcano should erupt" | scenery `"erupt": true` |
| "more fish" | scenery `"fish": 6` |
| "add a stamp that says X" | prop `{"stamp": "X", "x": 0.5, "y": 0.35, "at": 1.2}` |
| "he should be thinking about X" | prop `{"thought": ["emoji or icon", ...], "x": ..., "y": ..., "from": [char x, char y − 0.15]}` |
| "add a label with a number" | prop `{"tag": "Label", "value": "384,400 km", "x": ..., "y": ...}` |
| "add an arrow from A to B" | prop `{"shape": "arrow", "from": [x, y], "to": [x, y], "curve": 0.2, "label": "..."}` |
| "zoom in more" (3D) | `camera.dollyTo` lower, or `camera.zoom` lower for `iso` |
| "rotate around it" (3D) | `camera.orbit` 15 to 30 (degrees per second) |

## Characters

| The user says | Edit |
|---|---|
| "she should walk to X" | `"walkTo": {"x": X, "at": 0.5, "dur": 1.5}` |
| "make him point at the number" | `"action": "point"`, and `"face"` toward the number |
| "look surprised / happy / sad" | `"mood": "surprised"` / `"happy"` / `"sad"` |
| "make the host look like me" | look object: `{"base": "leo", "hairStyle": "curly", "glasses": true, "shirt": "#2E8B57", "skin": "#C68642"}` |
| "she should say X" | `"say": [{"at": 1, "dur": 2.5, "text": "X"}]` |
| "shorter lines" | each dialog `text` ≤ 10 words |

## Words and sound

| The user says | Edit |
|---|---|
| "change the hook" | rewrite scene 1 `title` and `vo`; keep it ≤ 7 words on screen with one highlighted word |
| "highlight X" | add X to that scene's `highlight` |
| "simpler words" | rewrite `vo` with shorter sentences; recompute `duration` (words ÷ 2.5 + 0.8) |
| "in Indonesian / another language" | translate every `title`, `text`, `label`, `vo`, `cta`; set `"meta": {"locale": "id-ID"}`; recompute durations (Indonesian ≈ 2.3 words/s) |
| "no sound effects" / "louder effects" | `"sfx": false` / `"sfxVolume": 0.8` |
| "add a pop when X appears" | scene `"sfx": [{"at": <time>, "sound": "pop"}]` (pop, whoosh, stamp, ding, tick, swoosh, boom, or a file) |
| "here is my voiceover" | `"voFile": "vo/03.mp3"` per scene, render with `--fit-audio` |
| "add music" | `"audio": {"src": "music.mp3", "volume": 0.15}` |
