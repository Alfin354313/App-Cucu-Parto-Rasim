import { csvResponse, getReportClient } from "../helpers";

export async function GET() {
  const context = await getReportClient();
  if (!context) return new Response("Unauthorized", { status: 401 });
  const [{ data, error }, { data: accounts }, { data: members }] = await Promise.all([
    context.supabase.from("cash_transactions").select("transaction_date, transaction_type, category, description, amount, account_id, destination_account_id, member_id, voided_at, void_reason").order("transaction_date"),
    context.supabase.from("cash_accounts").select("id, account_name"),
    context.supabase.from("family_members").select("id, full_name")
  ]);
  if (error) return new Response("Gagal mengambil data kas", { status: 500 });
  const accountNames = new Map((accounts ?? []).map(a => [a.id, a.account_name]));
  const memberNames = new Map((members ?? []).map(m => [m.id, m.full_name]));
  const rows = [
    ["Tanggal","Jenis","Kategori","Uraian","Nominal","Akun Sumber","Akun Tujuan","Anggota","Status","Alasan Batal"],
    ...(data ?? []).map(t => [t.transaction_date,t.transaction_type,t.category,t.description,t.amount,accountNames.get(t.account_id) ?? "",t.destination_account_id ? accountNames.get(t.destination_account_id) ?? "" : "",t.member_id ? memberNames.get(t.member_id) ?? "" : "",t.voided_at ? "Dibatalkan" : "Valid",t.void_reason])
  ];
  return csvResponse("laporan-kas.csv", rows);
}
