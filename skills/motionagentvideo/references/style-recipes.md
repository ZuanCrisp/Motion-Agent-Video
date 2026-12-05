# Style recipes

A recipe is a style plus the ingredients that make it look finished: which backdrops, scenes and props
fit it, a ready prompt, and the revisions people usually ask for next. Use them to fill the concepts in
Stage 2 and to answer "make it look like X".

## Night Storybook: "why does X happen" at night
- Style `night-storybook`. Backdrops: `night-road`, `room` with `"outside": "night"`, `space`.
- Scenes: hook over the backdrop, `illustration` with `stamp` and `tag`, `bigNumber`, `outro`.
- Prompt: "A 16:9 night-storybook video: why does the Moon follow our car? Night road, a car driving, a NO stamp, distance tags."
- Usual revisions: moon bigger (`moonSize`), give it a face (`moonFace`), car slower (`car.dur`).
- Template: `moon-follows-us`, `how-far-is-it`, `folk-tale`.

## Storybook Day: records and geography
- Style `storybook-day`. Backdrops: `mountains`, `sea` with `island`, `hills`, `city`.
- Scenes: `compare` bars that flip a winner, `crossSection`, `tag` props with numbers.
- Prompt: "A 16:9 storybook-day video: is Everest really the tallest? Sea floor cross-section of Mauna Kea, bar compare, outro question."
- Template: `not-number-one`, `animal-myth`, `news-feature`.

## Paper Collage: quirky nature facts
- Style `paper-collage` (titles become cut-paper letters). Backdrops: `farm`, `hills`.
- Scenes: `branches` family tree, `mythFact`, `stamp`, `thought`.
- Prompt: "A paper-collage short: is a chicken a dinosaur? Ransom-note title, family tree that traces birds, farm ending."
- Template: `living-dinosaur`, `weird-animal-fact`.

## Royal Manuscript: kingdoms and legends
- Style `royal-manuscript` (gold on indigo, Cinzel titles). Icons: `crown`, `ship`, `book`, `flag`.
- Scenes: `timeline`, `flipCounter` for the year, `quote`.
- Prompt: "A 9:16 royal-manuscript short about a forgotten kingdom: its rise, its peak number, the year it was rediscovered."
- Template: `lost-kingdom`, `why-seven-days`.

## Vintage Map: routes and expeditions
- Style `vintage-map`. Props: `pin` icons and dashed `arrow` routes with labels.
- Scenes: `timeline`, `illustration` with routes, `compare`.
- Prompt: "A vintage-map short: the road built across Java in one year, start and end pins, a dashed route, the cost."
- Template: `route-of-labor`, `greenland-vs-africa`.

## Painted Dusk: disasters and deep time
- Style `painted-dusk`. Backdrops: `volcano` with `"erupt": true`, `hills` at `"time": "dusk"`.
- Scenes: `flipCounter`, `timeline` of hours, `list` of effects, `quote`.
- Prompt: "A 16:9 painted-dusk video: the volcano that erased summer. Eruption, ash arrow around the world, a list of effects."
- Template: `frozen-city`, `year-without-summer`.

## Holo HUD: "what if" and space junk
- Style `holo-hud` (uppercase Rajdhani, scanlines). Backdrops: `space`, `desert` at night.
- Scenes: `crossSection` with `hole`, `bigNumber`, `flipCounter`.
- Prompt: "A 9:16 holo-hud short: what if you fell through a hole in the Earth? Cross-section with a falling dot, temperature, fall time."
- Template: `what-if-hole`, `fell-from-space`.

## Low Poly: sun, shadow and simple 3D
- Style `low-poly`. Scenes: `sunPath`, `scene3d`.
- Prompt: "A 16:9 low-poly video: the day your shadow disappears. Sun arc over a pole, shadow shrinking, a NO SHADOW note at noon."
- Template: `day-without-shadow`.

## Isometric Exploded: what is inside
- Style `minimal-swiss` (or any light style). Scene `scene3d` with `"camera": {"iso": true, "zoom": 9}` and `"floor": false`.
- Each layer is a flat `box` with a `label` and a `moveTo` that lifts it up in turn (`at` 0.2 s apart).
- Prompt: "An isometric exploded view of a [phone / burger / house]: [n] layers lifting apart one by one, each labeled."
- Usual revisions: more space between layers (bigger `moveTo` y steps), slower (`dur`), turn it (`camera.orbit`).
- Template: `isometric-exploded`.

## Night Science: space and mystery
- Style `night-science`. Scenes: `scene3d` planets, `clock`, `bigNumber`, `mythFact`.
- Prompt: "A 16:9 night-science video: is a day really 24 hours? A 24-hour dial sweeping to 23 h 56 min."
- Template: `earth-day-length`, `planet-3d`, `deep-sea`, `ghost-ship`.

## Calm Nature: nature and health
- Style `calm-nature`. Backdrops: `forest`, `sea`. Scenes: `crossSection` strata, `bigNumber`, `list`.
- Template: `hidden-giant`, `lake-was-volcano`, `older-than`.

## Pop Cartoon: classroom science
- Style `pop-cartoon`. Backdrops: `sea` with `iceberg`. Scenes: `compare`, `illustration` with molecule icons, `dialog`.
- Template: `ice-floats`, `two-person-chat`, `body-explainer`, `why-is-the-sky-blue`.

## Business looks
- `neo-brutal` (bold, hard shadows): `brand-intro`, `before-after`.
- `retro-pastel` (soft, checkerboard): `product-ad`.
- `minimal-swiss` (clean, red accent): `data-report`.
- `luxury-gold` (black and gold): `event-invite`.
- `breaking-news`: `news-60`, `top-5`.

## Words only
- `sport-energy` with `textPunch` scenes and `"captions": false`: `kinetic-quote`.
- `pixel-game` with `quiz` scenes: `quiz-3`. `kids-play`: `kids-animals`.
