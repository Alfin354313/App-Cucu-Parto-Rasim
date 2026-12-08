# Status Implementasi

## Keputusan produk
- Tepat dua akun login: satu Admin dan satu akun Anggota Keluarga bersama.
- Admin mengelola data keluarga, relasi, generasi, iuran, kas, kegiatan, dokumentasi, dan pengaturan.
- Anggota hanya membaca data umum dan keuangan keluarga.
- Pengecualian foto: Anggota dapat mengganti foto dirinya melalui alur kode verifikasi individual sekali pakai yang diterbitkan Admin.
- Login bersama tidak mengidentifikasi individu. Pemilihan nama saja bukan verifikasi.
- Supabase Storage privat untuk tahap awal; Google Drive ditunda.

## Sudah dibuat di repository
- Fondasi Next.js App Router, TypeScript, Tailwind, Supabase browser/server helpers, dan middleware refresh sesi.
- Login/logout Supabase Auth, dashboard terlindungi, guard role, dan pengaturan ganti password.
- Data Anggota: daftar, pencarian, tambah, edit, arsip, impor XLSX/CSV; ekspor CSV/Excel.
- Generasi: tambah/ubah label dan nomor generasi; anggota dapat ditempatkan ke generasi.
- Silsilah: relasi orang tua-anak, pasangan, saudara; tambah/hapus Admin; database menolak siklus dan pasangan/saudara duplikat.
- Bagan Silsilah: kelompok generasi, pencarian, filter, zoom, pan, dan konektor panah Orang Tua → Anak.
- Foto Anggota: galeri signed URL privat, kode Admin, redeem kode, unggah foto Anggota terverifikasi, dan unggah foto Admin.
- Pembayaran: periode, pembayaran parsial/lunas, bukti privat, dan posting atomik ke buku kas.
- Buku Kas: akun, pemasukan, pengeluaran, transfer, pembatalan dengan alasan, dan saldo terhitung.
- Kegiatan keluarga: tambah, edit, arsip.
- Dokumentasi: unggah Admin dan galeri privat dengan signed URL.
- Laporan: CSV, workbook Excel multi-sheet, dan halaman cetak browser untuk simpan PDF.
- Audit aktivitas Admin, backup/restore guide, checklist pengujian, serta workflow CI GitHub Actions.
- Master specification dan panduan Supabase.

## Status database dan layanan
- URL dan API key Supabase telah dimasukkan pengguna; migrasi belum dijalankan.
- Sebelas file migrasi disiapkan; belum diuji pada database Supabase aktual.
- Dua user Auth dan profil role belum dibuat/bootstrap.
- Vercel telah dikonfigurasi pengguna sebelumnya; deployment terbaru belum diverifikasi.
- Belum ada data keluarga nyata yang dimasukkan.
- Google Drive ditunda.

## Belum selesai / perlu verifikasi
- Jalankan migrasi 0001–0011 dan bootstrap dua profil Auth.
- Uji RLS langsung sebagai Admin dan Anggota, termasuk percobaan write melalui API/RPC.
- Uji seluruh alur foto, Storage policies, signed URL, dan batasan file di Supabase aktual.
- Uji siklus silsilah, relasi multi-pasangan, dan konektor visual pada data realistis.
- Bukti pembayaran, lampiran transaksi, dan pengaitan dokumen ke anggota/kegiatan belum tersedia di UI.
- Pengelolaan kategori kas yang terstruktur, filter periode/akun, dan rekonsiliasi laporan lanjutan.
- Ekspor bagan PNG/JPG/PDF belum tersedia; PDF laporan saat ini memakai print browser.
- Dashboard grafik/aktivitas lanjutan, filter dan pagination skala besar.
- Hardening lebih lanjut, pengujian end-to-end, backup/restore aktual, dan verifikasi deployment Production.
- Integrasi Google Drive sebagai fase opsional setelah fitur inti stabil.

## Urutan migrasi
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

Jalankan hanya pada project Supabase khusus aplikasi ini setelah memastikan tidak ada tabel/data yang perlu dipertahankan. Bootstrap Auth dan verifikasi dijelaskan di `docs/SUPABASE-SETUP.md`. Jangan lanjut jika satu migrasi gagal.

## Batas klaim
Kode sudah ditambahkan tetapi fitur belum dianggap siap produksi sampai CI commit terbaru lulus, migrasi berhasil, dan pengujian RLS/end-to-end dilakukan pada Supabase/Vercel aktual. Jangan masukkan data keluarga nyata sebelum itu.
