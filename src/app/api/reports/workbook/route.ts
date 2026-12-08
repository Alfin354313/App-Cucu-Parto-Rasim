import ExcelJS from "exceljs";
import { getReportClient } from "../helpers";

export async function GET() {
  const context = await getReportClient();
  if (!context) return new Response("Unauthorized", { status: 401 });
  const { supabase } = context;

  const [
    { data: members, error: membersError },
    { data: payments, error: paymentsError },
    { data: periods },
    { data: transactions, error: transactionsError },
    { data: accounts },
    { data: balances }
  ] = await Promise.all([
    supabase.from("family_members").select("id, member_code, full_name, nickname, gender, birth_place, birth_date, death_date, address, phone, email, is_active").is("deleted_at", null).order("full_name"),
    supabase.from("payments").select("member_id, period_id, amount_due, amount_paid, status, paid_at, payment_method").is("voided_at", null),
    supabase.from("payment_periods").select("id, period_name"),
    supabase.from("cash_transactions").select("transaction_date, transaction_type, category, description, amount, account_id, destination_account_id, member_id, voided_at, void_reason").order("transaction_date"),
    supabase.from("cash_accounts").select("id, account_name, account_type"),
    supabase.from("cash_account_balances").select("account_name, account_type, opening_balance, current_balance")
  ]);

  if (membersError || paymentsError || transactionsError) {
    return new Response("Gagal mengambil data laporan", { status: 500 });
  }

  const memberNames = new Map((members ?? []).map(m => [m.id, m.full_name]));
  const periodNames = new Map((periods ?? []).map(p => [p.id, p.period_name]));
  const accountNames = new Map((accounts ?? []).map(a => [a.id, a.account_name]));

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Buku Keluarga Digital Cucu Parto Rasim";
  workbook.created = new Date();

  const styleHeader = (sheet: ExcelJS.Worksheet) => {
    const row = sheet.getRow(1);
    row.font = { bold: true, color: { argb: "FFFFFFFF" } };
    row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF18345B" } };
    row.alignment = { vertical: "middle" };
    row.height = 22;
    sheet.views = [{ state: "frozen", ySplit: 1 }];
    sheet.autoFilter = { from: "A1", to: { row: 1, column: sheet.columnCount } };
    sheet.columns.forEach(column => { column.width = Math.min(34, Math.max(14, Number(column.header?.toString().length ?? 12) + 4)); });
  };

  const membersSheet = workbook.addWorksheet("Anggota");
  membersSheet.addRow(["Kode Anggota","Nama Lengkap","Nama Panggilan","Jenis Kelamin","Tempat Lahir","Tanggal Lahir","Tanggal Wafat","Alamat","Telepon","Email","Aktif"]);
  for (const m of members ?? []) membersSheet.addRow([m.member_code,m.full_name,m.nickname,m.gender,m.birth_place,m.birth_date,m.death_date,m.address,m.phone,m.email,m.is_active ? "Ya" : "Tidak"]);
  styleHeader(membersSheet);

  const paymentSheet = workbook.addWorksheet("Pembayaran");
  paymentSheet.addRow(["Anggota","Periode","Tagihan","Dibayar","Sisa","Status","Tanggal Lunas","Metode"]);
  for (const p of payments ?? []) paymentSheet.addRow([memberNames.get(p.member_id) ?? "",periodNames.get(p.period_id) ?? "",Number(p.amount_due),Number(p.amount_paid),Math.max(0,Number(p.amount_due)-Number(p.amount_paid)),p.status,p.paid_at,p.payment_method]);
  styleHeader(paymentSheet);
  ["C","D","E"].forEach(col => { paymentSheet.getColumn(col).numFmt = '"Rp" #,##0'; });

  const cashSheet = workbook.addWorksheet("Buku Kas");
  cashSheet.addRow(["Tanggal","Jenis","Kategori","Uraian","Nominal","Akun Sumber","Akun Tujuan","Anggota","Status","Alasan Batal"]);
  for (const t of transactions ?? []) cashSheet.addRow([t.transaction_date,t.transaction_type,t.category,t.description,Number(t.amount),accountNames.get(t.account_id) ?? "",t.destination_account_id ? accountNames.get(t.destination_account_id) ?? "" : "",t.member_id ? memberNames.get(t.member_id) ?? "" : "",t.voided_at ? "Dibatalkan" : "Valid",t.void_reason]);
  styleHeader(cashSheet);
  cashSheet.getColumn(5).numFmt = '"Rp" #,##0';

  const balanceSheet = workbook.addWorksheet("Saldo Akun");
  balanceSheet.addRow(["Akun","Jenis","Saldo Awal","Saldo Saat Ini"]);
  for (const a of balances ?? []) balanceSheet.addRow([a.account_name,a.account_type,Number(a.opening_balance),Number(a.current_balance)]);
  styleHeader(balanceSheet);
  ["C","D"].forEach(col => { balanceSheet.getColumn(col).numFmt = '"Rp" #,##0'; });

  const buffer = await workbook.xlsx.writeBuffer();
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="laporan-keluarga.xlsx"',
      "Cache-Control": "no-store"
    }
  });
}
