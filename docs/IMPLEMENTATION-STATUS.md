# Status Implementasi

## Keputusan produk
- Hanya dua akun login: satu Admin dan satu akun Anggota Keluarga bersama.
- Admin mengelola seluruh data, silsilah, iuran, kas, laporan, kegiatan, dan dokumentasi.
- Akun Anggota baca-saja untuk data keluarga, iuran, transaksi, dan dokumentasi.
- Pengecualian foto: anggota dapat mengganti foto melalui alur verifikasi kode individual sekali pakai yang diterbitkan Admin.
- Akun bersama tidak mengidentifikasi individu. Pemilihan nama saja bukan verifikasi.
- Supabase Storage privat dipakai pada tahap awal; Google Drive ditunda.

## Sudah dibuat di repository
- Fondasi Next.js App Router, TypeScript, Tailwind dan helper Supabase.
- Login/logout Supabase Auth dan dashboard terlindungi yang membaca ringkasan dari Supabase.
- Guard server-side untuk sesi login dan role Admin.
- Halaman Data Anggota: daftar, cari, tambah, edit, dan arsip (soft delete) untuk Admin; baca-saja untuk Anggota.
- Halaman Silsilah Keluarga: pencatatan relasi orang tua-anak, pasangan, saudara; tambah/hapus hanya Admin.
- Halaman Bagan Silsilah: kelompok generasi, pencarian, filter, zoom, dan pan; konektor garis visual belum dibuat.
- Halaman Foto Anggota: galeri signed URL privat, penerbitan kode Admin, redeem kode, unggah foto Anggota terverifikasi, dan unggah Admin.
- Lima file migrasi SQL, master specification, panduan Supabase, dan status implementasi.
- GitHub Actions workflow untuk typecheck dan production build.

## Status database / layanan
- Pengguna telah memasukkan URL dan API key Supabase; database belum dimigrasikan.
- Lima migrasi belum dijalankan dan belum diuji pada project Supabase aktual.
- Dua user Auth dan dua baris user_profiles belum dibuat/bootstrap oleh migrasi.
- Vercel telah dikonfigurasi oleh pengguna sebelumnya; status deployment terbaru belum diverifikasi.
- Tidak ada data keluarga nyata yang dimasukkan.
- Google Drive ditunda.

## Belum selesai
- Jalankan lima migrasi, bootstrap dua akun, dan uji RLS secara langsung sebagai Admin dan Anggota.
- Uji end-to-end login, logout, akses role, CRUD anggota, relasi, siklus, kode foto, signed URL, dan Storage policy.
- Perbaiki diagram dengan konektor visual antaranggota dan ekspor PNG/JPG/PDF.
- Kelola generasi (buat/ubah/hapus label generasi).
- Modul periode iuran, matriks pembayaran, cicilan, bukti bayar, pembatalan, dan integrasi ledger kas.
- Modul buku kas lengkap: kategori, akun, transaksi, transfer, void, saldo, dan rekonsiliasi.
- Modul kegiatan dan dokumentasi umum (unggah, kategori, relasi anggota/kegiatan, signed URL).
- Laporan PDF/XLSX/CSV, impor/ekspor anggota, dan ringkasan dashboard lanjutan.
- Audit log UI, backup/restore, pengujian otomatis, dan hardening deployment.
- Integrasi Google Drive sebagai fase opsional setelah fitur inti stabil.

## Urutan migrasi
1. `database/migrations/0001_initial_schema.sql`
2. `database/migrations/0002_supabase_storage.sql`
3. `database/migrations/0003_security_hardening.sql`
4. `database/migrations/0004_integrity_audit_and_balances.sql`
5. `database/migrations/0005_storage_metadata_and_relationship_indexes.sql`

Jalankan hanya pada project Supabase khusus aplikasi ini setelah memastikan tidak ada tabel/data yang harus dipertahankan. Bootstrap Auth dijelaskan di `docs/SUPABASE-SETUP.md`. Jangan lanjut jika satu migrasi gagal.

## Batas klaim
Fitur yang sudah ditulis di repository belum otomatis berarti telah lolos build, pengujian RLS, atau pengujian end-to-end. GitHub Actions workflow telah ditambahkan, tetapi belum ada hasil run yang dapat diverifikasi. Jangan memasukkan data keluarga nyata sampai migrasi, autentikasi, RLS, Storage, dan backup diuji.
