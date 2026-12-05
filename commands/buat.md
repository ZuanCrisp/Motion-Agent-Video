---
description: Bikin video motion graphic/explainer dari prompt (naskah → storyboard → MP4)
argument-hint: <topik atau prompt video> [gaya] [rasio] [durasi]
---

Pakai skill `motionagentvideo` untuk membuat video dari permintaan berikut:

$ARGUMENTS

Langkah:
1. Baca `${CLAUDE_PLUGIN_ROOT}/skills/motionagentvideo/SKILL.md` dan `references/spec-schema.md`.
2. Tentukan template dari `references/templates.md` dan gaya dari `references/styles.md`
   (permintaan user selalu menang atas default). Sebutkan asumsi yang kamu ambil dalam 1–3 baris.
3. Tulis naskah + spec JSON di `video/<slug>/spec.json` di folder kerja user.
4. Render still untuk dicek: `node ${CLAUDE_PLUGIN_ROOT}/scripts/render.mjs video/<slug>/spec.json --still <3-4 waktu>`,
   lihat hasilnya, perbaiki yang tabrakan/kepotong.
5. Render MP4: `node ${CLAUDE_PLUGIN_ROOT}/scripts/render.mjs video/<slug>/spec.json`.
6. Laporkan path MP4, gaya, durasi, jumlah scene, lalu tawarkan varian gaya / versi 16:9 / voiceover.
