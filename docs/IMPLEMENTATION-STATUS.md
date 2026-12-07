# Status Implementasi

## Sudah dibuat di repository
- Fondasi Next.js App Router + TypeScript.
- Dashboard awal responsif (belum terhubung ke data).
- Template environment tanpa kredensial.
- Dokumentasi instalasi dan deployment.
- Draft skema Supabase awal untuk anggota, relasi, pembayaran, kas, event, dokumentasi, dan audit.
- Helper Supabase browser dan server.
- Keputusan penyimpanan tahap awal menggunakan Supabase Storage.

## Kondisi integrasi saat ini
- Vercel: sudah disiapkan oleh pemilik. Perlu verifikasi bahwa project terhubung ke repository ini dan branch production adalah main.
- Supabase: project sudah disiapkan, tetapi belum dihubungkan ke aplikasi dan migration belum dijalankan.
- Google Drive: sengaja ditunda. Tidak menjadi dependensi untuk tahap awal.
- Penyimpanan foto/dokumen: Supabase Storage bucket privat bernama family-documents.

## Belum selesai
- Hubungkan environment variables Supabase ke Vercel dan lingkungan lokal.
- Terapkan migration dan uji kebijakan akses.
- Bootstrap admin pertama dan kebijakan tulis berbasis role yang telah diuji.
- Validasi siklus relasi orang tua-anak dan aturan hubungan pasangan.
- Halaman CRUD anggota dan pencarian.
- Bagan silsilah interaktif (diagram dinamis, zoom/pan, filter, ekspor).
- Modul pembayaran dan buku kas dengan rekonsiliasi transfer internal.
- Galeri dokumentasi dan upload foto ke Supabase Storage.
- Laporan PDF/Excel.
- Pengujian otomatis dan build production.

## Catatan keamanan
Migration awal mengaktifkan RLS dan sengaja belum membuka kebijakan tulis untuk klien. Jangan mengundang pengguna keluarga sebelum kebijakan akses per role, bootstrap admin, dan akses dokumen ditinjau serta diuji. Jangan menaruh service-role key atau OAuth secret di browser.
