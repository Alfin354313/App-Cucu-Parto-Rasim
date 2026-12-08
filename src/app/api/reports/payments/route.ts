import { csvResponse, getReportClient } from "../helpers";

export async function GET() {
  const context = await getReportClient();
  if (!context) return new Response("Unauthorized", { status: 401 });
  const [{ data, error }, { data: members }, { data: periods }] = await Promise.all([
    context.supabase.from("payments").select("member_id, period_id, amount_due, amount_paid, status, paid_at, payment_method").is("voided_at", null),
    context.supabase.from("family_members").select("id, full_name"),
    context.supabase.from("payment_periods").select("id, period_name")
  ]);
  if (error) return new Response("Gagal mengambil data pembayaran", { status: 500 });
  const memberNames = new Map((members ?? []).map(m => [m.id, m.full_name]));
  const periodNames = new Map((periods ?? []).map(p => [p.id, p.period_name]));
  const rows = [
    ["Anggota","Periode","Tagihan","Dibayar","Sisa","Status","Tanggal Lunas","Metode"],
    ...(data ?? []).map(p => [memberNames.get(p.member_id) ?? "",periodNames.get(p.period_id) ?? "",p.amount_due,p.amount_paid,Math.max(0,Number(p.amount_due)-Number(p.amount_paid)),p.status,p.paid_at,p.payment_method])
  ];
  return csvResponse("laporan-pembayaran.csv", rows);
}
