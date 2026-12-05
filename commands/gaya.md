---
description: Tampilkan katalog 16 gaya & 24 template, atau buat gaya custom dari brand user
argument-hint: [kosong | nama gaya | deskripsi brand: warna, font, mood]
---

Pakai skill `motionagentvideo`.

Input: $ARGUMENTS

- Kalau kosong: tampilkan tabel gaya dari `${CLAUDE_PLUGIN_ROOT}/skills/motionagentvideo/references/styles.md`
  dan daftar singkat 24 template dari `references/templates.md`. Tawarkan render galeri:
  `node ${CLAUDE_PLUGIN_ROOT}/scripts/gallery.mjs <spec.json>` (satu still per gaya).
- Kalau berisi nama gaya: jelaskan gaya itu dan render 1 still contoh memakai
  `${CLAUDE_PLUGIN_ROOT}/examples/langit-biru/spec.json --style <id> --still 2.5`.
- Kalau berisi deskripsi brand/mood: susun objek `style` custom (base + override colors/fonts/motion/…),
  cek kontras teks vs latar, tampilkan JSON-nya, dan render 1 still contoh.
