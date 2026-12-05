# Portal UAS FILKOM — Ganjil 2026/2027

Web portal statis bertema dashboard LMS (BRONE-inspired) untuk merangkum materi kuliah, kisi-kisi UAS, kalender ujian, ruang kelas, dan bank soal UAP yang terhubung ke Google Drive & Google Form terpusat.

## Fitur Utama
- **UI Dashboard 3 Kolom**: Sidebar `Navigation` (tree matkul), `Calendar` interaktif Desember 2026 dengan penanda tanggal UAS & UAP, serta `Course overview` dengan cover geometris dan tampilan Card/List.
- **Pemilih Kelas (`Kelas Saya: A–I`)**: Pilih kelas sekali, lalu ruang ujian otomatis muncul di Kalender, Kartu Matkul, Strip Ruang UAP, dan sorotan Tabel Jadwal.
- **Jadwal UAS & UAP Langsung di Web**: Filter berdasarkan Mata Kuliah, Kelas, Tanggal, atau cari Ruang kelas tanpa perlu membuka Google Sheets.
- **Checklist Kisi-Kisi Interaktif**: Centang topik yang sudah dipelajari (tersimpan di `localStorage`).
- **100% Data-Driven (`data/courses.json`)**: Ubah jadwal, ruang kelas, kisi-kisi, atau tambah file cukup lewat satu file JSON.

## Cara Kustomisasi Cepat
1. **Update Jadwal, Ruang Kelas, Kisi-Kisi, atau File Baru**
   Edit `data/courses.json` langsung di GitHub (klik ikon pensil ✏️):
   - Bagian `"courses"`: daftar mata kuliah, jadwal ringkas, daftar `"topics"`, `"practiceLinks"`, dan `"files"`.
   - Bagian `"schedules"`: daftar lengkap jadwal per kelas (`dateLabel`, `time`, `courseName`, `kelas`, `jmlMhs`, `ruang`).
2. **Ganti Warna & Tema**
   Edit variabel CSS di paling atas `styles.css` (`:root` dan `[data-theme="dark"]`).

## Preview Lokal
```bash
python -m http.server 8000
```
Lalu buka `http://localhost:8000` di browser.
