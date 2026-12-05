---
description: Bikin 3 varian video (beda gaya, hook, tempo) dari satu topik supaya user tinggal pilih
argument-hint: <topik atau path spec.json yang sudah ada>
---

Pakai skill `motionagentvideo`. Buat 3 varian dari:

$ARGUMENTS

Ikuti `${CLAUDE_PLUGIN_ROOT}/skills/motionagentvideo/references/naskah.md` § Varian:
- A, aman: gaya paling cocok, hook pertanyaan, tempo standar.
- B, berani: gaya kontras, hook bantahan/angka, tempo cepat.
- C, premium / audiens lain: gaya tenang, hook cerita.

Kalau input berupa spec yang sudah ada, minimal render ulang dengan 3 gaya berbeda (`--style`).
Simpan tiap varian di `video/<slug>/varian-a|b|c/`. Render still di detik yang sama untuk ketiganya
dan gabungkan jadi satu gambar perbandingan (ffmpeg hstack), lalu render MP4 varian yang dipilih user
(atau ketiganya kalau user minta). Tutup dengan tabel: varian, gaya, hook, durasi, path.
