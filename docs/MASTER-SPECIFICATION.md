# Master Specification — Buku Keluarga Digital Cucu Parto Rasim

Dokumen ini adalah acuan produk dan implementasi. Ketentuan di sini mengesampingkan draft awal yang bertentangan.

## 1. Tujuan
Membangun aplikasi web keluarga yang aman, responsif, mudah dipakai, dan menjadi sumber data terpusat untuk data anggota, silsilah, iuran, keuangan keluarga, kegiatan, serta arsip foto/video/dokumen.

## 2. Arsitektur dan batas proyek
- Repository: `Alfin354313/App-Cucu-Parto-Rasim`, branch produksi `main`.
- Next.js App Router, React, TypeScript, Tailwind CSS.
- Supabase PostgreSQL, Auth, Storage, RLS.
- Vercel untuk deployment.
- Proyek, database, kredensial, dan deployment harus tetap terpisah dari Jenius Edu dan proyek lain.
- Jangan commit kredensial, service-role key, OAuth secret, atau data keluarga nyata.
- Data contoh untuk pengujian harus sintetis dan diberi label.
- Google Drive bukan dependensi tahap awal. Supabase Storage privat menjadi penyimpanan awal. Integrasi Google Drive merupakan fase lanjutan setelah fitur inti stabil.

## 3. Model akun (keputusan final)
Hanya ada dua akun login:
1. **Admin tunggal** — mengelola seluruh data dan konfigurasi.
2. **Anggota Keluarga bersama** — satu kredensial yang dapat digunakan bersama oleh keluarga.

Tidak dibuat akun login terpisah untuk setiap anggota. Akun Anggota hanya dapat membaca data keluarga, silsilah, iuran, buku kas/rekap, kegiatan, dan dokumentasi. Anggota tidak dapat membuat, mengubah, atau menghapus catatan umum maupun transaksi.

Pengecualian foto: pengguna akun bersama dapat mengajukan unggah/ganti foto dirinya sendiri dari menu Silsilah Keluarga. Karena login bersama tidak membuktikan identitas orang yang sedang menggunakan akun, pemilihan nama saja tidak cukup. Admin menerbitkan kode verifikasi individual secara offline; kode sekali pakai dan berumur pendek mengikat sesi foto ke satu anggota. Server/RLS harus memeriksa sesi itu dan lokasi file harus cocok dengan ID anggota. Admin dapat mengelola semua foto. Jangan memberi akses unggah umum ke seluruh bucket.

Akun bersama tidak dapat dipakai untuk menyimpulkan siapa yang sedang melihat halaman. Karena itu data iuran dan transaksi ditampilkan sebagai informasi keluarga secara read-only, bukan klaim sebagai data milik pengguna yang login.

## 4. Dashboard
- Ringkasan jumlah anggota aktif, generasi, total iuran dibayar/tunggakan, saldo kas, pemasukan/pengeluaran periode.
- Grafik pemasukan-pengeluaran dan status iuran.
- Aktivitas terbaru dari audit log.
- Semua angka berasal dari query Supabase; jangan menampilkan angka contoh sebagai data riil.
- Kondisi kosong, loading, error, dan belum terhubung harus jelas.

## 5. Data anggota
- Nama lengkap, nama panggilan, jenis kelamin, tempat/tanggal lahir, tanggal wafat, alamat, telepon, email, generasi, catatan, status aktif, foto.
- CRUD Admin, pencarian, filter generasi/status, pagination.
- Impor/ekspor CSV/Excel dengan validasi dan preview sebelum impor.
- Soft-delete/arsip agar histori relasi dan transaksi tidak rusak.
- Validasi data wajib dan duplikasi sesuai aturan bisnis.

## 6. Silsilah
- Relasi terstruktur: orang tua-anak, pasangan, saudara, dan relasi keluarga tambahan yang disepakati.
- Mendukung orang tua tidak diketahui, anak angkat/catatan hubungan, beberapa pasangan/pernikahan, dan hubungan dengan rentang tanggal bila diperlukan.
- Relasi orang tua-anak berarah dan tidak boleh membentuk siklus. Relasi tidak boleh menghubungkan anggota dengan dirinya sendiri.
- Relasi pasangan disimpan satu kali secara kanonis; beberapa pasangan diperbolehkan dan dapat memiliki periode.
- Perubahan relasi hanya Admin dan harus tervalidasi di server/database.
- Sediakan pencarian anggota dan tampilan detail relasi.

## 7. Bagan silsilah interaktif
- Diagram generasi dan hubungan keluarga dari data relasional, bukan gambar statis.
- Zoom, pan, fit-to-screen, pencarian, filter generasi, fokus anggota, panel detail.
- Navigasi desktop dan mobile yang tetap dapat digunakan.
- Ekspor PNG/JPG/PDF.
- Diagram tidak boleh mengarang hubungan yang belum tercatat.

## 8. Iuran dan pembayaran
- Periode iuran dapat dibuat dan diatur Admin.
- Matriks anggota × periode dengan status belum bayar, sebagian, lunas, dibebaskan/ditunda.
- Catat tagihan, nominal bayar, tanggal, metode, catatan, dan bukti.
- Cegah pembayaran ganda untuk anggota/periode; dukung cicilan dengan desain transaksi pembayaran terpisah jika diperlukan.
- Pembayaran yang sudah tercatat tidak dihapus diam-diam. Koreksi menggunakan pembatalan/void dengan alasan dan audit trail.
- Pembayaran yang diterima dapat terhubung ke transaksi pemasukan kas, tanpa menggandakan saldo.

## 9. Buku kas dan rekening
- Kategori pemasukan/pengeluaran, akun kas tunai/bank, tanggal, nominal, uraian, bukti, anggota terkait, dan referensi pembayaran.
- Transfer antar-akun harus satu transaksi transfer yang memindahkan saldo dari akun sumber ke tujuan, bukan pemasukan/pengeluaran keluarga.
- Saldo dihitung dari saldo awal dan transaksi valid; jangan mengedit saldo akhir manual.
- Transaksi memakai soft-delete/void dengan alasan. Histori audit tidak dapat dihapus oleh pengguna aplikasi.
- Perubahan transaksi harus konsisten dan aman dari double-submit.

## 10. Rekap dan laporan
- Rekap saldo awal, pemasukan, pengeluaran, transfer, dan saldo akhir per akun serta gabungan.
- Filter rentang tanggal, kategori, akun, dan anggota.
- Ekspor PDF, XLSX, CSV; laporan iuran, anggota, kas, dan aktivitas.
- Angka laporan harus cocok dengan ledger sumber dan menampilkan waktu pembuatan serta filter.

## 11. Kegiatan dan dokumentasi
- Agenda/peristiwa keluarga: judul, kategori, tanggal, lokasi, deskripsi.
- Galeri foto, video, dan dokumen dengan metadata, kategori, relasi anggota/kegiatan, waktu unggah, dan pengunggah.
- Bucket privat Supabase Storage; file dibuka menggunakan signed URL berumur terbatas.
- Validasi MIME type, ekstensi, ukuran, nama file acak, dan otorisasi server.
- Akses baca keluarga mengikuti RLS; unggah/hapus umum hanya Admin. Foto profil anggota mengikuti alur verifikasi khusus.
- Google Drive OAuth, struktur folder, dan sinkronisasi baru dikerjakan sebagai fase lanjutan; jangan menyimpan token OAuth di browser.

## 12. Audit dan keamanan
- RLS aktif pada seluruh tabel yang berisi data keluarga.
- Role diverifikasi dari tabel profil yang tidak dapat diubah oleh akun Anggota.
- Fungsi SECURITY DEFINER harus menetapkan search_path, memvalidasi auth.uid(), dan memberi EXECUTE hanya ke role yang tepat.
- UI menyembunyikan kontrol bukan pengganti RLS.
- Audit mencatat aktor, aksi, entitas, waktu, dan alasan koreksi; jangan menyimpan rahasia atau token di log.
- Lindungi dari SQL injection, XSS, CSRF, brute force, file berbahaya, dan akses lintas akun.
- Satu akun Admin dan satu akun Anggota aktif saja. Bootstrap akun dilakukan manual setelah dua user dibuat di Supabase Auth; jangan membuat akun publik melalui form pendaftaran.
- Backup database dan file secara berkala, simpan di lokasi terpisah, dokumentasikan dan uji prosedur restore.

## 13. UI/UX
Sidebar: Dashboard, Data Anggota, Silsilah Keluarga, Bagan Silsilah, Pembayaran, Buku Kas, Rekap Kas, Kegiatan Keluarga, Dokumentasi, Laporan, Pengaturan (Admin).
- Gaya bersih, hangat, elegan, mudah dibaca; desktop dan mobile.
- Navigasi aktif jelas, konfirmasi untuk aksi destruktif, toast hasil aksi, empty/loading/error states.
- Tidak boleh ada tombol/tautan yang tidak berfungsi. Fitur belum tersedia diberi status jelas dan tidak berpura-pura aktif.
- Bahasa antarmuka Indonesia dan format Rupiah/tanggal Indonesia.

## 14. Pengujian wajib
- Build dan typecheck setiap tahap.
- Uji RLS sebagai anon, Admin, dan Anggota.
- Pastikan Anggota tidak dapat menulis data keluarga, relasi, iuran, kas, dokumen, atau audit, termasuk melalui REST/RPC langsung.
- Uji kode foto: salah, kedaluwarsa, terpakai, anggota lain, path file tidak cocok, dan akses setelah sesi habis.
- Uji siklus silsilah, multi-pasangan, orang tua tidak diketahui.
- Uji transfer, pembayaran parsial, void, saldo, dan laporan.
- Uji ukuran/jenis file, signed URL, dan akses bucket privat.
- Uji responsive, empty/error/loading states, serta backup/restore.
- Jangan menyatakan fitur selesai sebelum uji terkait lulus.

## 15. Urutan implementasi
1. Audit scaffold, spesifikasi, migrasi aman, role bootstrap, autentikasi, RLS.
2. CRUD anggota, relasi, silsilah, diagram, dan foto terverifikasi.
3. Iuran, pembayaran, akun kas, transaksi, rekonsiliasi dan audit.
4. Kegiatan dan dokumentasi dengan Supabase Storage.
5. Dashboard dan laporan/export.
6. Hardening, pengujian menyeluruh, backup/restore, deployment production.
7. Integrasi Google Drive sebagai fase opsional.

## 16. Status awal yang diketahui
Repository dan scaffold Next.js tersedia. URL dan API key Supabase telah dimasukkan oleh pengguna ke konfigurasi aplikasi, tetapi migrasi database belum dijalankan dan fitur inti belum dibangun. Konfigurasi Vercel pernah dilakukan pengguna; status deployment final harus diverifikasi. File migrasi draft lama tidak boleh dijalankan sebelum diganti/ditinjau. Dokumen status implementasi menjadi catatan kemajuan faktual.
