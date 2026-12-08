import Link from "next/link";
import { requireSignedIn } from "@/lib/auth";
import PrintReportButton from "./PrintReportButton";

const money = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });

export default async function PrintableReportPage() {
  const { supabase } = await requireSignedIn();
  const [{ data: members }, { data: payments }, { data: periods }, { data: balances }] = await Promise.all([
    supabase.from("family_members").select("id, full_name, nickname, gender, birth_date, is_active").is("deleted_at", null).order("full_name"),
    supabase.from("payments").select("member_id, period_id, amount_due, amount_paid, status").is("voided_at", null),
    supabase.from("payment_periods").select("id, period_name"),
    supabase.from("cash_account_balances").select("account_name, current_balance")
  ]);
  const memberNames = new Map((members ?? []).map(m => [m.id, m.full_name]));
  const periodNames = new Map((periods ?? []).map(p => [p.id, p.period_name]));
  const totalPaid = (payments ?? []).reduce((sum,p) => sum + Number(p.amount_paid ?? 0), 0);
  const totalDue = (payments ?? []).reduce((sum,p) => sum + Math.max(0,Number(p.amount_due ?? 0)-Number(p.amount_paid ?? 0)), 0);
  const totalBalance = (balances ?? []).reduce((sum,a) => sum + Number(a.current_balance ?? 0), 0);

  return (
    <main className="print-container mx-auto min-h-screen max-w-5xl bg-white p-5 md:p-10">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href="/laporan" className="text-sm font-medium text-[#18345b] hover:underline">← Kembali ke Laporan</Link>
        <PrintReportButton />
      </div>
      <header className="border-b-2 border-[#18345b] pb-5">
        <p className="text-xs font-semibold uppercase tracking-[.2em] text-[#b38b4d]">Administrasi Keluarga</p>
        <h1 className="mt-2 text-2xl font-bold text-[#18345b]">Laporan Keluarga Cucu Parto Rasim</h1>
        <p className="mt-2 text-sm text-slate-500">Dibuat pada {new Date().toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short" })}</p>
      </header>

      <section className="my-6 grid grid-cols-3 gap-3">
        <div className="rounded-lg border border-slate-200 p-3"><p className="text-xs text-slate-500">Anggota aktif</p><p className="mt-1 text-xl font-bold text-[#18345b]">{(members ?? []).filter(m => m.is_active).length}</p></div>
        <div className="rounded-lg border border-slate-200 p-3"><p className="text-xs text-slate-500">Iuran dibayar</p><p className="mt-1 text-lg font-bold text-[#18345b]">{money.format(totalPaid)}</p></div>
        <div className="rounded-lg border border-slate-200 p-3"><p className="text-xs text-slate-500">Saldo kas</p><p className="mt-1 text-lg font-bold text-[#18345b]">{money.format(totalBalance)}</p></div>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-lg font-bold text-[#18345b]">Data Anggota</h2>
        <table className="w-full border-collapse text-left text-xs">
          <thead><tr className="bg-slate-100"><th className="border p-2">No.</th><th className="border p-2">Nama</th><th className="border p-2">Panggilan</th><th className="border p-2">Jenis Kelamin</th><th className="border p-2">Tanggal Lahir</th><th className="border p-2">Status</th></tr></thead>
          <tbody>{(members ?? []).map((m,i) => <tr key={i}><td className="border p-2">{i+1}</td><td className="border p-2">{m.full_name}</td><td className="border p-2">{m.nickname ?? "—"}</td><td className="border p-2">{m.gender ?? "—"}</td><td className="border p-2">{m.birth_date ?? "—"}</td><td className="border p-2">{m.is_active ? "Aktif" : "Nonaktif"}</td></tr>)}</tbody>
        </table>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-lg font-bold text-[#18345b]">Status Iuran</h2>
        <p className="mb-3 text-xs text-slate-600">Sisa tagihan: {money.format(totalDue)}</p>
        <table className="w-full border-collapse text-left text-xs">
          <thead><tr className="bg-slate-100"><th className="border p-2">Anggota</th><th className="border p-2">Periode</th><th className="border p-2">Tagihan</th><th className="border p-2">Dibayar</th><th className="border p-2">Status</th></tr></thead>
          <tbody>{(payments ?? []).map((p,i) => <tr key={i}><td className="border p-2">{memberNames.get(p.member_id) ?? "—"}</td><td className="border p-2">{periodNames.get(p.period_id) ?? "—"}</td><td className="border p-2">{money.format(p.amount_due)}</td><td className="border p-2">{money.format(p.amount_paid)}</td><td className="border p-2">{p.status}</td></tr>)}</tbody>
        </table>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold text-[#18345b]">Saldo Akun Kas/Bank</h2>
        <table className="w-full border-collapse text-left text-xs">
          <thead><tr className="bg-slate-100"><th className="border p-2">Akun</th><th className="border p-2">Saldo</th></tr></thead>
          <tbody>{(balances ?? []).map((a,i) => <tr key={i}><td className="border p-2">{a.account_name}</td><td className="border p-2">{money.format(a.current_balance)}</td></tr>)}</tbody>
        </table>
      </section>
      <footer className="mt-10 border-t pt-4 text-center text-[10px] text-slate-400">Dokumen internal keluarga · Angka bersumber dari database aplikasi</footer>
    </main>
  );
}
