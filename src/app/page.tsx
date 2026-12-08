import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "./login/actions";

const currency = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0
});

const modules = [
  ["Data Anggota", "Profil dan arsip anggota keluarga"],
  ["Silsilah Keluarga", "Relasi orang tua, anak, pasangan, dan saudara"],
  ["Bagan Silsilah", "Diagram keluarga interaktif"],
  ["Pembayaran", "Iuran anggota dan riwayat pembayaran"],
  ["Buku Kas", "Pemasukan, pengeluaran, dan transfer"],
  ["Rekap Kas", "Saldo dan ringkasan keuangan"],
  ["Kegiatan Keluarga", "Agenda dan peristiwa keluarga"],
  ["Dokumentasi", "Arsip foto, video, dan dokumen"],
  ["Laporan", "Rekap dan ekspor data"],
  ["Audit", "Riwayat perubahan data"],
  ["Pengaturan", "Keamanan akun"]
];

export default async function Home() {
  let supabase;
  try {
    supabase = await createClient();
  } catch {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <section className="max-w-xl rounded-2xl border border-amber-200 bg-white p-7">
          <h1 className="text-xl font-bold text-[#18345b]">Supabase belum dikonfigurasi</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY pada environment Vercel atau file .env.local, lalu jalankan ulang aplikasi.</p>
        </section>
      </main>
    );
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile, error: profileError } = await supabase
    .from("user_profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <section className="max-w-xl rounded-2xl border border-amber-200 bg-white p-7 shadow-sm">
          <h1 className="text-xl font-bold text-[#18345b]">Profil akun belum disiapkan</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">Akun berhasil masuk, tetapi belum memiliki role Admin atau Anggota Keluarga. Pastikan empat migrasi Supabase sudah berhasil dan jalankan bootstrap profil sesuai panduan setup.</p>
          <form action={signOut} className="mt-5"><button className="rounded-lg bg-[#18345b] px-4 py-2 text-sm font-semibold text-white">Keluar</button></form>
        </section>
      </main>
    );
  }

  const [membersResult, paymentsResult, balanceResult] = await Promise.all([
    supabase.from("family_members").select("id", { count: "exact", head: true }).eq("is_active", true).is("deleted_at", null),
    supabase.from("payments").select("amount_due, amount_paid, status").is("voided_at", null),
    supabase.from("cash_account_balances").select("current_balance")
  ]);

  const paid = (paymentsResult.data ?? []).reduce((sum, item) => sum + Number(item.amount_paid ?? 0), 0);
  const due = (paymentsResult.data ?? []).reduce((sum, item) => sum + Math.max(0, Number(item.amount_due ?? 0) - Number(item.amount_paid ?? 0)), 0);
  const balance = (balanceResult.data ?? []).reduce((sum, item) => sum + Number(item.current_balance ?? 0), 0);
  const hasQueryError = Boolean(membersResult.error || paymentsResult.error || balanceResult.error);

  const stats = [
    ["Anggota Aktif", membersResult.count?.toLocaleString("id-ID") ?? "—", "Profil keluarga terdaftar"],
    ["Iuran Dibayar", currency.format(paid), "Akumulasi pembayaran tercatat"],
    ["Tunggakan Iuran", currency.format(due), "Selisih tagihan dan pembayaran"],
    ["Saldo Kas", currency.format(balance), "Saldo seluruh akun kas/bank"]
  ];

  return (
    <main className="min-h-screen md:flex">
      <aside className="w-full bg-[#18345b] p-6 text-white md:min-h-screen md:w-72">
        <div className="mb-8">
          <p className="mb-2 text-[10px] uppercase tracking-[.22em] text-[#d7bd8b]">Administrasi Keluarga</p>
          <h1 className="text-xl font-semibold leading-snug">Buku Keluarga<br />Cucu Parto Rasim</h1>
        </div>
        <div className="mb-6 rounded-xl border border-white/15 bg-white/10 p-3">
          <p className="text-xs text-blue-200">Masuk sebagai</p>
          <p className="mt-1 truncate text-sm font-semibold">{profile.full_name || user.email}</p>
          <p className="mt-1 text-xs text-[#e3c58f]">{profile.role === "admin" ? "Administrator" : "Anggota Keluarga"}</p>
        </div>
        <nav aria-label="Menu utama" className="space-y-1">
          <div className="rounded-lg bg-white/15 px-3 py-2.5 text-sm font-semibold text-white">Dashboard</div>
          <p className="px-3 pb-1 pt-5 text-[10px] font-semibold uppercase tracking-[.18em] text-blue-300">Modul keluarga</p>
          {modules.map(([name, description]) => (
            name === "Audit" && profile.role !== "admin" ? null :
            ["Data Anggota", "Silsilah Keluarga", "Bagan Silsilah", "Pembayaran", "Buku Kas", "Rekap Kas", "Kegiatan Keluarga", "Dokumentasi", "Laporan", "Audit", "Pengaturan"].includes(name) ? (
              <Link key={name} href={name === "Data Anggota" ? "/anggota" : name === "Silsilah Keluarga" ? "/silsilah" : name === "Bagan Silsilah" ? "/bagan" : name === "Pembayaran" ? "/pembayaran" : name === "Buku Kas" || name === "Rekap Kas" ? "/kas" : name === "Kegiatan Keluarga" ? "/kegiatan" : name === "Dokumentasi" ? "/dokumentasi" : name === "Audit" ? "/audit" : name === "Pengaturan" ? "/pengaturan" : "/laporan"} title={description} className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-blue-50 transition hover:bg-white/10">
                <span>{name}</span><span className="text-[10px] text-[#e3c58f]">Buka</span>
              </Link>
            ) : (
              <div key={name} title={description} className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-blue-100/75">
                <span>{name}</span><span className="text-[10px] text-blue-300">Segera</span>
              </div>
            )
          ))}
        </nav>
        <form action={signOut} className="mt-8 border-t border-white/15 pt-5">
          <button className="w-full rounded-lg border border-white/20 px-3 py-2 text-left text-sm text-blue-50 transition hover:bg-white/10">Keluar</button>
        </form>
      </aside>

      <section className="min-w-0 flex-1 p-5 md:p-9">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500">Ringkasan keluarga</p>
            <h2 className="mt-1 text-2xl font-bold text-[#18345b]">Dashboard</h2>
          </div>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-800">Terautentikasi</span>
        </header>

        {hasQueryError ? (
          <div role="status" className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Sebagian ringkasan belum dapat dimuat. Pastikan seluruh migrasi database sudah dijalankan dan kebijakan akses sudah benar.
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map(([label, value, note]) => (
            <article key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-slate-500">{label}</p>
              <p className="mt-3 break-words text-2xl font-bold text-[#18345b]">{value}</p>
              <p className="mt-2 text-xs text-slate-400">{note}</p>
            </article>
          ))}
        </div>

        <div className="mt-7 grid gap-5 xl:grid-cols-[1.3fr_1fr]">
          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="font-semibold text-[#18345b]">Mulai kelola keluarga</h3>
            <p className="mt-2 text-sm leading-6 text-slate-500">Modul anggota, silsilah, keuangan, dan dokumentasi akan diaktifkan bertahap setelah fondasi keamanan database selesai diuji.</p>
            <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
              <p className="font-medium text-slate-600">Belum ada aktivitas untuk ditampilkan</p>
              <p className="mt-2 text-sm text-slate-400">Aktivitas akan muncul setelah Admin memasukkan data dan transaksi.</p>
            </div>
          </article>
          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="font-semibold text-[#18345b]">Informasi sistem</h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              <li className="flex justify-between gap-3"><span>Database</span><span className="font-medium">Supabase</span></li>
              <li className="flex justify-between gap-3"><span>Hak akses</span><span className="font-medium">{profile.role === "admin" ? "Admin" : "Baca-saja"}</span></li>
              <li className="flex justify-between gap-3"><span>Penyimpanan</span><span className="font-medium">Storage privat</span></li>
              <li className="flex justify-between gap-3"><span>Google Drive</span><span className="font-medium">Ditunda</span></li>
            </ul>
          </article>
        </div>
        <footer className="mt-8 text-xs text-slate-400">Buku Keluarga Digital Cucu Parto Rasim · Data hanya ditampilkan sesuai hak akses akun.</footer>
      </section>
    </main>
  );
}
