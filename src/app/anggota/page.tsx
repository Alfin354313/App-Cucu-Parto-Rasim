import Link from "next/link";
import ConfirmSubmitButton from "@/components/ConfirmSubmitButton";
import { requireSignedIn } from "@/lib/auth";
import { createMember, updateMember, archiveMember, importMembers } from "./actions";

type PageProps = { searchParams: Promise<{ q?: string; error?: string; success?: string }> };

export default async function MembersPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const { supabase, profile } = await requireSignedIn();
  const isAdmin = profile.role === "admin";
  const { data: generations } = await supabase.from("family_generations").select("id, label, generation_number").eq("is_active", true).order("generation_number");
  const generationLabels = new Map((generations ?? []).map(g => [g.id, g.label]));

  let query = supabase
    .from("family_members")
    .select("id, member_code, full_name, nickname, gender, birth_place, birth_date, death_date, phone, email, address, notes, generation_id, is_active, created_at")
    .is("deleted_at", null)
    .order("full_name", { ascending: true });

  if (params.q?.trim()) query = query.ilike("full_name", `%${params.q.trim()}%`);
  const { data: members, error } = await query;

  return (
    <main className="min-h-screen bg-[#f5f7fb] p-4 md:p-8">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="text-sm font-medium text-[#18345b] hover:underline">← Dashboard</Link>
        <header className="mb-6 mt-4 flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-sm text-slate-500">Direktori keluarga</p><h1 className="mt-1 text-2xl font-bold text-[#18345b]">Data Anggota</h1></div>
          <span className="rounded-full bg-white px-3 py-2 text-xs text-slate-600">{members?.length ?? 0} anggota tampil</span>
        </header>

        {params.error ? <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{params.error}</p> : null}
        {params.success ? <p role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{params.success}</p> : null}
        {error ? <p role="alert" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">Data belum dapat dimuat. Pastikan migrasi Supabase sudah dijalankan.</p> : null}

        <form className="mb-6 flex gap-2" method="get">
          <input name="q" defaultValue={params.q} placeholder="Cari nama anggota..." className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-[#18345b]" />
          <button className="rounded-xl bg-[#18345b] px-5 py-3 text-sm font-semibold text-white">Cari</button>
        </form>

        {isAdmin ? (
          <>
          <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 font-semibold text-[#18345b]">Tambah Anggota</h2>
            <form action={createMember} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <input name="full_name" required minLength={2} maxLength={160} placeholder="Nama lengkap *" className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
              <input name="nickname" placeholder="Nama panggilan" className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
              <select name="gender" defaultValue="unknown" className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"><option value="unknown">Jenis kelamin belum diketahui</option><option value="male">Laki-laki</option><option value="female">Perempuan</option><option value="other">Lainnya</option></select>
              <input name="birth_place" placeholder="Tempat lahir" className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
              <input name="birth_date" type="date" aria-label="Tanggal lahir" className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
              <input name="death_date" type="date" aria-label="Tanggal wafat (opsional)" className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
              <input name="phone" placeholder="Nomor telepon" className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
              <input name="email" type="email" placeholder="Email (opsional)" className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
              <input name="address" placeholder="Alamat" className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm lg:col-span-2" />
              <select name="generation_id" defaultValue="" className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"><option value="">Generasi belum ditentukan</option>{(generations ?? []).map(g => <option key={g.id} value={g.id}>{g.label}</option>)}</select>
              <textarea name="notes" placeholder="Catatan" rows={2} className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm sm:col-span-2 lg:col-span-3" />
              <button className="rounded-lg bg-[#18345b] px-4 py-2.5 text-sm font-semibold text-white sm:col-span-2 lg:col-span-3">Simpan Anggota</button>
            </form>
          </section>
          <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-2 font-semibold text-[#18345b]">Impor Anggota dari Excel / CSV</h2>
            <p className="mb-3 text-xs leading-5 text-slate-500">Gunakan header kolom: Nama Lengkap (wajib), Nama Panggilan, Jenis Kelamin, Tempat Lahir, Tanggal Lahir, Tanggal Wafat, Alamat, Telepon, Email, Catatan, Kode Anggota, Generasi (nomor atau nama). Maksimal 1.000 baris dan 5 MB.</p>
            <form action={importMembers} className="flex flex-wrap items-center gap-3">
              <input name="file" type="file" accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" required className="min-w-0 flex-1 text-sm" />
              <button className="rounded-lg border border-[#18345b]/20 px-4 py-2.5 text-sm font-semibold text-[#18345b]">Impor Data</button>
            </form>
          </section>
          </>
        ) : <p className="mb-5 rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-blue-800">Perubahan data anggota hanya dapat dilakukan Admin.</p>}

        <section className="space-y-3">
          {(members ?? []).map(member => (
            <article key={member.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-[#18345b]">{member.full_name}</h2>
                  <p className="mt-1 text-xs text-slate-500">{member.nickname ? `Panggilan: ${member.nickname} · ` : ""}{member.gender === "male" ? "Laki-laki" : member.gender === "female" ? "Perempuan" : "Belum diketahui"}</p>
                  <p className="mt-1 text-xs text-slate-400">{member.generation_id ? generationLabels.get(member.generation_id) ?? "Generasi belum diketahui" : "Generasi belum ditentukan"}</p>
                  <div className="mt-3 grid gap-x-6 gap-y-1 text-sm text-slate-600 sm:grid-cols-2">
                    {member.birth_date ? <p>Tanggal lahir: {member.birth_date}</p> : null}
                    {member.death_date ? <p>Tanggal wafat: {member.death_date}</p> : null}
                    {member.birth_place ? <p>Tempat lahir: {member.birth_place}</p> : null}
                    {member.phone ? <p>Telepon: {member.phone}</p> : null}
                    {member.email ? <p>Email: {member.email}</p> : null}
                    {member.address ? <p className="sm:col-span-2">Alamat: {member.address}</p> : null}
                  </div>
                </div>
                {isAdmin ? <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs text-emerald-700">Admin</span> : null}
              </div>
              {isAdmin ? (
                <details className="mt-4 border-t border-slate-100 pt-3">
                  <summary className="cursor-pointer text-sm font-medium text-[#18345b]">Edit / Arsipkan</summary>
                  <form action={updateMember} className="mt-3 grid gap-2 sm:grid-cols-2">
                    <input type="hidden" name="id" value={member.id} />
                    <input name="full_name" required defaultValue={member.full_name} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                    <input name="nickname" defaultValue={member.nickname ?? ""} placeholder="Nama panggilan" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                    <select name="gender" defaultValue={member.gender ?? "unknown"} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"><option value="unknown">Belum diketahui</option><option value="male">Laki-laki</option><option value="female">Perempuan</option><option value="other">Lainnya</option></select>
                    <input name="birth_place" defaultValue={member.birth_place ?? ""} placeholder="Tempat lahir" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                    <input name="birth_date" type="date" defaultValue={member.birth_date ?? ""} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                    <input name="death_date" type="date" defaultValue={member.death_date ?? ""} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                    <input name="phone" defaultValue={member.phone ?? ""} placeholder="Telepon" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                    <input name="email" type="email" defaultValue={member.email ?? ""} placeholder="Email" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                    <input name="address" defaultValue={member.address ?? ""} placeholder="Alamat" className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2" />
                    <select name="generation_id" defaultValue={member.generation_id ?? ""} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm sm:col-span-2"><option value="">Generasi belum ditentukan</option>{(generations ?? []).map(g => <option key={g.id} value={g.id}>{g.label}</option>)}</select>
                    <textarea name="notes" defaultValue={member.notes ?? ""} placeholder="Catatan" rows={2} className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2" />
                    <button className="rounded-lg bg-[#18345b] px-4 py-2 text-sm font-semibold text-white">Simpan Perubahan</button>
                  </form>
                  <form action={archiveMember} className="mt-3">
                    <input type="hidden" name="id" value={member.id} />
                    <ConfirmSubmitButton message="Arsipkan anggota ini? Data dan riwayatnya tetap tersimpan." className="rounded-lg border border-rose-200 px-4 py-2 text-sm font-medium text-rose-700">Arsipkan Anggota</ConfirmSubmitButton>
                  </form>
                </details>
              ) : null}
            </article>
          ))}
          {!error && (members ?? []).length === 0 ? <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">Belum ada data anggota. Admin dapat menambahkan anggota melalui formulir di atas.</div> : null}
        </section>
      </div>
    </main>
  );
}
