# Komunitas Geprek Susu — Portal Belajar & UAS (S1 Teknik Informatika)

Portal komunitas belajar bersama warga S1 Teknik Informatika Semester 1 yang terdiri dari dua halaman selaras (mode terang & gelap):
- **`index.html` (Homepage Komunitas)**: Slider info utama, akses cepat ke layanan portal, direktori layanan 4×2, papan pengumuman terbaru, agenda komunitas, countdown ujian, statistik ringkas, dan profil komunitas.
- **`uas.html` (Portal Kisi-Kisi & Bank Soal UAS)**: Dashboard kisi-kisi interaktif, kalender ujian Desember 2026, pemilih kelas (`A–I`), 19 paket soal UAP, tabel jadwal lengkap, dan form tambah pengumuman.

## Struktur File
- `index.html`, `home.css`, `home.js` — Homepage komunitas & logika tampilan beranda.
- `uas.html`, `styles.css`, `app.js` — Portal UAS & sistem token desain bersama (Soft Slate & Indigo).
- `data/community.json` — Konten Homepage (slide hero, direktori layanan, akses cepat, agenda komunitas, tautan penting, profil tentang komunitas).
- `data/courses.json` — Daftar 7 mata kuliah, 24 topik kisi-kisi, 28 file materi/soal, dan 51 entri jadwal ruang kelas.
- `data/announcements.json` — Arsip pengumuman yang tersimpan di repository.

## Cara Menambahkan Pengumuman
Ada 3 cara menambah pengumuman dari tombol **+ Tambah Pengumuman** di `uas.html`:
1. **Live untuk Semua Pengunjung (via GitHub Issues)** — Buat GitHub Issue berlabel `pengumuman` (pastikan label `pengumuman` sudah ada di **Issues → Labels** repo).
2. **Permanen di Repository (`data/announcements.json`)** — Salin JSON lalu tempel ke array `"announcements"` di `data/announcements.json`.
3. **Simpan Lokal (Browser Ini)** — Tersimpan cepat di `localStorage` browser kamu.

## Cara Kustomisasi
1. **Edit konten Homepage:** buka `data/community.json`.
2. **Edit matkul, kisi-kisi, atau jadwal:** buka `data/courses.json`.
3. **Edit tema & warna:** sesuaikan CSS variables di bagian `:root` dan `[data-theme="dark"]` pada `styles.css`.

## Preview Lokal
```bash
python -m http.server 8000
```
Lalu buka `http://localhost:8000` di browser.
