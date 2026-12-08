# Portal Kisi-Kisi UAS Geprek Susu

Web portal statis buatan komunitas untuk merangkum pengumuman, materi kuliah, kisi-kisi UAS, kalender ujian, ruang kelas, dan bank soal UAP yang terhubung ke Google Drive & Google Form terpusat.

## Fitur Utama
- **UI Soft Slate & Indigo (Light / Dark Mode)**: Tampilan modern, tenang, dan nyaman di mata untuk belajar siang maupun malam.
- **Papan Pengumuman Interaktif**: Mendukung pengumuman live untuk semua pengunjung lewat GitHub Issues, arsip permanen lewat `data/announcements.json`, dan catatan lokal di browser.
- **Spotlight Ujian Berikutnya & Kalender Dinamis**: Otomatis menghitung H-berapa menuju ujian terdekat dan menandai jadwal di kalender.
- **Pemilih Kelas (`Kelas A–I`)**: Pilih kelas sekali, lalu ruang ujian otomatis muncul di Spotlight, Kalender, Kartu Matkul, Strip Ruang UAP, dan Tabel Jadwal.
- **Checklist Kisi-Kisi Interaktif**: Centang topik yang sudah dipelajari (tersimpan otomatis di `localStorage`).

## Cara Menambahkan Pengumuman
Ada 3 cara menambah pengumuman langsung dari tombol **+ Tambah Pengumuman** di web:
1. **Live untuk Semua Pengunjung (via GitHub Issues)**
   - Isi form di modal **Buat Pengumuman Baru**, lalu klik **Publikasikan ke Semua via GitHub Issue ↗**.
   - Pastikan label `pengumuman` sudah tersedia di menu **Issues → Labels** repository GitHub (`gepreksusu/portal-uas-semester-1`), agar parameter `?labels=pengumuman` otomatis terpasang saat membuat issue baru.
   - Setiap issue terbuka berlabel `pengumuman` akan otomatis ditarik oleh portal melalui GitHub REST API (dengan cache `sessionStorage` 2 menit).
2. **Permanen di Repository (`data/announcements.json`)**
   - Klik **Salin JSON** di modal, lalu tempel ke array `"announcements"` di `data/announcements.json` (bisa langsung edit di GitHub).
3. **Simpan Lokal (Browser Ini)**
   - Klik **Simpan Lokal (Browser Ini)** untuk catatan cepat atau preview pribadi di browser yang sedang dipakai.

## Cara Kustomisasi Warna & Data
1. **Update Jadwal, Ruang Kelas, Kisi-Kisi, atau File Baru**
   Edit `data/courses.json` langsung di GitHub (klik ikon pensil ✏️).
2. **Ganti Warna & Tema**
   Edit variabel CSS di paling atas `styles.css` (`:root` untuk mode terang dan `[data-theme="dark"]` untuk mode gelap).

## Preview Lokal
```bash
python -m http.server 8000
```
Lalu buka `http://localhost:8000` di browser.
