# Portal UAS Semester 1

Web portal statis untuk merangkum materi kuliah, kisi-kisi UAS, jadwal ujian, dan latihan soal yang terhubung ke Google Drive & Google Form terpusat. Dirancang tanpa build tool (*zero-build*) agar bisa langsung di-host gratis di **GitHub Pages** dan mudah dikustomisasi langsung lewat GitHub.

## Fitur Utama
- **Data-Driven (`data/courses.json`)**: Tambah/ubah jadwal UAS, kisi-kisi, link Google Form, atau daftar file cukup lewat satu file JSON.
- **Checklist Kisi-Kisi Interaktif**: Centang topik yang sudah dipelajari; progres tersimpan otomatis di `localStorage` browser pengguna.
- **Pencarian & Filter Cepat**: Cari nama matkul, aturan ujian (`Open`, `Kalkulator`), atau topik kisi-kisi (`Bayes`, `Integral`, dll.).
- **Terintegrasi dengan Google Drive & Sheets**:
  - Tombol cepat ke Folder Drive Utama, Master Google Sheet, dan Dropbox Upload Materi (`00. DROPBOX MATERI`).
  - Preview folder Drive dan Live Google Sheet bisa dibuka langsung di dalam halaman.
- **Bank Soal UAP (19 Paket)**: Terurut rapi `UAP-01` s.d. `UAP-19` dengan filter `EASY` dan `MEDIUM`.
- **Mode Terang & Gelap**: Toggle tema yang juga mudah diubah warnanya lewat CSS variables di `styles.css`.

## Cara Kustomisasi Cepat
1. **Update Jadwal, Kisi-Kisi, Link GForm, atau File Baru**
   Buka `data/courses.json` (bisa langsung klik ikon pensil/Edit di GitHub):
   - Ubah `"schedule": "Belum diisi"` menjadi tanggal & jam UAS, misalnya `"Senin, 15 Des 2026 • 08.00 WIB"`.
   - Ubah `"status"` (`"ready"`, `"partial"`, atau `"pending"`) dan `"statusLabel"`.
   - Tambahkan topik baru ke array `"topics"` atau link baru ke `"files"` / `"practiceLinks"`.
2. **Ganti Warna & Tema**
   Edit bagian `:root` dan `[data-theme="dark"]` di paling atas `styles.css`.

## Cara Deploy ke GitHub Pages
1. Buat repository baru di GitHub (misalnya `portal-uas-semester-1`).
2. Hubungkan dan push folder ini dari terminal:
   ```bash
   git remote add origin https://github.com/USERNAME/portal-uas-semester-1.git
   git branch -M main
   git push -u origin main
   ```
3. Buka repository di GitHub → **Settings** → **Pages**.
4. Pada bagian **Build and deployment**:
   - **Source**: `Deploy from a branch`
   - **Branch**: `main` / `/ (root)` → klik **Save**.
5. Tunggu 1–2 menit, lalu buka link `https://USERNAME.github.io/portal-uas-semester-1/`.

## Preview Lokal
Karena `app.js` memuat `data/courses.json` menggunakan `fetch`, jalankan server lokal ringan (jangan dibuka langsung via `file://`):
```bash
python -m http.server 8000
```
Lalu buka `http://localhost:8000` di browser.
