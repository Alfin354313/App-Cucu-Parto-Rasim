# Buku Keluarga Digital Cucu Parto Rasim

Aplikasi administrasi keluarga untuk mengelola anggota, silsilah interaktif, iuran, buku kas, kegiatan, dan dokumentasi keluarga.

## Tech stack
- Next.js App Router + React + TypeScript
- Tailwind CSS
- Supabase PostgreSQL, Auth, Storage, Row Level Security
- Vercel
- Google Drive: fase lanjutan, tidak dibutuhkan untuk tahap awal

## Model akun dan hak akses
Aplikasi hanya menggunakan dua akun login:
- **Admin tunggal:** akses penuh untuk mengelola data keluarga, silsilah, iuran, kas, laporan, kegiatan, dan dokumentasi.
- **Anggota Keluarga bersama:** satu akun bersama yang hanya dapat membaca data keluarga dan keuangan.

Pengecualian: Anggota dapat mengajukan unggah/ganti foto dirinya melalui menu Silsilah. Karena akun login dipakai bersama, pemilihan nama saja tidak cukup. Admin harus menerbitkan kode verifikasi individual sekali pakai. Kode mengikat sesi singkat ke satu anggota; akses upload diperiksa di database dan Storage. Akun bersama tidak dianggap mengidentifikasi orang yang sedang login.

## Requirements
- Node.js 20+
- npm
- Supabase project khusus aplikasi ini

## Local development
1. Clone repository: `git clone https://github.com/Alfin354313/App-Cucu-Parto-Rasim.git`
2. Install: `npm install`
3. Copy `.env.example` menjadi `.env.local` dan isi URL serta anon/publishable key Supabase.
4. Siapkan database mengikuti `docs/SUPABASE-SETUP.md`.
5. Jalankan `npm run dev`.

## Environment variables
Lihat `.env.example`. Jangan commit `.env.local` atau service-role key. Jangan pernah mengekspos service-role key dengan prefix `NEXT_PUBLIC_` atau mengirimkannya melalui chat.

## Database setup
**Migrasi database belum dijalankan.** Empat file migrasi disiapkan dan harus dijalankan berurutan:
1. `database/migrations/0001_initial_schema.sql`
2. `database/migrations/0002_supabase_storage.sql`
3. `database/migrations/0003_security_hardening.sql`
4. `database/migrations/0004_integrity_audit_and_balances.sql`
5. `database/migrations/0005_storage_metadata_and_relationship_indexes.sql`
6. `database/migrations/0006_financial_posting_functions.sql`
7. `database/migrations/0007_events_and_document_archiving.sql`
8. `database/migrations/0008_generation_management.sql`
9. `database/migrations/0009_audit_coverage.sql`
10. `database/migrations/0010_payment_proof_uploads.sql`
11. `database/migrations/0011_cash_account_opening_balance_guard.sql`

Setelah migrasi, buat dua user melalui Supabase Auth dan bootstrap profil Admin/Anggota sesuai panduan. Jangan menjalankan migrasi pada project yang berisi tabel/data yang perlu dipertahankan tanpa audit dan backup.

Foto dan dokumen awal disimpan di bucket privat `family-documents`. Bucket tidak boleh dibuat public. File privat harus ditampilkan menggunakan signed URL.

## Vercel deployment
1. Hubungkan Vercel ke `Alfin354313/App-Cucu-Parto-Rasim`.
2. Gunakan `main` sebagai production branch.
3. Isi environment variables untuk environment yang diperlukan.
4. Pastikan build berhasil dan verifikasi autentikasi/RLS sebelum menggunakan data keluarga nyata.

## Project structure
- `src/app`: pages and layouts
- `src/components`: reusable UI
- `src/lib`: Supabase and shared utilities
- `src/types`: application types
- `database/migrations`: SQL schema and policies
- `docs`: master specification, setup and implementation status

## Project documents
- [Master Specification](docs/MASTER-SPECIFICATION.md)
- [Supabase Setup](docs/SUPABASE-SETUP.md)
- [Implementation Status](docs/IMPLEMENTATION-STATUS.md)
- [Testing Checklist](docs/TESTING-CHECKLIST.md)
- [Backup and Restore](docs/BACKUP-RESTORE.md)

## Current status
Repository dan scaffold dasar sudah tersedia. URL/API key Supabase telah dimasukkan pengguna, tetapi migrasi, bootstrap akun, autentikasi UI, dan seluruh modul bisnis masih dalam pengerjaan. Dashboard saat ini masih placeholder. Jangan menganggap aplikasi siap produksi sampai status implementasi dan tes keamanan dinyatakan lulus.
