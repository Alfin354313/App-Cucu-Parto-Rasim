# Checklist Pengujian Sebelum Data Keluarga Nyata

## Database dan role
- [ ] Jalankan migrasi 0001 sampai 0011 secara berurutan pada project Supabase yang benar.
- [ ] Buat tepat dua Auth users dan bootstrap satu Admin + satu family_member.
- [ ] Jalankan `database/verification/post_migration_checks.sql`; pastikan seluruh tabel aplikasi memakai RLS dan bucket privat.
- [ ] Login sebagai Anggota dan pastikan tidak ada kemampuan tulis melalui UI maupun API/RPC.
- [ ] Coba akses tulis langsung sebagai Anggota; operasi harus ditolak oleh RLS.
- [ ] Pastikan akun tanpa profil tidak dapat masuk ke dashboard.

## Data anggota dan silsilah
- [ ] Admin dapat menambah, mengubah, mencari, dan mengarsipkan anggota.
- [ ] Anggota hanya dapat membaca anggota.
- [ ] Relasi orang tua → anak valid tersimpan.
- [ ] Relasi yang membentuk siklus ditolak.
- [ ] Relasi pasangan dan saudara tidak dapat diduplikasi terbalik.
- [ ] Orang tua tidak diketahui dan generasi belum ditentukan tetap dapat ditampilkan.

## Foto anggota
- [ ] Admin menerbitkan kode untuk anggota yang benar.
- [ ] Kode salah, kedaluwarsa, atau sudah dipakai ditolak.
- [ ] Kode untuk anggota A tidak dapat dipakai untuk anggota B.
- [ ] Upload foto non-image atau lebih dari 5 MB ditolak.
- [ ] Upload anggota hanya diizinkan ke path member UUID yang diverifikasi.
- [ ] Anggota tidak dapat mengganti foto anggota lain tanpa kode yang cocok.
- [ ] Signed URL privat dapat dibuka dan kedaluwarsa sesuai waktu.
- [ ] Admin dapat mengganti foto semua anggota.

## Pembayaran dan kas
- [ ] Periode iuran dan akun kas dapat dibuat Admin.
- [ ] Pembayaran parsial tercatat sebagai pemasukan dan memperbarui status.
- [ ] Bukti pembayaran JPG/PNG/WebP/PDF maksimal 10 MB tersimpan privat dan dapat dibuka dengan signed URL.
- [ ] Pembayaran lunas memperbarui status dan tanggal bayar.
- [ ] Pembatalan transaksi membutuhkan alasan dan menghitung ulang jumlah dibayar.
- [ ] Transfer mengurangi saldo akun sumber dan menambah saldo akun tujuan.
- [ ] Transfer tidak mengubah total pemasukan/pengeluaran keluarga.
- [ ] Transaksi void tidak masuk perhitungan saldo.
- [ ] Saldo awal akun ditolak untuk diubah setelah ada transaksi; koreksi dilakukan melalui transaksi penyesuaian.
- [ ] Transaksi keuangan tidak dapat dihapus permanen.

## Kegiatan, dokumentasi, dan laporan
- [ ] Admin dapat membuat/mengubah/mengarsipkan kegiatan.
- [ ] Anggota hanya dapat membaca kegiatan.
- [ ] File dokumentasi hanya dapat diunggah Admin dan dibuka dengan signed URL.
- [ ] File privat tidak dapat dibuka tanpa autentikasi.
- [ ] CSV dapat diunduh dan dibuka dengan karakter Indonesia yang benar.
- [ ] Nilai laporan cocok dengan sumber data.

## Deployment dan backup
- [ ] GitHub Actions typecheck dan production build lulus pada commit terbaru.
- [ ] Preview deployment Vercel berhasil dan login bekerja.
- [ ] Production environment variables benar dan tidak mengekspos service-role key.
- [ ] Backup database dan file Storage tersedia.
- [ ] Restore telah diuji di project staging.
