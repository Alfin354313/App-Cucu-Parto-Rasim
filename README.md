# Buku Keluarga Digital Cucu Parto Rasim

Aplikasi administrasi keluarga untuk mengelola anggota, silsilah interaktif, iuran, buku kas, dan dokumentasi keluarga.

## Tech stack
- Next.js App Router + TypeScript
- Tailwind CSS
- Supabase PostgreSQL, Auth, Storage, and Row Level Security
- Vercel deployment
- Google Drive integration: ditunda untuk tahap lanjutan

## Requirements
- Node.js 20+
- npm
- Supabase project khusus aplikasi ini

## Local development
1. Clone repository:
   `git clone https://github.com/Alfin354313/App-Cucu-Parto-Rasim.git`
2. Install dependencies: `npm install`
3. Copy `.env.example` to `.env.local` and isi URL serta anon/publishable key Supabase.
4. Apply SQL files in `database/migrations/` to the dedicated Supabase project in numerical order.
5. Start the app: `npm run dev`

## Environment variables
Lihat `.env.example`. Jangan commit `.env.local` atau service-role key. Service-role key hanya boleh digunakan pada kode server tepercaya jika memang diperlukan.

## Supabase setup
Buat project Supabase baru khusus Buku Keluarga Digital Cucu Parto Rasim. Jalankan seluruh migration secara berurutan melalui SQL Editor atau Supabase CLI. Buat Storage bucket privat `family-documents` menggunakan migration yang tersedia. Tinjau kebijakan RLS dan siapkan bootstrap admin sebelum mengundang anggota keluarga.

Foto dan dokumentasi untuk tahap awal disimpan di Supabase Storage. Integrasi Google Drive sengaja ditunda dan bukan prasyarat aplikasi.

## Vercel deployment
Repository ini disiapkan untuk project Vercel yang sudah Anda buat:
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
Fondasi project sudah tersedia. Supabase project telah disiapkan oleh pemilik tetapi belum dikoneksikan ke aplikasi dan migration belum dijalankan. Vercel telah disiapkan oleh pemilik; status koneksi repository dan deployment perlu diverifikasi di dashboard Vercel. Google Drive ditunda.
