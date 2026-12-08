import Link from "next/link";
import ConfirmSubmitButton from "@/components/ConfirmSubmitButton";
import { requireSignedIn } from "@/lib/auth";
import { createRelationship, deleteRelationship, createGeneration, updateGeneration } from "./actions";

type PageProps = { searchParams: Promise<{ error?: string; success?: string }> };

const relationLabel: Record<string, string> = {
  parent: "Orang tua → Anak",
  spouse: "Pasangan",
  sibling: "Saudara"
};

export default async function RelationshipsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const { supabase, profile } = await requireSignedIn();
  const isAdmin = profile.role === "admin";

  const [{ data: members, error: membersError }, { data: relationships, error: relationError }, { data: generations, error: generationError }] = await Promise.all([
    supabase.from("family_members").select("id, full_name").is("deleted_at", null).eq("is_active", true).order("full_name"),
    supabase.from("family_relationships").select("id, from_member_id, to_member_id, relationship_type, valid_from, valid_until, notes").order("created_at", { ascending: false }),
    supabase.from("family_generations").select("id, generation_number, label, description").eq("is_active", true).order("generation_number")
  ]);

  const memberNames = new Map((members ?? []).map(member => [member.id, member.full_name]));
  const loadError = membersError || relationError || generationError;

  return (
    <main className="min-h-screen bg-[#f5f7fb] p-4 md:p-8">
      <div className="mx-auto max-w-5xl">
        <Link href="/" className="text-sm font-medium text-[#18345b] hover:underline">← Dashboard</Link>
        <header className="mb-6 mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500">Hubungan antaranggota</p>
            <h1 className="mt-1 text-2xl font-bold text-[#18345b]">Silsilah Keluarga</h1>
            <p className="mt-2 text-sm text-slate-500">Relasi orang tua dicatat dengan arah Orang Tua → Anak. Sistem menolak hubungan orang tua-anak yang membentuk siklus.</p>
          </div>
          <Link href="/foto" className="rounded-lg border border-[#18345b]/20 bg-white px-4 py-2.5 text-sm font-semibold text-[#18345b] hover:bg-slate-50">Foto Anggota</Link>
        </header>

        {params.error ? <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{params.error}</p> : null}
        {params.success ? <p role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{params.success}</p> : null}
        {loadError ? <p role="alert" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">Data belum dapat dimuat. Jalankan migrasi database dan periksa kebijakan RLS.</p> : null}

        {isAdmin ? (
          <>
          <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 font-semibold text-[#18345b]">Kelola Generasi</h2>
            <form action={createGeneration} className="mb-4 grid gap-2 sm:grid-cols-[120px_1fr_1fr_auto]">
              <input name="generation_number" type="number" min="1" max="100" required placeholder="Nomor" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <input name="label" required placeholder="Nama generasi, mis. Generasi 1" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <input name="description" placeholder="Keterangan (opsional)" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <button className="rounded-lg bg-[#18345b] px-3 py-2 text-sm font-semibold text-white">Tambah</button>
            </form>
            <div className="grid gap-2 sm:grid-cols-2">
              {(generations ?? []).map(g => <form key={g.id} action={updateGeneration} className="flex flex-wrap gap-2 rounded-lg bg-slate-50 p-2">
                <input type="hidden" name="id" value={g.id} />
                <input name="generation_number" type="number" min="1" max="100" required defaultValue={g.generation_number} className="w-20 rounded border border-slate-300 px-2 py-1.5 text-sm" />
                <input name="label" required defaultValue={g.label} className="min-w-0 flex-1 rounded border border-slate-300 px-2 py-1.5 text-sm" />
                <input name="description" defaultValue={g.description ?? ""} placeholder="Keterangan" className="min-w-0 flex-1 rounded border border-slate-300 px-2 py-1.5 text-sm" />
                <button className="rounded bg-white px-2 py-1.5 text-xs font-medium text-[#18345b]">Simpan</button>
              </form>)}
            </div>
          </section>
          <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 font-semibold text-[#18345b]">Tambah Hubungan Keluarga</h2>
            <form action={createRelationship} className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm text-slate-600">Anggota pertama
                <select name="from_member_id" required className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm">
                  <option value="">Pilih anggota</option>{(members ?? []).map(m => <option key={m.id} value={m.id}>{m.full_name}</option>)}
                </select>
              </label>
              <label className="text-sm text-slate-600">Anggota kedua
                <select name="to_member_id" required className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm">
                  <option value="">Pilih anggota</option>{(members ?? []).map(m => <option key={m.id} value={m.id}>{m.full_name}</option>)}
                </select>
              </label>
              <label className="text-sm text-slate-600">Jenis hubungan
                <select name="relationship_type" defaultValue="parent" className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm">
                  <option value="parent">Orang tua → Anak</option><option value="spouse">Pasangan</option><option value="sibling">Saudara</option>
                </select>
              </label>
              <label className="text-sm text-slate-600">Tanggal mulai (opsional)
                <input name="valid_from" type="date" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
              </label>
              <label className="text-sm text-slate-600">Tanggal akhir (opsional)
                <input name="valid_until" type="date" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
              </label>
              <input name="notes" placeholder="Catatan (opsional)" className="self-end rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
              <button disabled={(members ?? []).length < 2} className="rounded-lg bg-[#18345b] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40 sm:col-span-2">Simpan Hubungan</button>
            </form>
            <p className="mt-3 text-xs text-slate-400">Untuk hubungan orang tua-anak, pilih orang tua sebagai Anggota pertama dan anak sebagai Anggota kedua.</p>
          </section>
          </>
        ) : <p className="mb-5 rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-blue-800">Pengelolaan hubungan keluarga hanya dapat dilakukan Admin.</p>}

        <section className="space-y-3">
          {(relationships ?? []).map(rel => (
            <article key={rel.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
              <div>
                <p className="font-medium text-[#18345b]">{memberNames.get(rel.from_member_id) ?? "Anggota tidak ditemukan"} <span className="mx-1 text-[#b38b4d]">→</span> {memberNames.get(rel.to_member_id) ?? "Anggota tidak ditemukan"}</p>
                <p className="mt-1 text-xs text-slate-500">{relationLabel[rel.relationship_type] ?? rel.relationship_type}{rel.valid_from ? ` · Mulai ${rel.valid_from}` : ""}{rel.valid_until ? ` · Sampai ${rel.valid_until}` : ""}</p>
                {rel.notes ? <p className="mt-1 text-sm text-slate-500">{rel.notes}</p> : null}
              </div>
              {isAdmin ? <form action={deleteRelationship}><input type="hidden" name="id" value={rel.id} /><ConfirmSubmitButton message="Hapus hubungan keluarga ini?" className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-medium text-rose-700">Hapus relasi</ConfirmSubmitButton></form> : null}
            </article>
          ))}
          {!loadError && (relationships ?? []).length === 0 ? <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">Belum ada hubungan keluarga yang tercatat.</div> : null}
        </section>
      </div>
    </main>
  );
}
