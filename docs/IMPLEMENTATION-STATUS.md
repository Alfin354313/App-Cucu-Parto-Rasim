# Status Implementasi

## Keputusan produk yang sudah disepakati
- Hanya ada dua akun login: satu akun Admin dan satu akun Anggota Keluarga yang dipakai bersama.
- Admin memiliki akses penuh untuk mengelola data keluarga, silsilah, iuran, buku kas, laporan, dan dokumentasi.
- Akun Anggota Keluarga bersifat lihat-saja untuk data umum, transaksi, iuran, dan dokumen.
- Pengecualian: Anggota Keluarga dapat mengunggah atau mengganti foto dirinya sendiri melalui menu Silsilah Keluarga.
- Karena akun anggota dipakai bersama, penggantian foto harus melalui verifikasi identitas per anggota yang dikelola Admin. Anggota tidak boleh mengganti foto orang lain.
- Foto dan dokumen tahap awal disimpan di Supabase Storage. Integrasi Google Drive ditunda.

## Sudah dibuat di repository
- Fondasi Next.js App Router + TypeScript.
- Dashboard awal responsif (belum terhubung ke data).
- Template environment tanpa kredensial.
- Dokumentasi instalasi dan deployment.
- Draft skema Supabase awal untuk anggota, relasi, pembayaran, kas, event, dokumentasi, dan audit.
- Helper Supabase browser dan server.
- Draft migrasi bucket privat Supabase Storage.

## Kondisi integrasi saat ini
- Vercel: pengguna telah menghubungkan project dan memilih framework Next.js. Status deployment final tetap perlu dipastikan dari halaman Deployments.
- Supabase: pengguna telah menghubungkan URL dan API Key ke aplikasi. Struktur database belum dimigrasikan.
- Google Drive: sengaja ditunda. Tidak menjadi dependensi untuk tahap awal.
- Penyimpanan foto/dokumen: direncanakan menggunakan bucket privat `family-documents`.

## Belum selesai
- Tinjau dan sempurnakan skema database serta seluruh kebijakan RLS sebelum migrasi pertama.
- Bootstrap akun Admin pertama dan penyiapan satu akun bersama Anggota Keluarga.
- Rancang verifikasi identitas per anggota untuk fitur foto selfie, tanpa menganggap akun bersama dapat mengidentifikasi individu yang sedang login.
- Terapkan migrasi dan uji seluruh kebijakan akses.
- Validasi siklus relasi orang tua-anak dan aturan hubungan pasangan.
- Halaman CRUD anggota dan pencarian.
- Bagan silsilah interaktif (diagram dinamis, zoom/pan, filter, ekspor).
- Upload foto dari menu Silsilah dengan validasi ukuran/jenis file, verifikasi anggota, dan penyimpanan privat.
- Modul pembayaran dan buku kas dengan rekonsiliasi transfer internal.
- Galeri dokumentasi.
- Laporan PDF/Excel.
- Pengujian otomatis dan build production.

## Catatan keamanan
- Migration awal mengaktifkan RLS tetapi belum menyediakan kebijakan tulis untuk klien; jangan menjalankannya apa adanya sebagai skema final.
- Jangan mengundang pengguna keluarga sebelum kebijakan akses per role, bootstrap admin, verifikasi upload foto, dan akses dokumen ditinjau serta diuji.
- Jangan menaruh service-role key atau OAuth secret di browser atau membagikannya melalui chat.
