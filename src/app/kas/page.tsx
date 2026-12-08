import Link from "next/link";
import ConfirmSubmitButton from "@/components/ConfirmSubmitButton";
import { requireSignedIn } from "@/lib/auth";
import { createCashAccount, createCashTransaction, voidCashTransaction, updateCashAccount, deactivateCashAccount } from "./actions";

type PageProps = { searchParams: Promise<{ error?: string; success?: string }> };
const money = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });

export default async function CashPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const { supabase, profile } = await requireSignedIn();
  const isAdmin = profile.role === "admin";

  const [{ data: accounts, error: accountError }, { data: balances, error: balanceError }, { data: transactions, error: transactionError }, { data: members }] = await Promise.all([
    supabase.from("cash_accounts").select("id, account_name, account_type, opening_balance, is_active").order("account_name"),
    supabase.from("cash_account_balances").select("account_id, account_name, account_type, opening_balance, current_balance").order("account_name"),
    supabase.from("cash_transactions").select("id, transaction_date, transaction_type, category, description, amount, account_id, destination_account_id, member_id, payment_id, proof_storage_path, voided_at, void_reason").order("transaction_date", { ascending: false }).limit(100),
    supabase.from("family_members").select("id, full_name").is("deleted_at", null).eq("is_active", true).order("full_name")
  ]);
  const accountNames = new Map((accounts ?? []).map(a => [a.id, a.account_name]));
  const memberNames = new Map((members ?? []).map(m => [m.id, m.full_name]));
  const transactionsWithProof = await Promise.all((transactions ?? []).map(async transaction => {
    if (!transaction.proof_storage_path) return { ...transaction, proofUrl: null };
    const { data } = await supabase.storage.from("family-documents").createSignedUrl(transaction.proof_storage_path, 300);
    return { ...transaction, proofUrl: data?.signedUrl ?? null };
  }));
  const loadError = accountError || balanceError || transactionError;

  return (
    <main className="min-h-screen bg-[#f5f7fb] p-4 md:p-8">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="text-sm font-medium text-[#18345b] hover:underline">← Dashboard</Link>
        <header className="mb-6 mt-4">
          <p className="text-sm text-slate-500">Pencatatan keuangan keluarga</p>
          <h1 className="mt-1 text-2xl font-bold text-[#18345b]">Buku Kas</h1>
          <p className="mt-2 text-sm text-slate-500">Transfer antar-akun dihitung sebagai perpindahan saldo, bukan pemasukan atau pengeluaran keluarga.</p>
        </header>

        {params.error ? <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{params.error}</p> : null}
        {params.success ? <p role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{params.success}</p> : null}
        {loadError ? <p role="alert" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">Data kas belum dapat dimuat. Pastikan migrasi 0001–0006 sudah dijalankan.</p> : null}

        <section className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(balances ?? []).map(account => <article key={account.account_id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs text-slate-500">{account.account_type === "cash" ? "Kas Tunai" : account.account_type === "bank" ? "Bank" : "Lainnya"}</p>
            <h2 className="mt-1 font-semibold text-[#18345b]">{account.account_name}</h2>
            <p className="mt-3 text-xl font-bold text-[#18345b]">{money.format(account.current_balance)}</p>
            <p className="mt-1 text-xs text-slate-400">Saldo awal {money.format(account.opening_balance)}</p>
            {isAdmin ? (() => {
              const source = (accounts ?? []).find(item => item.id === account.account_id);
              return source ? <details className="mt-3 border-t border-slate-100 pt-3">
                <summary className="cursor-pointer text-xs font-medium text-[#18345b]">Kelola akun</summary>
                <form action={updateCashAccount} className="mt-2 grid gap-2">
                  <input type="hidden" name="id" value={source.id} />
                  <input name="account_name" required defaultValue={source.account_name} className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
                  <select name="account_type" defaultValue={source.account_type} className="rounded border border-slate-300 bg-white px-2 py-1.5 text-xs"><option value="cash">Kas Tunai</option><option value="bank">Bank</option><option value="other">Lainnya</option></select>
                  <input name="opening_balance" type="number" step="1000" required defaultValue={source.opening_balance} className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
                  <button className="rounded bg-[#18345b] px-3 py-2 text-xs font-semibold text-white">Simpan Akun</button>
                </form>
                {source.is_active ? <form action={deactivateCashAccount} className="mt-2"><input type="hidden" name="id" value={source.id} /><ConfirmSubmitButton message="Nonaktifkan akun ini? Transaksi lama tetap tersimpan." className="rounded border border-rose-200 px-3 py-2 text-xs font-medium text-rose-700">Nonaktifkan Akun</ConfirmSubmitButton></form> : <p className="mt-2 text-xs text-slate-400">Akun nonaktif</p>}
              </details> : null;
            })() : null}
          </article>)}
          {!balances?.length ? <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">Belum ada akun kas/bank.</div> : null}
        </section>

        {isAdmin ? (
          <div className="mb-6 grid gap-5 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-4 font-semibold text-[#18345b]">Tambah Akun Kas/Bank</h2>
              <form action={createCashAccount} className="grid gap-3 sm:grid-cols-2">
                <input name="account_name" required placeholder="Nama akun, mis. Kas Tunai" className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm sm:col-span-2" />
                <select name="account_type" defaultValue="cash" className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"><option value="cash">Kas Tunai</option><option value="bank">Bank</option><option value="other">Lainnya</option></select>
                <input name="opening_balance" type="number" step="1000" required defaultValue="0" placeholder="Saldo awal (Rp)" className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
                <button className="rounded-lg bg-[#18345b] px-4 py-2.5 text-sm font-semibold text-white sm:col-span-2">Simpan Akun</button>
              </form>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-4 font-semibold text-[#18345b]">Catat Transaksi</h2>
              <form action={createCashTransaction} className="grid gap-3 sm:grid-cols-2">
                <select name="transaction_type" defaultValue="expense" className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"><option value="income">Pemasukan</option><option value="expense">Pengeluaran</option><option value="transfer">Transfer antar-akun</option></select>
                <input name="transaction_date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} required className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
                <select name="account_id" required className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"><option value="">Akun sumber</option>{(accounts ?? []).filter(a => a.is_active).map(a => <option key={a.id} value={a.id}>{a.account_name}</option>)}</select>
                <select name="destination_account_id" className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"><option value="">Akun tujuan (khusus transfer)</option>{(accounts ?? []).filter(a => a.is_active).map(a => <option key={a.id} value={a.id}>{a.account_name}</option>)}</select>
                <input name="category" required placeholder="Kategori, mis. Konsumsi" className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
                <input name="amount" type="number" min="1" step="1000" required placeholder="Nominal (Rp)" className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
                <input name="description" required placeholder="Uraian transaksi" className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm sm:col-span-2" />
                <select name="member_id" className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm sm:col-span-2"><option value="">Anggota terkait (opsional)</option>{(members ?? []).map(m => <option key={m.id} value={m.id}>{m.full_name}</option>)}</select>
                <button disabled={!accounts?.length} className="rounded-lg bg-[#18345b] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40 sm:col-span-2">Simpan Transaksi</button>
              </form>
            </section>
          </div>
        ) : <p className="mb-5 rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-blue-800">Mode baca-saja. Pencatatan dan pembatalan transaksi hanya dapat dilakukan Admin.</p>}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-5"><h2 className="font-semibold text-[#18345b]">Transaksi Terbaru</h2><p className="mt-1 text-xs text-slate-500">Maksimal 100 transaksi terbaru.</p></div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Tanggal</th><th className="px-4 py-3">Jenis</th><th className="px-4 py-3">Uraian</th><th className="px-4 py-3">Akun</th><th className="px-4 py-3 text-right">Nominal</th><th className="px-4 py-3">Bukti</th><th className="px-4 py-3">Status</th>{isAdmin ? <th className="px-4 py-3">Aksi</th> : null}</tr></thead>
              <tbody>{transactionsWithProof.map(t => <tr key={t.id} className="border-t border-slate-100 align-top">
                <td className="px-4 py-3 text-slate-500">{t.transaction_date}</td>
                <td className="px-4 py-3 text-slate-600">{t.transaction_type === "income" ? "Masuk" : t.transaction_type === "expense" ? "Keluar" : "Transfer"}</td>
                <td className="px-4 py-3"><p className="font-medium text-slate-700">{t.description}</p><p className="text-xs text-slate-400">{t.category}{t.member_id ? ` · ${memberNames.get(t.member_id) ?? "Anggota"}` : ""}{t.payment_id ? " · Pembayaran iuran" : ""}</p></td>
                <td className="px-4 py-3 text-slate-600">{accountNames.get(t.account_id) ?? "—"}{t.destination_account_id ? ` → ${accountNames.get(t.destination_account_id) ?? "—"}` : ""}</td>
                <td className="px-4 py-3 text-right tabular-nums">{money.format(t.amount)}</td>
                <td className="px-4 py-3">{t.proofUrl ? <a href={t.proofUrl} target="_blank" rel="noreferrer" className="text-xs font-semibold text-[#18345b] underline">Lihat bukti</a> : "—"}</td>
                <td className="px-4 py-3">{t.voided_at ? <span className="rounded-full bg-rose-50 px-2 py-1 text-xs text-rose-700">Dibatalkan</span> : <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs text-emerald-700">Valid</span>}{t.voided_at && t.void_reason ? <p className="mt-1 max-w-40 text-xs text-slate-400">{t.void_reason}</p> : null}</td>
                {isAdmin ? <td className="px-4 py-3">{!t.voided_at ? <form action={voidCashTransaction} className="flex min-w-48 flex-col gap-2"><input type="hidden" name="id" value={t.id} /><input name="reason" required minLength={5} placeholder="Alasan pembatalan" className="rounded border border-slate-300 px-2 py-1.5 text-xs" /><ConfirmSubmitButton message="Batalkan transaksi ini? Saldo akan dihitung ulang dan pembatalan tidak dapat dibatalkan." className="rounded bg-rose-700 px-2 py-1.5 text-xs font-semibold text-white">Batalkan transaksi</ConfirmSubmitButton></form> : "—"}</td> : null}
              </tr>)}</tbody>
            </table>
          </div>
          {!loadError && !transactions?.length ? <p className="p-8 text-center text-sm text-slate-500">Belum ada transaksi kas.</p> : null}
        </section>
      </div>
    </main>
  );
}
