# AGENTS.md: motionagentvideo

Instruksi untuk agent coding (Codex, Cursor, Antigravity, Gemini CLI, Claude Code, dan lain-lain) yang membuka repo ini.

Kalau user minta dibuatkan video, ikuti `skills/motionagentvideo/SKILL.md`. Isinya alur lengkap:
keinginan user → template → naskah → `spec.json` → cek still → render MP4.

Referensi yang wajib dibaca sebelum menulis spec:
- `skills/motionagentvideo/references/spec-schema.md`: semua jenis scene, props, dan zona aman
- `skills/motionagentvideo/references/templates.md`: 24 kerangka video
- `skills/motionagentvideo/references/styles.md`: 16 gaya dan cara membuat gaya custom
- `skills/motionagentvideo/references/naskah.md`: hook, tempo, dan varian

Perintah:
```
npm install && npx playwright install chromium   # sekali saja; butuh ffmpeg di PATH
node scripts/render.mjs <spec.json> --still 1,6,12   # cek frame
node scripts/render.mjs <spec.json> [--style <id>] [--out hasil.mp4]
node scripts/build-preview.mjs <spec.json> --out preview.html
node scripts/gallery.mjs <spec.json>             # satu still untuk tiap gaya
```

Jangan mengubah `engine/motion-engine.js` hanya untuk satu video. Atur lewat spec atau override `style`.
Mengubah engine boleh kalau user meminta fitur baru. Setelah itu, render ulang `examples/*/spec.json` untuk memastikan tidak ada yang rusak.
