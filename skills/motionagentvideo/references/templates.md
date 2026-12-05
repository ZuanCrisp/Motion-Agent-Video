# 24 template format video

Template = kerangka urutan scene. Pilih satu, isi dengan naskah user, lalu ubah bebas
(tambah/kurangi scene, ganti jenis scene) sesuai permintaan. Durasi di bawah untuk 9:16;
untuk YouTube 16:9 boleh dua kali lebih panjang dengan menambah scene isi.

Notasi: `hook(3)` = scene `hook` sekitar 3 detik.

## Edukasi & fakta

### 1. `kenapa`: "Kenapa X?" (explainer sebab-akibat) · 30–45 dtk · `pop-kartun`, `malam-sains`
`hook(3)` pertanyaan → `illustration(5)` kondisi awal → `illustration(5)` mekanisme (props panah/gelombang) →
`bigNumber(4)` angka kunci → `mythFact(5)` salah kaprah → `list(6)` bonus fakta → `outro(4)`.
Contoh lengkap: `examples/langit-biru/spec.json`.

### 2. `mitos-fakta`: Mitos vs Fakta · 30–40 dtk · `komik-halftone`, `berita-kilat`
`hook(3)` "3 mitos soal X yang masih dipercaya" → `mythFact(5)` ×3 → `quote(4)` atau `bigNumber(4)` → `outro(3)`.

### 3. `top-n`: Top 5 / Top 3 hitung mundur · 35–50 dtk · `neo-brutal`, `sport-energi`, `pixel-game`
`hook(3)` → `ranking(4)` #5 → #4 → #3 → #2 → `textPunch(2)` "Dan nomor satu…" → `ranking(5)` #1 → `outro(3)`.

### 4. `angka-gila`: Angka mengejutkan · 25–35 dtk · `berita-kilat`, `minimal-swiss`
`textPunch(3)` → `bigNumber(4)` → `compare(5)` skala pembanding → `bigNumber(4)` → `outro(3)`.

### 5. `istilah`: "Apa itu X?" (definisi) · 30–40 dtk · `kertas-sekolah`, `minimal-swiss`
`hook(3)` → `quote(4)` definisi singkat → `illustration(5)` analogi sehari-hari → `steps(6)` cara kerja →
`versus(5)` X vs yang sering tertukar → `outro(3)`.

### 6. `skala`: "Seberapa besar/jauh X?" · 30–40 dtk · `malam-sains`
`hook(3)` → `illustration(5)` objek pembanding (props `moveTo` / ukuran) → `compare(5)` → `bigNumber(4)` → `textPunch(3)` → `outro(3)`.

### 7. `kuis`: Kuis tebak-tebakan · 30–45 dtk · `pixel-game`, `ceria-anak`, `pop-kartun`
`hook(3)` "Cuma 1% yang benar semua!" → `quiz(6)` ×3–4 → `outro(3)` "Skor kamu berapa? Tulis di komentar".

### 8. `anak`: Mengenal X untuk anak · 30–60 dtk · `ceria-anak`
`hook(3)` dengan `buddy` → (`illustration(4)` gambar besar + nama) ×4–6 → `quiz(6)` → `outro(3)`.

## Sejarah & cerita

### 9. `sejarah-singkat`: Sejarah X dalam 60 detik · 40–60 dtk · `arsip-sejarah`
`hook(3)` → `timeline(7)` → `image(5)` atau `illustration(5)` momen kunci → `bigNumber(4)` → `quote(4)` → `outro(3)`.

### 10. `misteri`: Kisah misteri / hilang · 40–60 dtk · `malam-sains`, `arsip-sejarah`
`textPunch(3)` kalimat seram → `illustration(5)` latar → `timeline(6)` kronologi → `list(5)` teori-teori →
`textPunch(3)` "Sampai sekarang belum terpecahkan" → `outro(3)`.

### 11. `biografi`: Profil tokoh · 40–60 dtk · `arsip-sejarah`, `mewah-emas`
`hook(3)` → `image(4)` foto tokoh (jika user punya hak pakai) → `timeline(7)` → `bigNumber(4)` pencapaian → `quote(5)` → `outro(3)`.

### 12. `plot-twist`: Cerita pendek dengan twist · 30–45 dtk · `komik-halftone`
`hook(3)` → `illustration(4)` ×3 (adegan dengan props/emoji) → `textPunch(3)` twist → `outro(3)`.

## Tutorial & tips

### 13. `tutorial`: Cara melakukan X · 30–50 dtk · `kertas-sekolah`, `neo-brutal`
`hook(3)` hasil akhir → `list(4)` alat & bahan → `steps(8)` → `mythFact(5)` kesalahan umum → `outro(3)`.

### 14. `resep`: Resep masakan · 35–50 dtk · `retro-pastel`, `alam-teduh`
`image(4)` atau `hook(3)` → `list(6)` bahan (emoji) → `steps(10)` → `bigNumber(3)` waktu masak → `outro(3)`.

### 15. `tips-cepat`: 3 tips X · 25–35 dtk · `pop-kartun`, `alam-teduh`
`hook(3)` → `illustration(5)` tip 1 → `illustration(5)` tip 2 → `illustration(5)` tip 3 → `list(4)` ringkasan → `outro(3)`.

### 16. `before-after`: Sebelum vs sesudah · 25–35 dtk · `neo-brutal`, `sport-energi`
`hook(3)` → `versus(6)` sebelum/sesudah → `chart(5)` progres → `steps(6)` caranya → `outro(3)`.

## Bisnis, produk & promosi

### 17. `promo-produk`: Iklan produk · 15–30 dtk · `neo-brutal`, `mewah-emas`, `retro-pastel`
`textPunch(2)` masalah → `image(4)` produk (`frame: polaroid`) → `list(5)` 3 keunggulan → `bigNumber(3)` harga/diskon → `outro(3)` CTA beli.

### 18. `peluncuran`: Launch / pengumuman · 15–25 dtk · `cyber-neon`, `mewah-emas`
`textPunch(3)` teaser → `hook(3)` nama produk → `list(5)` fitur → `outro(3)` tanggal & link.

### 19. `perbandingan`: A vs B (mana lebih baik?) · 30–40 dtk · `neo-brutal`, `minimal-swiss`
`hook(3)` → `versus(7)` → `chart(5)` → `mythFact(5)` → `outro(3)` "Kamu tim mana?".

### 20. `data-laporan`: Rangkuman data / laporan · 30–60 dtk · `minimal-swiss`
`hook(3)` → `bigNumber(4)` → `chart(6)` → `compare(5)` → `list(5)` kesimpulan → `outro(3)`.

### 21. `event`: Undangan / pengumuman acara · 15–25 dtk · `islami-teduh`, `retro-pastel`, `mewah-emas`
`hook(3)` nama acara → `illustration(4)` tanggal & tempat (props `pin`, `clock`) → `list(4)` rangkaian acara → `outro(3)`.

## Berita & opini

### 22. `berita-60`: Berita dalam 60 detik · 30–60 dtk · `berita-kilat`
`textPunch(2)` "BREAKING" → `hook(3)` judul → `timeline(6)` kronologi → `bigNumber(4)` dampak → `quote(4)` pernyataan → `outro(3)`.
Pakai hanya fakta yang bisa diverifikasi; sebut sumber di `vo` atau `credit`.

### 23. `opini`: Hot take / pendapat · 25–40 dtk · `neo-brutal`, `komik-halftone`
`textPunch(3)` pernyataan berani → `list(6)` 3 alasan → `versus(5)` pro-kontra → `outro(3)` ajak debat di komentar.

### 24. `motivasi`: Kata-kata / motivasi · 15–30 dtk · `mewah-emas`, `islami-teduh`, `sport-energi`
`textPunch(4)` → `quote(6)` → `illustration(4)` simbol (props `star`, `flag`, `fire`) → `outro(3)`.

---

## Menggabungkan & menyesuaikan

- User minta "lebih pendek" → buang scene isi paling lemah, pertahankan hook & outro.
- User minta "lebih panjang / versi YouTube" → ubah `format` ke `16:9`, gandakan scene isi, tambah `timeline`/`chart`.
- User kasih struktur sendiri → ikuti struktur user, gunakan template hanya untuk memilih jenis scene.
- Seri konten → simpan gaya custom yang sama untuk semua episode agar konsisten.
