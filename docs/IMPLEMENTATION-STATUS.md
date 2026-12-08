# Status Implementasi

## Keputusan produk yang sudah disepakati
- Hanya dua akun login: satu Admin dan satu akun Anggota Keluarga bersama.
- Admin mengelola seluruh data, silsilah, iuran, kas, laporan, kegiatan, dan dokumentasi.
- Akun Anggota bersifat baca-saja untuk seluruh data keluarga, iuran, transaksi, dan dokumentasi.
- Pengecualian: Anggota dapat mengunggah/mengganti foto dirinya melalui menu Silsilah setelah kode verifikasi individual sekali pakai yang diterbitkan Admin.
- Karena login Anggota digunakan bersama, pemilihan nama saja bukan verifikasi identitas. Kode foto mengikat akses singkat ke satu anggota.
- Supabase Storage privat untuk tahap awal; Google Drive ditunda.

## Sudah ada di repository
- Fondasi Next.js App Router + TypeScript + Tailwind.
- Helper Supabase browser dan server.
- Dashboard placeholder (belum membaca database).
- Spesifikasi produk terkonsolidasi: `docs/MASTER-SPECIFICATION.md`.
- Panduan migrasi dan bootstrap akun: `docs/SUPABASE-SETUP.md`.
- Draft migrasi awal `0001`, bucket Storage `0002`, hardening RLS/role dan verifikasi foto `0003`, integritas silsilah/audit/saldo `0004`.

## Status layanan
- Vercel: pengguna telah menghubungkan project dan memilih framework Next.js; status deployment terbaru belum diverifikasi.
- Supabase: URL dan API key telah dimasukkan pengguna; database belum dimigrasikan.
- Google Drive: ditunda.
- Tidak ada data keluarga nyata yang dimasukkan.

## Belum selesai — jangan dianggap siap produksi
- Menjalankan empat migrasi dan bootstrap dua profil Auth.
- Pengujian RLS langsung sebagai Admin dan Anggota.
- Autentikasi UI, middleware/route protection, login/logout, dan halaman sesi.
- CRUD anggota, impor/ekspor.
- Pengelolaan relasi dan bagan silsilah interaktif.
- UI kode verifikasi dan unggah foto Anggota; signed URL dan galeri privat.
- Modul periode iuran, pembayaran/cicilan, bukti, dan integrasi kas.
- Modul buku kas, transfer, kategori, void, dan rekap.
- Kegiatan keluarga, dokumentasi, laporan PDF/XLSX/CSV.
- Audit UI, pengujian otomatis, build production, backup/restore, dan deployment verification.
- Integrasi Google Drive sebagai fase opsional setelah fitur inti stabil.

## Catatan migrasi
- Jalankan hanya pada project Supabase khusus aplikasi ini setelah memastikan tidak ada tabel/data yang perlu dipertahankan.
- Jalankan berurutan: `0001_initial_schema.sql`, `0002_supabase_storage.sql`, `0003_security_hardening.sql`, `0004_integrity_audit_and_balances.sql`.
- Setelah semua sukses, buat dua user di Supabase Auth dan jalankan bootstrap SQL sesuai `docs/SUPABASE-SETUP.md`.
- Jangan lanjut jika migrasi gagal. Kirim pesan error tanpa kredensial untuk ditinjau.
- SQL belum dijalankan oleh asisten dan tidak ada klaim database sudah siap.
