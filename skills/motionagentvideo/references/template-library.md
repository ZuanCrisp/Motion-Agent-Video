# Template library (43 ready specs)

Every template is a complete spec in `templates/<id>/spec.json` that renders as is. Change the topic,
text, style or ratio and it is yours. Templates marked ✎ have `[brackets]` to replace with real content.

Ways to use one:
- In chat: "use the ghost-ship template for the Titanic", "show me the history templates".
- Terminal: `node scripts/templates.mjs list`, `node scripts/templates.mjs show ghost-ship`,
  `node scripts/templates.mjs use ghost-ship video/titanic`.
- Any template works in any style: `node scripts/render.mjs templates/ghost-ship/spec.json --style history-archive`.

When reusing a fact template for a new topic, keep the scene order and rewrite every fact. Check numbers before rendering.

### Science

| id | Name | Ratio | Length | Style | Scenes |
|---|---|---|---|---|---|
| `ice-floats` | Why does ice float? | 9:16 | ~28 s | `pop-cartoon` | hook → illustration → compare → illustration → illustration → outro |
| `moon-follows-us` | Why does the Moon follow us? | 16:9 | ~26 s | `night-storybook` | hook → illustration → illustration → illustration → illustration → outro |
| `two-person-chat` | Why is the sea salty? (two-person chat) | 9:16 | ~21 s | `pop-cartoon` | hook → dialog → bigNumber → outro |
| `what-if-hole` | What if you fell through a hole in Earth? | 9:16 | ~26 s | `holo-hud` | hook → crossSection → bigNumber → bigNumber → illustration → outro |
| `why-is-the-sky-blue` | Why is the sky blue? | 9:16 | ~39 s | `pop-cartoon` | hook → illustration → illustration → illustration → bigNumber → mythFact → list → outro |

### Astronomy

| id | Name | Ratio | Length | Style | Scenes |
|---|---|---|---|---|---|
| `day-without-shadow` | The day your shadow disappears | 16:9 | ~29 s | `low-poly` | hook → sunPath → sunPath → list → outro |
| `earth-day-length` | Is a day really 24 hours? | 16:9 | ~24 s | `night-science` | hook → clock → illustration → bigNumber → outro |
| `how-far-is-it` | How far is the Sun? | 16:9 | ~25 s | `night-storybook` | hook → illustration → flipCounter → bigNumber → illustration → outro |
| `moon-trip` | How far away is the Moon? (characters + 3D) | 9:16 | ~35 s | `pop-cartoon` | hook → scene3d → bigNumber → scene3d → dialog → outro |
| `planet-3d` | How big is Jupiter? (3D) | 16:9 | ~18 s | `night-science` | hook → scene3d → bigNumber → outro |

### Space

| id | Name | Ratio | Length | Style | Scenes |
|---|---|---|---|---|---|
| `fell-from-space` | It fell from space | 9:16 | ~24 s | `holo-hud` | hook → flipCounter → bigNumber → illustration → illustration → outro |

### Geography

| id | Name | Ratio | Length | Style | Scenes |
|---|---|---|---|---|---|
| `greenland-vs-africa` | Is Greenland as big as Africa? | 9:16 | ~21 s | `vintage-map` | hook → mythFact → compare → bigNumber → outro |
| `lake-was-volcano` | This lake was once a volcano | 9:16 | ~22 s | `calm-nature` | hook → crossSection → bigNumber → illustration → outro |
| `not-number-one` | Is Everest really number one? | 16:9 | ~22 s | `storybook-day` | hook → illustration → compare → crossSection → outro |

### Nature

| id | Name | Ratio | Length | Style | Scenes |
|---|---|---|---|---|---|
| `deep-sea` | How deep is the ocean? | 9:16 | ~20 s | `night-science` | hook → compare → bigNumber → bigNumber → outro |
| `hidden-giant` | The biggest living thing is hiding | 16:9 | ~27 s | `calm-nature` | hook → crossSection → bigNumber → bigNumber → illustration → outro |

### Animals

| id | Name | Ratio | Length | Style | Scenes |
|---|---|---|---|---|---|
| `animal-myth` | Do chameleons change color to hide? | 9:16 | ~22 s | `storybook-day` | hook → mythFact → illustration → list → outro |
| `living-dinosaur` | Is a chicken a dinosaur? | 16:9 | ~27 s | `paper-collage` | hook → bigNumber → branches → mythFact → illustration → outro |
| `older-than` | Sharks are older than trees | 9:16 | ~22 s | `calm-nature` | hook → compare → timeline → bigNumber → outro |
| `weird-animal-fact` | The animal that makes cube-shaped poop | 9:16 | ~26 s | `paper-collage` | hook → illustration → illustration → bigNumber → illustration → outro |

### History

| id | Name | Ratio | Length | Style | Scenes |
|---|---|---|---|---|---|
| `frozen-city` | The city that stopped in a day | 9:16 | ~22 s | `painted-dusk` | hook → timeline → flipCounter → quote → outro |
| `lost-kingdom` | The kingdom history forgot | 9:16 | ~24 s | `royal-manuscript` | hook → timeline → bigNumber → flipCounter → outro |
| `route-of-labor` | A road built in one year | 9:16 | ~22 s | `vintage-map` | hook → timeline → illustration → bigNumber → outro |
| `year-without-summer` | The volcano that erased summer | 16:9 | ~27 s | `painted-dusk` | hook → flipCounter → illustration → list → quote → outro |

### Mystery

| id | Name | Ratio | Length | Style | Scenes |
|---|---|---|---|---|---|
| `ghost-ship` | The ship with no one aboard | 9:16 | ~27 s | `night-science` | hook → flipCounter → illustration → mythFact → list → outro |

### Everyday facts

| id | Name | Ratio | Length | Style | Scenes |
|---|---|---|---|---|---|
| `why-seven-days` | Why does a week have 7 days? | 16:9 | ~30 s | `royal-manuscript` | hook → steps → list → versus → flipCounter → outro |

### Health

| id | Name | Ratio | Length | Style | Scenes |
|---|---|---|---|---|---|
| `body-explainer` | How hard does your heart work? | 9:16 | ~21 s | `pop-cartoon` | hook → bigNumber → steps → list → outro |

### News

| id | Name | Ratio | Length | Style | Scenes |
|---|---|---|---|---|---|
| `news-60` | News in 60 seconds (fill in) ✎ | 9:16 | ~21 s | `breaking-news` | hook → timeline → bigNumber → list → outro |
| `news-feature` | Strange news story (fill in your story) ✎ | 16:9 | ~29 s | `storybook-day` | hook → flipCounter → dialog → bigNumber → list → outro |

### Education

| id | Name | Ratio | Length | Style | Scenes |
|---|---|---|---|---|---|
| `quiz-3` | Three-question quiz | 9:16 | ~24 s | `pixel-game` | hook → quiz → quiz → quiz → outro |

### Kids

| id | Name | Ratio | Length | Style | Scenes |
|---|---|---|---|---|---|
| `kids-animals` | Guess the animal sound (kids) | 16:9 | ~24 s | `kids-play` | hook → quiz → quiz → quiz → outro |

### Stories

| id | Name | Ratio | Length | Style | Scenes |
|---|---|---|---|---|---|
| `folk-tale` | The ant and the grasshopper (story) | 16:9 | ~28 s | `night-storybook` | hook → dialog → illustration → dialog → quote → outro |

### Religion

| id | Name | Ratio | Length | Style | Scenes |
|---|---|---|---|---|---|
| `ramadan-habits` | Five Ramadan habits | 9:16 | ~18 s | `islamic-serene` | hook → steps → quote → outro |

### Motivation

| id | Name | Ratio | Length | Style | Scenes |
|---|---|---|---|---|---|
| `kinetic-quote` | Kinetic typography quote ✎ | 9:16 | ~14 s | `sport-energy` | textPunch → textPunch → textPunch → quote → outro |

### Entertainment

| id | Name | Ratio | Length | Style | Scenes |
|---|---|---|---|---|---|
| `top-5` | Top 5 countdown (fill in) ✎ | 9:16 | ~24 s | `breaking-news` | hook → ranking → ranking → ranking → ranking → ranking → outro |

### Tutorial

| id | Name | Ratio | Length | Style | Scenes |
|---|---|---|---|---|---|
| `how-to-steps` | How-to tutorial (fill in) ✎ | 9:16 | ~22 s | `school-notebook` | hook → list → steps → mythFact → outro |

### Business

| id | Name | Ratio | Length | Style | Scenes |
|---|---|---|---|---|---|
| `before-after` | Before and after (fill in) ✎ | 9:16 | ~22 s | `neo-brutal` | hook → versus → steps → bigNumber → outro |
| `brand-intro` | Channel intro / logo opener (5 s) ✎ | 16:9 | ~5 s | `neo-brutal` | textPunch → outro |
| `coffee-showcase` | Coffee facts (every data scene) | 9:16 | ~52 s | `neo-brutal` | textPunch → timeline → versus → chart → quiz → steps → compare → ranking → quote → bigNumber → outro |
| `data-report` | Data report (fill in) ✎ | 16:9 | ~21 s | `minimal-swiss` | hook → chart → compare → bigNumber → outro |
| `event-invite` | Event invitation (fill in) ✎ | 9:16 | ~15 s | `luxury-gold` | hook → flipCounter → list → outro |
| `product-ad` | Product ad (fill in your product) ✎ | 9:16 | ~19 s | `retro-pastel` | hook → illustration → list → bigNumber → outro |

### 3D

| id | Name | Ratio | Length | Style | Scenes |
|---|---|---|---|---|---|
| `isometric-exploded` | What is inside a phone? (exploded view) | 16:9 | ~20 s | `minimal-swiss` | hook → scene3d → list → outro |

## The formats behind them

| Format | Example templates | What makes it work |
|---|---|---|
| Everyday mystery explained | moon-follows-us, why-seven-days, earth-day-length | A question everyone has asked, a NO stamp, a distance or time tag, one clear reason |
| Record challenged | not-number-one, older-than, greenland-vs-africa | A famous "biggest/first" claim, a second way of measuring, bars that flip the winner |
| Distance made human | how-far-is-it, deep-sea, planet-3d | A huge number, then a car trip, a year flip or a 3D side-by-side that you can feel |
| Is X really Y? | living-dinosaur, animal-myth | A ransom-note title or MYTH? stamp, a family tree or a myth card, a funny ending |
| Lost history | lost-kingdom, route-of-labor, frozen-city, year-without-summer | A year flip, a three-event timeline, one human cost, how we know |
| Geology under your feet | lake-was-volcano, hidden-giant | A cross-section with layers, a magma chamber or hidden threads, one area or age number |
| Mystery | ghost-ship, fell-from-space | A date, the people involved, the myth people repeat, the theories, an open question |
| What if | what-if-hole | A planet cross-section with a fall, two numbers, the twist |
| Weird animal fact | weird-animal-fact | The reveal, the why, a number, a thought bubble |
| Sun and shadow | day-without-shadow | `sunPath` scene: the sun's arc and a shadow that follows it |
| Study case | ice-floats | Iceberg, bars, molecules, why it matters |
| Business | product-ad, brand-intro, before-after, data-report, event-invite | Problem hook, product, benefits, price or number, call to action |
| Words and lists | kinetic-quote, top-5, quiz-3, how-to-steps, news-60, ramadan-habits | One beat per word or item, numbered, a question at the end |
| Characters and stories | folk-tale, two-person-chat, kids-animals, news-feature | A cast that talks with bubbles, a moral card or a takeaway |
| 3D | isometric-exploded, planet-3d | Isometric exploded view; planets side by side |
