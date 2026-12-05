# Naskah, tempo & varian

## Rumus hook (3 detik pertama)

Pilih satu, sesuaikan topik:

| Rumus | Contoh |
|---|---|
| Pertanyaan yang semua orang pernah pikirkan | "Kenapa bulan kayak ngikutin kita?" |
| Bantahan anggapan umum | "Everest bukan gunung tertinggi. Serius." |
| Angka mengejutkan | "Hiu sudah ada sebelum pohon." |
| Taruhan / tantangan | "Cuma 1 dari 10 orang bisa jawab ini." |
| Cerita di tengah aksi | "Tahun 1815, musim panas tiba-tiba hilang…" |
| Masalah penonton | "Kopi kamu pahit terus? Ini sebabnya." |

Hook di layar = 3–7 kata (scene `hook` atau `textPunch`), sorot 1 kata kunci dengan `highlight`.

## Tempo

- Bahasa Indonesia santai ≈ **2,3 kata/detik** voiceover.
- Durasi scene ≈ kata ÷ 2,3 + 0,8 detik (napas + animasi masuk). Minimum 2,5 detik.
- Ganti visual tiap 3–6 detik. Shorts ideal 6–10 scene.
- Teks di layar maksimal ±12 kata per kartu; sisanya biarkan di `vo`.
- Tutup dengan payoff (jawaban/kesimpulan) + CTA singkat.

## Gaya bahasa

- Default: Bahasa Indonesia santai-sopan ("kamu", "kita", "ternyata", "serius").
- Ikuti permintaan user: formal, gaul, bahasa daerah, English, dll.
- Kalimat pendek. Satu ide per scene. Hindari istilah tanpa penjelasan.
- Fakta & angka harus akurat. Gunakan "sekitar", "diperkirakan" untuk angka perkiraan.

## Varian ("probabilitas lainnya")

Saat user minta pilihan, belum yakin, atau prompt-nya terbuka, buat 3 varian yang
benar-benar berbeda, bukan sekadar ganti warna:

| Varian | Gaya visual | Sudut hook | Tempo |
|---|---|---|---|
| A: aman | gaya paling cocok dengan topik | pertanyaan | standar (~35 dtk) |
| B: berani | gaya kontras (mis. `komik-halftone`, `berita-kilat`) | bantahan / angka mengejutkan | cepat (~25 dtk, banyak `textPunch`) |
| C: premium / beda audiens | `minimal-swiss`, `mewah-emas`, atau `ceria-anak` | cerita | lebih tenang (~45 dtk) |

Cara cepat: satu spec yang sama + `--style` berbeda (warna props pakai token `@...`).
Cara lengkap: tiga file spec dengan hook & urutan scene berbeda.
Tampilkan ke user: nama varian, 1 kalimat bedanya, dan still/MP4 masing-masing.

## Checklist sebelum render

- [ ] Hook ≤ 3 detik dan ada kata yang disorot
- [ ] Tiap scene punya `vo` (atau sengaja tanpa suara)
- [ ] Tidak ada teks yang lebih dari ±12 kata di satu kartu
- [ ] Props tidak masuk zona caption & tidak keluar frame
- [ ] Angka & fakta sudah dicek
- [ ] Outro punya CTA (follow / komentar / beli / simpan)
