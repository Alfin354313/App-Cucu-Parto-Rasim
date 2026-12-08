import Link from "next/link";
import { requireSignedIn } from "@/lib/auth";
import { createPaymentPeriod, recordFamilyPayment } from "./actions";

type PageProps = { searchParams: Promise<{ error?: string; success?: string }> };
const money = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });

export default async function PaymentsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const { supabase, profile } = await requireSignedIn();
  const isAdmin = profile.role === "admin";

  const [{ data: members, error: memberError }, { data: periods, error: periodError }, { data: accounts, error: accountError }, { data: payments, error: paymentError }] = await Promise.all([
    supabase.from("family_members").select("id, full_name").is("deleted_at", null).eq("is_active", true).order("full_name"),
    supabase.from("payment_periods").select("id, period_name, starts_on, ends_on, default_amount, is_active").order("starts_on", { ascending: false }),
    supabase.from("cash_accounts").select("id, account_name").eq("is_active", true).order("account_name"),
    supabase.from("payments").select("id, member_id, period_id, amount_due, amount_paid, status, paid_at, payment_method, proof_storage_path").order("updated_at", { ascending: false })
  ]);
  const memberNames = new Map((members ?? []).map(m => [m.id, m.full_name]));
  const periodNames = new Map((periods ?? []).map(p => [p.id, p.period_name]));
  const paymentsWithProof = await Promise.all((payments ?? []).map(async payment => {
    if (!payment.proof_storage_path) return { ...payment, proofUrl: null };
    const { data } = await supabase.storage.from("family-documents").createSignedUrl(payment.proof_storage_path, 300);
    return { ...payment, proofUrl: data?.signedUrl ?? null };
  }));
  const loadError = memberError || periodError || accountError || paymentError;

  return (
    <main className="min-h-screen bg-[#f5f7fb] p-4 md:p-8">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="text-sm font-medium text-[#18345b] hover:underline">← Dashboard</Link>
        <header className="mb-6 mt-4">
          <p className="text-sm text-slate-500">Iuran dan pembayaran keluarga</p>
          <h1 className="mt-1 text-2xl font-bold text-[#18345b]">Pembayaran Iuran</h1>
          <p className="mt-2 text-sm text-slate-500">Setiap pembayaran yang dicatat Admin otomatis membentuk pemasukan pada akun kas/bank yang dipilih.</p>
        </header>

        {params.error ? <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{params.error}</p> : null}
        {params.success ? <p role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{params.success}</p> : null}
        {loadError ? <p role="alert" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">Data belum dapat dimuat. Pastikan migrasi database 0001–0006 sudah dijalankan.</p> : null}

        {isAdmin ? (
          <div className="mb-6 grid gap-5 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-4 font-semibold text-[#18345b]">Buat Periode Iuran</h2>
              <form action={createPaymentPeriod} className="grid gap-3 sm:grid-cols-2">
                <input name="period_name" required placeholder="Nama periode, mis. Januari 2027" className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm sm:col-span-2" />
                <label className="text-xs text-slate-500">Tanggal mulai<input name="starts_on" type="date" required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label>
                <label className="text-xs text-slate-500">Tanggal akhir<input name="ends_on" type="date" required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label>
                <label className="text-xs text-slate-500 sm:col-span-2">Tagihan per anggota (Rp)<input name="default_amount" type="number" min="0" step="1000" required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label>
                <button className="rounded-lg bg-[#18345b] px-4 py-2.5 text-sm font-semibold text-white sm:col-span-2">Simpan Periode</button>
              </form>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-4 font-semibold text-[#18345b]">Catat Pembayaran</h2>
              <form action={recordFamilyPayment} className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs text-slate-500 sm:col-span-2">Anggota
                  <select name="member_id" required className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"><option value="">Pilih anggota</option>{(members ?? []).map(m => <option key={m.id} value={m.id}>{m.full_name}</option>)}</select>
                </label>
                <label className="text-xs text-slate-500">Periode
                  <select name="period_id" required className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"><option value="">Pilih periode</option>{(periods ?? []).filter(p => p.is_active).map(p => <option key={p.id} value={p.id}>{p.period_name} · {money.format(p.default_amount)}</option>)}</select>
                </label>
                <label className="text-xs text-slate-500">Masuk ke akun
                  <select name="account_id" required className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"><option value="">Pilih kas/bank</option>{(accounts ?? []).map(a => <option key={a.id} value={a.id}>{a.account_name}</option>)}</select>
                </label>
                <label className="text-xs text-slate-500">Nominal dibayar (Rp)<input name="amount" type="number" min="1" step="1000" required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" /></label>
                <label className="text-xs text-slate-500">Tanggal bayar<input name="payment_date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" /></label>
                <label className="text-xs text-slate-500">Metode
                  <select name="payment_method" className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"><option>Tunai</option><option>Transfer Bank</option><option>E-Wallet</option><option>Lainnya</option></select>
                </label>
                <input name="description" placeholder="Keterangan (opsional)" className="self-end rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
                <label className="text-xs text-slate-500 sm:col-span-2">Bukti pembayaran (opsional, JPG/PNG/WebP/PDF maks. 10 MB)
                  <input name="proof" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="mt-1 block w-full text-sm" />
                </label>
                <button disabled={!periods?.length || !accounts?.length || !members?.length} className="rounded-lg bg-[#18345b] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40 sm:col-span-2">Simpan Pembayaran</button>
              </form>
            </section>
          </div>
        ) : <p className="mb-5 rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-blue-800">Mode baca-saja. Seluruh pembayaran dikelola Admin.</p>}

        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 font-semibold text-[#18345b]">Periode Iuran</h2>
          <div className="flex flex-wrap gap-2">{(periods ?? []).map(p => <span key={p.id} className="rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-700">{p.period_name} · {money.format(p.default_amount)}{!p.is_active ? " · Nonaktif" : ""}</span>)}</div>
          {!periods?.length ? <p className="text-sm text-slate-400">Belum ada periode iuran.</p> : null}
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-5"><h2 className="font-semibold text-[#18345b]">Riwayat dan Status Pembayaran</h2></div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Anggota</th><th className="px-4 py-3">Periode</th><th className="px-4 py-3 text-right">Tagihan</th><th className="px-4 py-3 text-right">Dibayar</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Metode</th><th className="px-4 py-3">Bukti</th></tr></thead>
              <tbody>{paymentsWithProof.map(p => <tr key={p.id} className="border-t border-slate-100">
                <td className="px-4 py-3 font-medium text-slate-700">{memberNames.get(p.member_id) ?? "Anggota"}</td>
                <td className="px-4 py-3 text-slate-600">{periodNames.get(p.period_id) ?? "Periode"}</td>
                <td className="px-4 py-3 text-right tabular-nums">{money.format(p.amount_due)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{money.format(p.amount_paid)}</td>
                <td className="px-4 py-3"><span className={p.status === "paid" ? "rounded-full bg-emerald-50 px-2.5 py-1 text-xs text-emerald-700" : "rounded-full bg-amber-50 px-2.5 py-1 text-xs text-amber-800"}>{p.status === "paid" ? "Lunas" : p.status === "partial" ? "Sebagian" : p.status === "deferred" ? "Ditunda" : p.status === "not_required" ? "Dibebaskan" : "Belum bayar"}</span></td>
                <td className="px-4 py-3 text-slate-500">{p.payment_method ?? "—"}</td>
                <td className="px-4 py-3">{p.proofUrl ? <a href={p.proofUrl} target="_blank" rel="noreferrer" className="text-xs font-semibold text-[#18345b] underline">Lihat bukti</a> : "—"}</td>
              </tr>)}</tbody>
            </table>
          </div>
          {!loadError && !payments?.length ? <p className="p-8 text-center text-sm text-slate-500">Belum ada catatan pembayaran.</p> : null}
        </section>
      </div>
    </main>
  );
}
