# Katalog gaya visual (16) + gaya custom

Semua gaya ada di `engine/styles.json`. Satu spec bisa dirender di gaya mana pun
(`--style <id>`), karena warna di spec memakai token palet (`@accent`, `@warm`, …).

| id | Nama | Mood | Cocok untuk | Gerak | Transisi |
|---|---|---|---|---|---|
| `pop-kartun` | Pop Kartun | cerah, outline tebal, lucu | explainer sains/fakta umum, edukasi | memantul | wipe |
| `malam-sains` | Malam Sains | gelap, bintang, glow | luar angkasa, fisika, teknologi, misteri | halus | zoom |
| `kertas-sekolah` | Kertas Sekolah | buku tulis, tulisan tangan, stabilo | tutorial, belajar, rangkuman | goyang | slide |
| `neo-brutal` | Neo Brutal | bayangan keras, huruf kapital | bisnis, produk, startup, opini | tegas | slide |
| `berita-kilat` | Berita Kilat | hitam-merah-kuning, tegas | berita, trending, "fakta mengejutkan" | tegas | wipe |
| `minimal-swiss` | Minimal Swiss | bersih, grid, merah aksen | data, ekonomi, korporat | halus | slide |
| `retro-pastel` | Retro Pastel | pastel, kotak catur | lifestyle, kuliner, musik | memantul | zoom |
| `arsip-sejarah` | Arsip Sejarah | kertas tua, serif klasik | sejarah, kerajaan, biografi | halus | flash |
| `cyber-neon` | Cyber Neon | neon, scanline | gaming, AI, teknologi | tegas | flash |
| `alam-teduh` | Alam Teduh | hijau lembut, serif ramah | alam, kesehatan, lingkungan | halus | zoom |
| `komik-halftone` | Komik Halftone | titik halftone, huruf komik | cerita lucu, drama, plot twist | memantul | flash |
| `pixel-game` | Pixel Game | 8-bit, gerak patah-patah | gaming, nostalgia, kuis | bertahap | wipe |
| `mewah-emas` | Mewah Emas | hitam-emas, serif elegan | properti, fashion, brand premium | halus | zoom |
| `islami-teduh` | Islami Teduh | krem-hijau-emas, pola geometris | kajian, Ramadan, kisah teladan | halus | zoom |
| `ceria-anak` | Ceria Anak | pelangi, konfeti, bulat | edukasi anak, mengenal huruf/hewan | memantul | zoom |
| `sport-energi` | Sport Energi | hitam-neon, miring, kapital | olahraga, fitness, motivasi | tegas | slide |

## Cara memilih (kalau user tidak menyebut gaya)

1. Cocokkan topik dengan kolom "Cocok untuk".
2. Sesuaikan dengan audiens: anak → `ceria-anak`; profesional → `minimal-swiss`/`neo-brutal`.
3. Sesuaikan dengan mood kata-kata user: "seram/misteri" → `malam-sains` atau `arsip-sejarah`,
   "lucu" → `pop-kartun`/`komik-halftone`, "elegan" → `mewah-emas`.

## Gaya custom (mengikuti brand / keinginan user)

`style` boleh berupa objek: ambil gaya dasar lalu timpa bagian yang diminta.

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

Semua kunci yang bisa ditimpa:

| Kunci | Nilai |
|---|---|
| `colors` | `bg bg2 ink line card accent accent2 accent3 warm cool green muted` (hex) |
| `fonts` | `display`, `body` = nama Google Font; `google` = parameter URL Google Fonts (`Nama+Font:wght@600;800`, beberapa font digabung `&family=`) |
| `motion` | `bouncy` (memantul) · `crisp` (cepat tegas) · `smooth` (halus) · `wobbly` (goyang tulisan tangan) · `stepped` (patah-patah ala pixel) |
| `transition` | `wipe` · `slide` · `zoom` · `flash` · `cut` |
| `caption` | `pill` · `box` · `glow` · `marker` · `plain` · `plain-dark` |
| `highlight` | `marker` (stabilo) · `color` · `box` |
| `pattern` | `dots grid swissgrid ruled stripes speedlines checker halftone scanlines pixelgrid grain finelines geometric confetti leaves stars none` |
| `shadow` | `hard` · `brutal` · `soft` · `glow` · `none` |
| `outline` | ketebalan garis (0 = tanpa garis) |
| `radius` | kelengkungan sudut kartu (px) |
| `titleCase` | `none` · `uppercase` |
| `titleSkew` | kemiringan judul dalam derajat (mis. -8) |
| `blobs` | `true/false` gumpalan warna lembut di latar |
| `progress` | `true/false` progress bar |

Kalau user memberi warna brand: taruh warna utama di `accent`, warna kedua di `accent2`;
pastikan `ink` kontras dengan `bg` (teks gelap di latar terang atau sebaliknya).

Gaya baru permanen: tambahkan entri baru di `engine/styles.json` dengan semua kunci di atas.
