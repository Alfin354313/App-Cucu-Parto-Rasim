# Status Implementasi

## Sudah dibuat di repository
- Fondasi Next.js App Router + TypeScript.
- Dashboard awal responsif (belum terhubung ke data).
- Template environment tanpa kredensial.
- Dokumentasi instalasi dan deployment.
- Draft skema Supabase awal untuk anggota, relasi, pembayaran, kas, event, dokumentasi, dan audit.
- Helper Supabase browser dan server.

## Belum dikonfigurasi / belum selesai
- Membuat project Supabase khusus aplikasi ini dan menerapkan migration.
- Bootstrap admin pertama dan kebijakan tulis berbasis role yang telah diuji.
- Validasi siklus relasi orang tua-anak dan aturan hubungan pasangan.
- Halaman CRUD anggota dan pencarian.
- Bagan silsilah interaktif (diagram dinamis, zoom/pan, filter, ekspor).
- Modul pembayaran dan buku kas dengan rekonsiliasi transfer internal.
- Galeri dokumentasi dan upload foto.
- Google Drive OAuth/API dan izin folder.
- Laporan PDF/Excel.
- Pengujian otomatis, build lokal, dan deployment Vercel.

## Catatan keamanan
Migration awal mengaktifkan RLS dan sengaja belum membuka kebijakan tulis untuk klien. Jangan mengundang pengguna keluarga sebelum kebijakan akses per role, bootstrap admin, dan akses dokumen ditinjau serta diuji. Jangan menaruh service-role key atau OAuth secret di browser.
