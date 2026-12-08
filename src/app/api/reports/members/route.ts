import { csvResponse, getReportClient } from "../helpers";

export async function GET() {
  const context = await getReportClient();
  if (!context) return new Response("Unauthorized", { status: 401 });
  const { data, error } = await context.supabase.from("family_members")
    .select("member_code, full_name, nickname, gender, birth_place, birth_date, death_date, address, phone, email, is_active")
    .is("deleted_at", null).order("full_name");
  if (error) return new Response("Gagal mengambil data anggota", { status: 500 });
  const rows = [
    ["Kode Anggota","Nama Lengkap","Nama Panggilan","Jenis Kelamin","Tempat Lahir","Tanggal Lahir","Tanggal Wafat","Alamat","Telepon","Email","Aktif"],
    ...(data ?? []).map(m => [m.member_code,m.full_name,m.nickname,m.gender,m.birth_place,m.birth_date,m.death_date,m.address,m.phone,m.email,m.is_active ? "Ya" : "Tidak"])
  ];
  return csvResponse("laporan-anggota.csv", rows);
}
