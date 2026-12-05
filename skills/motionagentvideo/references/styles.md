# Visual styles (24) and custom styles

All styles live in `engine/styles.json`. One spec renders in any style
(`--style <id>`), because spec colors use palette tokens (`@accent`, `@warm`, …).
Characters and 3D objects use the same tokens, so they recolor with the style too.

| id | Look | Good for | Motion | Transition |
|---|---|---|---|---|
| `pop-cartoon` | bright, thick outlines, playful | science and general facts, education | bouncy | wipe |
| `night-science` | dark, stars, glow | space, physics, tech, mystery | smooth | zoom |
| `school-notebook` | ruled paper, handwriting, highlighter | tutorials, study notes, summaries | wobbly | slide |
| `neo-brutal` | hard shadows, capitals | business, products, startups, opinion | crisp | slide |
| `breaking-news` | black, red and yellow, bold | news, trends, "shocking facts" | crisp | wipe |
| `minimal-swiss` | clean grid, red accent | data, economics, corporate | smooth | slide |
| `retro-pastel` | pastels, checkerboard | lifestyle, food, music | bouncy | zoom |
| `history-archive` | old paper, classic serif | history, kingdoms, biographies | smooth | flash |
| `cyber-neon` | neon, scanlines | gaming, AI, tech | crisp | flash |
| `calm-nature` | soft greens, friendly serif | nature, health, environment | smooth | zoom |
| `comic-halftone` | halftone dots, comic lettering | funny stories, drama, plot twists | bouncy | flash |
| `pixel-game` | 8-bit, stepped motion | gaming, nostalgia, quizzes | stepped | wipe |
| `luxury-gold` | black and gold, elegant serif | property, fashion, premium brands | smooth | zoom |
| `islamic-serene` | cream, green and gold, geometric pattern | religious talks, Ramadan, inspiring stories | smooth | zoom |
| `kids-play` | rainbow, confetti, round | kids' education, letters and animals | bouncy | zoom |
| `sport-energy` | black and neon, slanted capitals | sports, fitness, motivation | crisp | slide |
| `night-storybook` | flat night landscapes, soft navy, rounded type | "why does X happen", astronomy for everyone, fables | bouncy | zoom |
| `storybook-day` | sunny flat illustration, sky blue, rounded type | geography, nature, travel, records | bouncy | zoom |
| `paper-collage` | kraft paper, cut-paper letters (ransom-note titles), grain | evolution, quirky animal facts, scrapbook look | wobbly | slide |
| `royal-manuscript` | gold on indigo, Cinzel and Cormorant | kingdoms, empires, legends, ancient history | smooth | flash |
| `vintage-map` | sepia paper, IM Fell English | routes, expeditions, history over a map | smooth | slide |
| `holo-hud` | dark sci-fi screen, cyan, uppercase Rajdhani, scanlines | "what if" simulations, space debris, data-heavy science | crisp | flash |
| `painted-dusk` | purple-orange dusk, Playfair and Lora | disasters, volcanoes, deep time, drama | smooth | zoom |
| `low-poly` | soft pastel blue, Baloo 2, geometric | sun and shadow, simple 3D explainers, playful science | bouncy | zoom |

## Picking a style when the user does not name one

1. Match the topic against "Good for".
2. Match the audience: kids → `kids-play`; professionals → `minimal-swiss` or `neo-brutal`.
3. Match the user's wording: "spooky" or "mystery" → `night-science` or `history-archive`,
   "funny" → `pop-cartoon` or `comic-halftone`, "elegant" → `luxury-gold`, "storybook" → `night-storybook` or `storybook-day`,
   "sci-fi" → `holo-hud`, "old map" → `vintage-map`, "cinematic" → `painted-dusk`.
4. Offer 4 to 6 of them in the brief (see `brief.md` § Style menu) and let the user pick.

## Custom style (following a brand or the user's wishes)

`style` can be an object: take a base style and override what the user asked for.

```jsonc
"style": {
  "base": "neo-brutal",
  "colors": { "accent": "#00A86B", "accent2": "#FF7A00", "bg": "#FFFBF2" },
  "fonts": { "display": "Poppins", "body": "Poppins", "google": "Poppins:wght@600;800" },
  "motion": "bouncy",
  "transition": "zoom",
  "caption": "pill",
  "titleCase": "none"
}
```

Every key that can be overridden:

| Key | Values |
|---|---|
| `colors` | `bg bg2 ink line card accent accent2 accent3 warm cool green muted` (hex) |
| `fonts` | `display`, `body` = Google Font names; `google` = Google Fonts URL parameter (`Font+Name:wght@600;800`, join several with `&family=`) |
| `motion` | `bouncy` · `crisp` · `smooth` · `wobbly` (handwritten jitter) · `stepped` (pixel-style) |
| `transition` | `wipe` · `slide` · `zoom` · `flash` · `cut` |
| `caption` | `pill` · `box` · `glow` · `marker` · `plain` · `plain-dark` |
| `highlight` | `marker` (highlighter) · `color` · `box` |
| `pattern` | `dots grid swissgrid ruled stripes speedlines checker halftone scanlines pixelgrid grain finelines geometric confetti leaves stars none` |
| `shadow` | `hard` · `brutal` · `soft` · `glow` · `none` |
| `outline` | line thickness (0 = no outlines) |
| `radius` | card corner radius (px) |
| `titleCase` | `none` · `uppercase` |
| `titleEffect` | `ransom` (each title letter on a paper scrap, as in `paper-collage`) |
| `titleSkew` | title slant in degrees (for example -8) |
| `blobs` | `true/false` soft color blobs in the background |
| `progress` | `true/false` progress bar |

When the user gives brand colors: put the main color in `accent` and the second in `accent2`;
make sure `ink` contrasts with `bg` (dark text on a light background or the reverse).

To add a permanent style, add an entry to `engine/styles.json` with all the keys above plus `name` and `bestFor`.
