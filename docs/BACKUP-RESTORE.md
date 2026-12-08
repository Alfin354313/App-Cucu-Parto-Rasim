# Backup dan Restore

## Prinsip
Database dan file Storage adalah dua sumber yang berbeda. Backup database saja tidak otomatis mencadangkan isi bucket Storage. Sebelum memasukkan data keluarga nyata, tetapkan jadwal backup dan siapa yang bertanggung jawab.

## Backup sebelum produksi
1. Pastikan migrasi selesai dan tidak ada error.
2. Dari Supabase Dashboard project aplikasi ini, gunakan fitur backup/PITR yang tersedia pada paket project. Periksa retensi dan jadwal yang benar-benar aktif; jangan menganggap backup otomatis tersedia tanpa melihat status paket.
3. Ekspor database secara berkala (schema + data) menggunakan mekanisme resmi Supabase/pg_dump yang sesuai dengan akses project.
4. Salin objek dari bucket privat `family-documents` ke lokasi penyimpanan cadangan terpisah yang aksesnya dibatasi.
5. Simpan salinan konfigurasi non-rahasia: daftar migrasi, versi aplikasi/commit, dan langkah restore. Jangan menaruh password, JWT secret, service-role key, atau OAuth secret dalam dokumen backup.
6. Catat tanggal, cakupan, ukuran, lokasi, dan hasil verifikasi backup.

## Restore
1. Siapkan project Supabase pemulihan yang terisolasi.
2. Pulihkan schema/database dari backup yang dipilih.
3. Pastikan Auth users dan UUID yang direferensikan konsisten; pemulihan Auth harus mengikuti prosedur Supabase yang sesuai.
4. Buat kembali bucket privat dan policy Storage melalui migrasi.
5. Pulihkan file ke bucket dengan path yang sama seperti metadata `storage_path`.
6. Verifikasi jumlah baris, relasi foreign key, saldo akun, total pembayaran, signed URL, dan RLS untuk Admin/Anggota.
7. Jalankan smoke test aplikasi sebelum mengarahkan Vercel ke project pemulihan.

## Uji pemulihan
Minimal sekali sebelum go-live dan secara berkala setelahnya, lakukan restore ke project staging. Backup belum dianggap terbukti sampai restore berhasil dan hasilnya diperiksa.

## Batasan saat ini
Prosedur ini dokumentasi operasional. Otomasi backup/restore belum dibangun oleh aplikasi. Jangan menganggap file Storage sudah tercakup oleh backup database.
