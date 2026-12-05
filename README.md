# motionagentvideo

Plugin Claude Code yang mengubah satu kalimat permintaan jadi video motion graphic MP4.
Agent menulis naskah, memilih template dan gaya, menyusun scene, lalu merender videonya.
Ada juga versi prompt untuk ChatGPT, Gemini, dan agent lain.

<p align="center">
  <img src="docs/demo.gif" width="300" alt="Cuplikan video contoh: Kenapa langit warnanya biru?, gaya Pop Kartun">
</p>

<p align="center">
  Video di atas dibuat dari <a href="examples/langit-biru/spec.json">satu file spec</a>.
  Versi lengkap 38 detik: <a href="docs/demo-langit-biru.mp4">docs/demo-langit-biru.mp4</a>
</p>

## Dari prompt ke MP4

Kamu cukup bilang ke agent:

```
/motionagentvideo:buat short 35 detik "kenapa langit biru?", gaya kartun, handle @akunku
```

Agent lalu mengerjakan ini:

1. Memilih kerangka video (di contoh ini template `kenapa`: hook, mekanisme, angka kunci, mitos, bonus, penutup).
2. Menulis naskah per scene. Naskah itu sekaligus jadi subtitle.
3. Menyusun `spec.json`: jenis scene, durasi, teks di layar, ikon, panah, gelombang.
4. Merender beberapa frame sebagai PNG, mengecek hasilnya, membetulkan yang tabrakan.
5. Merender MP4 1080×1920.

Engine-nya HTML biasa. Setiap properti visual dihitung dari waktu, jadi frame ke-500 bisa
dirender tanpa memutar frame 1 sampai 499. Chromium headless memotret tiap frame, ffmpeg
menggabungkannya. Di mesin uji 4 core, video 38 detik selesai dirender sekitar 31 detik.

## Pasang

### Claude Code

```
/plugin marketplace add ZuanCrisp/Motion-Agent-Video
```

```
/plugin install motionagentvideo@motionagentvideo-marketplace
```

Renderer butuh Node 18+, ffmpeg, dan Chromium untuk Playwright. Jalankan sekali di folder plugin:

```bash
npm install && npx playwright install chromium
```

Kalau belum terpasang, agent biasanya menawarkan untuk menjalankannya sendiri.

### ChatGPT, Gemini, Claude.ai, atau agent chat lain

Salin isi [`portable/SYSTEM_PROMPT.md`](portable/SYSTEM_PROMPT.md) ke Custom GPT, Gem, atau
Project instructions. Agent akan membalas dengan spec JSON. Buka [`preview.html`](preview.html)
di browser, tempel JSON-nya, klik Terapkan. Preview bisa diputar, digeser, dan diganti gayanya.
Untuk jadi MP4 tetap perlu renderer di laptop (`node scripts/render.mjs spec.json`).

### Codex, Cursor, Antigravity, Gemini CLI

Clone repo ini dan buka foldernya. [`AGENTS.md`](AGENTS.md) mengarahkan agent ke skill yang sama.

## Perintah

| Perintah | Isinya |
|---|---|
| `/motionagentvideo:buat <prompt>` | Video lengkap dari prompt |
| `/motionagentvideo:varian <topik>` | Tiga versi berbeda (gaya, hook, tempo) untuk dibandingkan |
| `/motionagentvideo:gaya [brand]` | Katalog gaya, atau gaya custom dari warna dan font brand kamu |

Prompt biasa juga jalan, misalnya "bikinin video promo kopi susu aren buat Reels, warna brand
coklat dan krem, ada foto produk di `produk.png`".

## 16 gaya visual

![Satu scene yang sama dirender di 16 gaya](docs/galeri-gaya.png)

Baris atas dari kiri: `pop-kartun`, `malam-sains`, `kertas-sekolah`, `neo-brutal`, `berita-kilat`,
`minimal-swiss`, `retro-pastel`, `arsip-sejarah`.
Baris bawah: `cyber-neon`, `alam-teduh`, `komik-halftone`, `pixel-game`, `mewah-emas`,
`islami-teduh`, `ceria-anak`, `sport-energi`.

Setiap gaya punya palet, font, cara bergerak, transisi antar-scene, bentuk subtitle, dan pola latar
sendiri. Gaya `pixel-game` misalnya bergerak patah-patah dan memakai font 8-bit, sedangkan
`kertas-sekolah` sedikit bergoyang seperti tulisan tangan. Warna di spec ditulis sebagai token
(`@accent`, `@warm`), jadi satu spec bisa langsung dirender ulang di gaya lain:

```bash
node scripts/render.mjs examples/langit-biru/spec.json --style malam-sains
```

Daftar lengkap dan panduan memilih ada di [`references/styles.md`](skills/motionagentvideo/references/styles.md).

## 16 jenis scene

![Scene dari video contoh langit biru](docs/scene-langit-biru.png)

![Scene timeline, versus, chart, kuis, langkah, dan ranking](docs/scene-showcase.png)

`hook` dan `textPunch` untuk pembuka. `illustration` adalah panggung bebas untuk ikon, emoji,
gambar, panah, dan gelombang. `bigNumber` menghitung angka naik. `list` dan `steps` menampilkan
poin satu per satu. `compare` dan `chart` untuk data. `timeline` untuk urutan waktu. `versus`
untuk A lawan B. `mythFact` menampilkan kartu mitos yang berbalik jadi fakta. `quiz` punya timer
dan jawaban. `ranking` untuk hitung mundur Top 5. Sisanya `quote`, `image` (foto dengan efek Ken
Burns), dan `outro`.

Semua layout menyesuaikan rasio. Ini spec yang sama dalam 16:9 untuk YouTube:

![Scene timeline dan versus dalam format 16:9](docs/format-16x9.png)

Ada 21 ikon kartun bawaan (matahari, bumi, molekul, roket, maskot kecil yang melambai, dan
lainnya). Warnanya ikut gaya yang dipakai. Field setiap scene dijelaskan di
[`references/spec-schema.md`](skills/motionagentvideo/references/spec-schema.md).

## 24 template format

Template menentukan urutan scene. Agent memilih yang paling pas, dan kamu boleh minta urutan lain.

| Kelompok | Template |
|---|---|
| Edukasi dan fakta | kenapa, mitos-fakta, top-n, angka-gila, istilah, skala, kuis, anak |
| Sejarah dan cerita | sejarah-singkat, misteri, biografi, plot-twist |
| Tutorial dan tips | tutorial, resep, tips-cepat, before-after |
| Bisnis dan promosi | promo-produk, peluncuran, perbandingan, data-laporan, event |
| Berita dan opini | berita-60, opini, motivasi |

Struktur tiap template ada di [`references/templates.md`](skills/motionagentvideo/references/templates.md).

## Mengikuti permintaan kamu

Default gaya dan template selalu kalah oleh permintaan user. Beberapa contoh terjemahannya ke spec:

```jsonc
// "warna brand aku hijau tosca dan oranye, font Poppins"
"style": {
  "base": "pop-kartun",
  "colors": { "accent": "#FF7A00", "accent2": "#14B8A6" },
  "fonts": { "display": "Poppins", "body": "Poppins", "google": "Poppins:wght@600;800" }
}

// "tanpa subtitle"
"captions": false

// "pakai foto produk sama logo aku"
{ "type": "image", "src": "produk.png", "frame": "polaroid", "title": "Kopi susu aren" }
"meta": { "logo": "logo.png", "handle": "@tokokopi" }

// "transisinya geser aja"
"style": { "base": "neo-brutal", "transition": "slide" }
```

Rasio bisa 9:16, 16:9, 1:1, atau 4:5. Musik latar lewat `"audio"`. Voiceover bisa dipasang per
scene dengan `"voFile"`, lalu `--fit-audio` membuat durasi scene mengikuti panjang suaranya.

## Render dari terminal

```bash
node scripts/render.mjs spec.json                   # MP4 dengan gaya di spec
```

```bash
node scripts/render.mjs spec.json --still 1,6,12    # PNG di detik tertentu, buat ngecek
```

```bash
node scripts/render.mjs spec.json --style arsip-sejarah --out sejarah.mp4
```

```bash
node scripts/gallery.mjs spec.json                  # satu frame di tiap gaya, jadi satu gambar
```

```bash
node scripts/build-preview.mjs spec.json --out preview.html
```

## Isi repo

```
.claude-plugin/     manifest plugin dan marketplace
commands/           /buat, /varian, /gaya
skills/motionagentvideo/
  SKILL.md          alur kerja agent
  references/       skema spec, 24 template, 16 gaya, panduan naskah
engine/             motion-engine.js, styles.json, player.html
scripts/            render.mjs, gallery.mjs, build-preview.mjs
portable/           prompt untuk ChatGPT, Gemini, dan agent lain
examples/           langit-biru (contoh utama), showcase-kopi (semua jenis scene)
preview.html        preview mandiri, bisa dibuka tanpa server
```

## Batasan

- Ini motion graphic 2D: teks, ikon, diagram, foto. Belum ada karakter yang berjalan, lip-sync, atau 3D.
- Font diambil dari Google Fonts, jadi render pertama butuh internet.
- Emoji tampil sesuai font emoji di sistem yang merender.
- Voiceover tidak dibuat oleh plugin ini. Pakai file audio sendiri atau konektor TTS seperti ElevenLabs.
- Agent bisa salah fakta. Cek angka dan klaim sebelum video diunggah.
