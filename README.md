# E-Rapor Pondok Pesantren Al Mustaqim

Sistem E-Rapor digital berbasis **Next.js (App Router, TypeScript) + Tailwind CSS + SQLite (Prisma)** dengan output cetak **PDF F4 / Folio (210 × 330 mm) RTL Bahasa Arab** dan **Microsoft Word (`.docx`)**.

## Fitur Utama

- **Output Rapor Presisi F4 RTL**: Cetak PDF F4 satuan/massal 1 kelas & download Word (`.docx` satuan maupun `.zip` 1 kelas) lengkap dengan kop logo, 3 kelompok Ujian Lisan, 29 mapel Ujian Tulis 2 kolom berdampingan, terbilang Bahasa Arab otomatis (`كتابة`), absensi, kepribadian, dan tanda tangan Mudir & Wali Kelas (`وليّ الأمر`).
- **Multi-Role**: Admin TU, Wali Kelas, dan Guru Mata Pelajaran.
- **Kelas 1–6 & Kurikulum Dinamis**: Manajemen wali kelas, daftar mapel tulis/lisan, serta guru pengajar per mapel.
- **Template Excel & Import Nilai**: Unduh template `.xlsx` rapi per kelas (termasuk nama mapel Arab/Latin & guru pengajar) dan impor kembali nilai Ujian Tulis, Ujian Lisan, serta Absensi & Kepribadian sekaligus.
- **Data Santri & Leger**: Import santri dari Excel dan export leger peringkat kelas ke Excel.

## Cara Menjalankan Secara Lokal

1. Salin file `.env.example` menjadi `.env`:
   ```bash
   cp .env.example .env
   ```
2. Install dependensi dan siapkan database SQLite:
   ```bash
   npm install
   npm run db:setup
   ```
3. Jalankan server pengembangan:
   ```bash
   npm run dev
   ```
4. Buka `http://localhost:3000` di browser.

### Akun Default (Seed)
- **Admin TU**: `admin` / `admin123`
- **Guru Mapel**: `guru1` / `guru123`
