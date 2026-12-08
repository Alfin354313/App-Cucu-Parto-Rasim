# Buku Keluarga Digital Cucu Parto Rasim

Aplikasi administrasi keluarga untuk mengelola anggota, silsilah interaktif, iuran, buku kas, dan dokumentasi keluarga.

## Tech stack
- Next.js App Router + TypeScript
- Tailwind CSS
- Supabase PostgreSQL, Auth, Storage, and Row Level Security
- Vercel deployment
- Google Drive integration: ditunda untuk tahap lanjutan

## Model akun dan hak akses
Aplikasi menggunakan dua akun login:
- **Admin tunggal:** akses penuh untuk mengelola data keluarga, silsilah, iuran, buku kas, laporan, dan dokumentasi.
- **Anggota Keluarga bersama:** satu akun yang dapat dipakai bersama untuk melihat informasi keluarga, silsilah, iuran, laporan kas, dan dokumentasi.

Akun Anggota Keluarga juga dapat mengunggah atau mengganti foto dirinya melalui menu Silsilah Keluarga. Karena akun tersebut digunakan bersama, fitur foto harus memakai verifikasi identitas khusus per anggota yang dikelola Admin. Akun bersama tidak dianggap sebagai bukti identitas individu.

## Requirements
- Node.js 20+
- npm
- Supabase project khusus aplikasi ini

## Local development
1. Clone repository:
   `git clone https://github.com/Alfin354313/App-Cucu-Parto-Rasim.git`
2. Install dependencies: `npm install`
3. Copy `.env.example` to `.env.local` dan isi URL serta anon/publishable key Supabase.
4. Terapkan migrasi database yang sudah ditinjau ke project Supabase khusus aplikasi ini.
5. Start app: `npm run dev`

## Environment variables
Lihat `.env.example`. Jangan commit `.env.local` atau service-role key. Service-role key hanya boleh digunakan pada kode server tepercaya jika memang diperlukan dan tidak boleh dibagikan melalui chat.

## Supabase setup
Project Supabase khusus aplikasi ini telah dihubungkan ke aplikasi menggunakan URL dan API Key. **Migrasi database belum dijalankan.** Draft migrasi di `database/migrations/` masih perlu ditinjau dan disempurnakan, khususnya bootstrap Admin, hak akses dua akun, RLS, serta verifikasi identitas untuk unggah foto.

Foto dan dokumentasi tahap awal direncanakan disimpan di Supabase Storage dengan bucket privat `family-documents`. Integrasi Google Drive sengaja ditunda dan bukan prasyarat aplikasi.

## Vercel deployment
Repository ini disiapkan untuk project Vercel:
1. Pastikan Vercel terhubung ke `Alfin354313/App-Cucu-Parto-Rasim`.
2. Set production branch ke `main`.
3. Isi environment variables untuk Development, Preview, dan Production.
4. Pastikan build berhasil sebelum mengaktifkan deployment production.

## Project structure
- `src/app`: pages and layouts
- `src/components`: reusable UI
- `src/lib`: Supabase and shared utilities
- `src/types`: application types
- `database/migrations`: SQL schema and policies
- `docs`: architecture and operational notes

## Current status
Fondasi Next.js dan helper Supabase sudah tersedia. Pengguna telah menghubungkan URL dan API Key Supabase. Migrasi database, autentikasi, modul silsilah, upload foto, pembayaran, buku kas, dan laporan belum selesai. Google Drive ditunda. Lihat `docs/IMPLEMENTATION-STATUS.md` untuk status dan keputusan implementasi terkini.
