# Spec JSON: skema lengkap

```jsonc
{
  "title": "Judul internal",
  "format": "9:16",            // "9:16" | "16:9" | "1:1" | "4:5"
  "fps": 30,
  "style": "pop-kartun",       // id gaya, ATAU objek override (lihat styles.md)
  "captions": true,            // subtitle otomatis dari `vo` tiap scene (false = mati)
  "progress": true,            // progress bar atas (kalau gaya mendukung)
  "meta": {
    "handle": "@akunkamu",     // watermark pojok + di outro
    "logo": "logo.png",        // opsional, path relatif ke spec.json
    "locale": "id-ID"          // format angka (5,8 vs 5.8)
  },
  "audio": { "src": "musik.mp3", "volume": 0.15 },   // opsional, musik latar
  "scenes": [ /* lihat di bawah */ ]
}
```

## Field umum semua scene

| Field | Arti |
|---|---|
| `type` | jenis scene (tabel di bawah) |
| `duration` | detik (default 4) |
| `vo` | naskah voiceover; juga jadi subtitle |
| `caption` | teks subtitle khusus (kalau beda dari `vo`) |
| `voFile` | file audio voiceover scene ini (render dengan `--fit-audio`) |
| `highlight` | daftar kata yang diberi warna/marker, tulis persis seperti di teks (termasuk tanda baca) |
| `props` | elemen ilustrasi bebas (lihat § Props) |
| `bg` | warna latar khusus scene, mis. `"@bg2"` atau `"#101010"` |
| `transition` | transisi MASUK ke scene ini: `wipe` `slide` `zoom` `flash` `cut` |

## 16 jenis scene

| type | Kegunaan | Field khusus |
|---|---|---|
| `hook` (alias `title`) | pembuka / judul besar | `kicker`, `title`, `sub`, `size`, `y` |
| `textPunch` | kalimat menghentak kata per kata | `lines` [..] atau `text`, `stack` (semua baris tampil), `size` |
| `illustration` | panggung bebas untuk props + judul + catatan | `title`, `note`, `noteAt`, `noteY` |
| `bigNumber` (alias `stat`) | angka besar menghitung naik | `title`, `value`, `from`, `decimals`, `prefix`, `suffix`, `label`, `icon`, `countDur` |
| `list` | poin-poin muncul bergantian | `title`, `items`: [string \| {icon, head, text, color}], `times` |
| `steps` | langkah bernomor, langkah aktif disorot | sama dengan `list` |
| `compare` | bar horizontal membandingkan nilai | `title`, `items`: [{label, value, icon, color, unit}], `unit`, `max`, `decimals` |
| `chart` | grafik batang vertikal | `title`, `items`: [{label, value, color, highlight}], `unit`, `prefix`, `highlightIndex`, `max`, `decimals` |
| `timeline` | linimasa sejarah/proses | `title`, `events`: [{year, text, icon, color}] |
| `versus` | A vs B | `title`, `a`/`b`: {name, icon, sub, color, points[]}, `rows`: [{label, a, b, win:"a"\|"b"}] |
| `mythFact` | kartu MITOS lalu dibalik jadi FAKTA | `title`, `myth`, `fact`, `revealAt`, `mythLabel`, `factLabel` |
| `quiz` | pertanyaan + pilihan + timer + jawaban | `question`, `options` [..], `answer` (indeks dari 0), `revealAt` |
| `ranking` | item hitung mundur (#5 … #1) | `rank`, `title`, `desc`, `icon` |
| `quote` | kutipan | `text`, `author`, `icon` |
| `image` | foto/gambar user dengan efek Ken Burns | `src`, `frame`: "full"\|"polaroid", `title`, `credit`, `tilt`, `kenBurns` {from,to,panX,panY} |
| `outro` | penutup + ajakan | `title`, `sub`, `cta`, `handle` |

Tips: item `list`/`steps` muncul merata dari detik 0,55 sampai ~72% durasi; atur sendiri dengan `times: [0.5, 1.8, 3.1]` agar pas dengan voiceover.

## Props (ilustrasi bebas, bisa dipasang di scene mana pun)

Posisi `x`, `y` = 0–1 relatif frame (0,0 kiri-atas). `size` = persen sisi terpendek frame.

```jsonc
{ "icon": "sun", "face": true, "x": 0.8, "y": 0.2, "size": 22,
  "at": 0.4,                 // detik muncul (relatif awal scene)
  "enter": "drop",           // pop | rise | drop | slide-left | slide-right | zoom | spin | slam | fade | none
  "loop": "float",           // float | bob | spin | pulse | wiggle | sway | shake | none
  "loopAmt": 1,              // kekuatan loop
  "moveTo": { "x": 0.3, "y": 0.5, "at": 1.5, "dur": 1.2 },   // bergerak pindah
  "exitAt": 3.2,             // menghilang
  "rotate": 0, "flip": false, "z": 1, "opacity": 1 }
```

Sumber visual prop (pilih satu):
- `"icon"`: ikon kartun bawaan yang otomatis mengikuti warna & outline gaya:
  `sun moon cloud earth molecule eye star bulb check cross question heart coin clock book rocket crown flag pin fire buddy`
  (`buddy` = maskot kecil yang melambai & berkedip; `face: true` memberi wajah pada ikon lain).
- `"emoji"`: emoji apa pun (🍜 🦖 🏯 …).
- `"src"`: gambar user (PNG transparan paling bagus), `round: true` untuk bulat.
- `"shape"`:
  - `circle` / `rect` (`color`, `h`, `radius`, `outline:false`), `burst` (ledakan bintang di belakang objek),
  - `text` (`text`, `size`, `color`, `weight`),
  - `wave` gelombang animasi: `x`,`y` titik kiri, `width`, `wavelength`, `amplitude`, `speed`, `stroke`, `color`, `label`, `dur` (lama tergambar),
  - `arrow` / `line`: `from` [x,y], `to` [x,y], `curve` (lengkung), `dashed`, `stroke`, `headSize`, `color`, `label`, `dur`.

Warna bisa hex (`"#FF4D4D"`) atau token palet gaya: `@bg @bg2 @ink @line @card @accent @accent2 @accent3 @warm @cool @green @muted`.
Pakai token supaya ganti gaya = warna ikut menyesuaikan.

## Zona aman

| Format | Judul | Konten | Caption |
|---|---|---|---|
| 9:16 | y ≈ 0,15 | y 0,25–0,70 | y ≈ 0,79 (hindari 0,74–0,86) |
| 16:9 | y ≈ 0,14 | y 0,27–0,80 | y ≈ 0,88 |

## Perintah render

```
node scripts/render.mjs spec.json                 # MP4 dengan gaya di spec
node scripts/render.mjs spec.json --style malam-sains --out varian.mp4
node scripts/render.mjs spec.json --still 1,5.5,12 # PNG untuk dicek
node scripts/render.mjs spec.json --fit-audio      # durasi scene ikut file voFile
node scripts/build-preview.mjs spec.json           # preview HTML interaktif
```
