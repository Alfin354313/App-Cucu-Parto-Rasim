# Panduan Setup Supabase

Panduan ini untuk project Supabase KHUSUS Buku Keluarga Digital Cucu Parto Rasim. Pastikan project yang terbuka benar; jangan gunakan project Jenius Edu.

## Kondisi
Migrasi belum dijalankan oleh pengembang aplikasi. Jalankan hanya setelah memastikan project Supabase masih kosong atau sudah dicadangkan. Jika ada tabel/data yang sudah dibuat manual, hentikan dan audit dahulu karena migrasi awal mengasumsikan skema aplikasi belum ada.

## A. Buat dua akun Auth
Di Supabase Dashboard → Authentication → Users, buat secara manual:
1. Satu akun Admin.
2. Satu akun Anggota Keluarga bersama.

Matikan sign-up publik pada Authentication settings. Gunakan password kuat dan bagikan akun keluarga dengan hati-hati. Jangan kirim password atau service-role key ke chat.

Setelah dua user dibuat, jalankan query berikut untuk mendapatkan UUID (catat hanya UUID, jangan membagikan password):
```sql
select id, email, created_at
from auth.users
order by created_at;
```

## B. Jalankan migrasi secara berurutan
Buka SQL Editor dan jalankan isi file satu per satu sesuai urutan, tunggu sukses sebelum melanjutkan:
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

Jangan jalankan dengan urutan berbeda. Migrasi 0003 mengganti kebijakan draft dengan RLS berbasis role dan membuat mekanisme kode verifikasi foto. Migrasi 0004 menambahkan validasi siklus silsilah, audit, larangan hard-delete transaksi, dan view saldo akun. Migrasi 0005 menambahkan metadata file privat dan memastikan relasi saudara tersimpan satu kali. Migrasi 0006 menambahkan RPC transaksi pembayaran dan kas atomik. Migrasi 0007 menambahkan arsip kegiatan/dokumentasi. Migrasi 0008 mengaktifkan pengelolaan generasi. Migrasi 0009 memperluas audit ke akun kas, periode iuran, generasi, dan tautan dokumen. Migrasi 0010 menambahkan bukti pembayaran privat. Migrasi 0011 melindungi saldo awal akun setelah transaksi mulai tercatat.

Jika satu migrasi gagal, jangan lanjut ke migrasi berikutnya. Salin pesan error lengkap (tanpa kredensial) ke chat agar dapat diperbaiki.

## C. Bootstrap dua role (setelah seluruh 11 migrasi sukses)
Ganti UUID contoh di bawah dengan UUID dari query bagian A. Jangan gunakan email sebagai pengganti UUID.

```sql
insert into public.user_profiles (id, full_name, role)
values
  ('<UUID_AUTH_ADMIN>'::uuid, 'Admin Keluarga', 'admin'),
  ('<UUID_AUTH_ANGGOTA>'::uuid, 'Anggota Keluarga', 'family_member');
```

Periksa hasil:
```sql
select p.id, u.email, p.full_name, p.role
from public.user_profiles p
join auth.users u on u.id = p.id
order by p.role;
```

Harus ada tepat satu baris `admin` dan satu baris `family_member`. Unique index mencegah lebih dari satu profil untuk masing-masing role. Jangan memberi role admin kepada akun Anggota.

## D. Bucket Storage
Migrasi 0002 membuat bucket privat `family-documents` dengan batas 10 MiB per file dan tipe awal JPEG, PNG, WebP, PDF, MP4. Migrasi 0003 mengganti policy storage: keluarga dapat membaca file setelah autentikasi, Admin dapat mengelola file, dan akun Anggota hanya dapat mengunggah foto melalui folder `member-photos/<member_uuid>/...` setelah verifikasi.

Jangan ubah bucket menjadi public. Aplikasi harus menggunakan signed URL untuk menampilkan file privat.

## E. Pemeriksaan awal
Jalankan:
```sql
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in (
    'user_profiles','family_generations','family_members','family_relationships',
    'payment_periods','payments','cash_accounts','cash_transactions',
    'family_events','family_documents','activity_logs',
    'member_photo_codes','member_photo_sessions'
  )
order by tablename;
```

Semua tabel yang terdaftar harus menunjukkan `rowsecurity = true`.

Periksa bucket:
```sql
select id, name, public, file_size_limit, allowed_mime_types
from storage.buckets
where id = 'family-documents';
```
Nilai `public` harus `false`.

Periksa role:
```sql
select role, count(*)
from public.user_profiles
group by role
order by role;
```
Harus ada satu Admin dan satu Anggota Keluarga.

## F. Alur foto Anggota
1. Admin memilih anggota yang bersangkutan dan memanggil RPC `admin_issue_member_photo_code(p_member_id)`.
2. Kode sekali pakai yang dikembalikan disampaikan langsung/offline kepada orang tersebut.
3. Orang tersebut login dengan akun bersama, pilih profilnya, lalu memasukkan kode ke RPC `redeem_member_photo_code(p_member_id, p_code)`.
4. Jika benar, sesi hanya berlaku 20 menit untuk satu anggota. File diunggah ke `member-photos/<member_uuid>/<random_filename>`.
5. Setelah upload, aplikasi memanggil `confirm_my_member_photo(p_member_id, p_object_path)`.

UI untuk alur ini sudah dibuat, tetapi belum diuji pada project Supabase aktual. Jangan gunakan untuk data nyata sebelum semua migrasi sukses dan tes RLS/Storage selesai. Kode hanya boleh dipakai sekali dan berlaku terbatas. Kode tidak boleh dicatat di activity log atau dikirim melalui URL. Karena akun Anggota dipakai bersama, kode adalah rahasia sekali pakai yang harus disampaikan langsung kepada orang yang diverifikasi; sesi login bersama sendiri tidak membuktikan identitas manusia.

Jalankan pemeriksaan tambahan dari `database/verification/post_migration_checks.sql` setelah bootstrap.

## G. Catatan keamanan penting
- Jangan pernah menaruh `SUPABASE_SERVICE_ROLE_KEY` pada variabel `NEXT_PUBLIC_*`, browser, repository, atau chat.
- Tidak ada form pendaftaran publik.
- RLS tetap wajib diuji melalui akun Anggota, bukan hanya dengan melihat UI.
- Backup sebelum perubahan skema dan sebelum impor data keluarga nyata.
- Jangan memasukkan data keluarga nyata sampai RLS, akses Storage, dan proses backup/restore diuji.
