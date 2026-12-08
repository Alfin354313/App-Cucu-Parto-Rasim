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

  const sixMonthsAgo = new Date();
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  const [membersResult, paymentsResult, balanceResult, transactionsResult, activityResult] = await Promise.all([
    supabase.from("family_members").select("id", { count: "exact", head: true }).eq("is_active", true).is("deleted_at", null),
    supabase.from("payments").select("amount_due, amount_paid, status").is("voided_at", null),
    supabase.from("cash_account_balances").select("current_balance"),
    supabase.from("cash_transactions").select("transaction_date, transaction_type, amount").gte("transaction_date", sixMonthsAgo.toISOString().slice(0, 10)).is("voided_at", null),
    profile.role === "admin" ? supabase.from("activity_logs").select("id, action, entity_type, created_at").order("created_at", { ascending: false }).limit(6) : Promise.resolve({ data: [], error: null })
  ]);

  const paid = (paymentsResult.data ?? []).reduce((sum, item) => sum + Number(item.amount_paid ?? 0), 0);
  const due = (paymentsResult.data ?? []).reduce((sum, item) => sum + Math.max(0, Number(item.amount_due ?? 0) - Number(item.amount_paid ?? 0)), 0);
  const balance = (balanceResult.data ?? []).reduce((sum, item) => sum + Number(item.current_balance ?? 0), 0);
  const monthRows = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(sixMonthsAgo.getFullYear(), sixMonthsAgo.getMonth() + index, 1);
    const key = date.toISOString().slice(0, 7);
    const rows = (transactionsResult.data ?? []).filter(item => String(item.transaction_date).slice(0, 7) === key);
    return {
      key,
      label: new Intl.DateTimeFormat("id-ID", { month: "short" }).format(date),
      income: rows.filter(item => item.transaction_type === "income").reduce((sum, item) => sum + Number(item.amount), 0),
      expense: rows.filter(item => item.transaction_type === "expense").reduce((sum, item) => sum + Number(item.amount), 0)
    };
  });
  const maxMonthly = Math.max(1, ...monthRows.flatMap(row => [row.income, row.expense]));
  const hasQueryError = Boolean(membersResult.error || paymentsResult.error || balanceResult.error || transactionsResult.error || activityResult.error);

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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold text-[#18345b]">Pemasukan dan Pengeluaran</h3>
              <span className="text-xs text-slate-400">6 bulan terakhir</span>
            </div>
            <div className="mt-5 space-y-3">
              {monthRows.map(row => (
                <div key={row.key} className="grid grid-cols-[42px_1fr] items-center gap-3">
                  <span className="text-xs text-slate-500">{row.label}</span>
                  <div className="space-y-1">
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${(row.income / maxMonthly) * 100}%` }} /></div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-rose-400" style={{ width: `${(row.expense / maxMonthly) * 100}%` }} /></div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-500"><span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-emerald-500" />Pemasukan</span><span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-rose-400" />Pengeluaran</span></div>
          </article>
          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="font-semibold text-[#18345b]">Aktivitas Terbaru</h3>
            {profile.role === "admin" ? (
              <div className="mt-4 space-y-3">
                {(activityResult.data ?? []).map(item => <div key={item.id} className="border-b border-slate-100 pb-3 last:border-0"><p className="text-sm font-medium text-slate-700">{String(item.action).toUpperCase()} · {item.entity_type}</p><p className="mt-1 text-xs text-slate-400">{new Date(item.created_at).toLocaleString("id-ID")}</p></div>)}
                {!activityResult.data?.length ? <p className="text-sm text-slate-400">Belum ada aktivitas.</p> : null}
              </div>
            ) : <p className="mt-3 text-sm leading-6 text-slate-500">Aktivitas administrasi dikelola dan dipantau oleh Admin keluarga.</p>}
          </article>
        </div>

        <div className="mt-5 grid gap-5 xl:grid-cols-[1.3fr_1fr]">
          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="font-semibold text-[#18345b]">Modul Keluarga</h3>
            <p className="mt-2 text-sm leading-6 text-slate-500">Gunakan menu di samping untuk membuka data anggota, silsilah, pembayaran, buku kas, kegiatan, dokumentasi, dan laporan sesuai hak akses akun.</p>
            <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5">
              <p className="font-medium text-slate-700">Persiapan database</p>
              <p className="mt-2 text-sm leading-6 text-slate-500">Sebelum memasukkan data keluarga nyata, jalankan migrasi Supabase sesuai panduan dan uji akses Admin serta Anggota.</p>
              <Link href="https://github.com/Alfin354313/App-Cucu-Parto-Rasim/blob/main/docs/SUPABASE-SETUP.md" className="mt-3 inline-block text-sm font-semibold text-[#18345b] hover:underline">Buka panduan Supabase →</Link>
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
