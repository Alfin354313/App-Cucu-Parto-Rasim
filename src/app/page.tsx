const stats = [
  ["Anggota Keluarga", "—", "Data anggota akan tampil setelah Supabase terhubung"],
  ["Generasi", "—", "Struktur silsilah keluarga"],
  ["Iuran Terkumpul", "Rp 0", "Total pembayaran tercatat"],
  ["Saldo Kas", "Rp 0", "Saldo dari buku kas"]
];

const menus = [
  ["Data Anggota", "Kelola profil dan data keluarga"],
  ["Pembayaran", "Pantau iuran per anggota dan periode"],
  ["Buku Kas", "Catat pemasukan dan pengeluaran"],
  ["Rekap Kas", "Lihat saldo dan laporan keuangan"],
  ["Silsilah Keluarga", "Kelola hubungan antaranggota"],
  ["Bagan Silsilah", "Jelajahi pohon keluarga interaktif"],
  ["Dokumentasi", "Arsip foto, video, dan dokumen"],
  ["Laporan", "Ekspor laporan keluarga"]
];

export default function Home() {
  return (
    <main className="min-h-screen md:flex">
      <aside className="w-full bg-[#18345b] p-6 text-white md:min-h-screen md:w-64">
        <div className="mb-9">
          <div className="mb-2 text-xs uppercase tracking-[.22em] text-[#d7bd8b]">Administrasi Keluarga</div>
          <h1 className="text-xl font-semibold leading-snug">Buku Keluarga<br/>Cucu Parto Rasim</h1>
        </div>
        <nav className="grid grid-cols-2 gap-2 md:grid-cols-1">
          {menus.map(([name]) => <a key={name} href="#" className="rounded-lg px-3 py-2 text-sm text-blue-50 hover:bg-white/10">{name}</a>)}
        </nav>
        <p className="mt-10 text-xs text-blue-200">Versi awal · Koneksi database belum dikonfigurasi</p>
      </aside>
      <section className="w-full p-5 md:p-9">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500">Ringkasan keluarga</p>
            <h2 className="mt-1 text-2xl font-bold text-[#18345b]">Dashboard</h2>
          </div>
          <span className="rounded-full border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-medium text-amber-800">Menunggu konfigurasi Supabase</span>
        </header>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map(([label, value, note]) => <article key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">{label}</p><p className="mt-3 text-3xl font-bold text-[#18345b]">{value}</p><p className="mt-2 text-xs text-slate-400">{note}</p>
          </article>)}
        </div>
        <div className="mt-7 grid gap-5 xl:grid-cols-[1.4fr_1fr]">
          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="font-semibold text-[#18345b]">Aktivitas Keluarga</h3>
            <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
              <p className="font-medium text-slate-600">Belum ada aktivitas</p>
              <p className="mt-2 text-sm text-slate-400">Aktivitas akan muncul setelah data keluarga dan transaksi dimasukkan.</p>
            </div>
          </article>
          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="font-semibold text-[#18345b]">Status Pengembangan</h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              <li>✓ Repository dan fondasi project</li>
              <li>✓ Template environment dan dokumentasi</li>
              <li>○ Database Supabase dan autentikasi</li>
              <li>○ Modul anggota dan silsilah</li>
              <li>○ Pembayaran dan buku kas</li>
              <li>○ Google Drive dan deployment</li>
            </ul>
          </article>
        </div>
        <footer className="mt-8 text-xs text-slate-400">Buku Keluarga Digital Cucu Parto Rasim · Data contoh tidak digunakan sebagai data keluarga asli.</footer>
      </section>
    </main>
  );
}
