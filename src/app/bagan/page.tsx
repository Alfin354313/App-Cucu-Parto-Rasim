import Link from "next/link";
import { requireSignedIn } from "@/lib/auth";
import FamilyTreeCanvas from "./FamilyTreeCanvas";

export default async function FamilyTreePage() {
  const { supabase } = await requireSignedIn();
  const [{ data: members, error: membersError }, { data: generations, error: generationsError }, { data: relationships, error: relationshipsError }] = await Promise.all([
    supabase.from("family_members").select("id, full_name, nickname, generation_id").is("deleted_at", null).eq("is_active", true),
    supabase.from("family_generations").select("id, generation_number, label").eq("is_active", true).order("generation_number"),
    supabase.from("family_relationships").select("id, from_member_id, to_member_id, relationship_type")
  ]);

  const generationMap = new Map((generations ?? []).map(g => [g.id, g]));
  const enriched = (members ?? []).map(member => ({
    ...member,
    generation_number: member.generation_id ? generationMap.get(member.generation_id)?.generation_number ?? null : null,
    generation_label: member.generation_id ? generationMap.get(member.generation_id)?.label ?? null : null
  }));
  const error = membersError || generationsError || relationshipsError;

  return (
    <main className="min-h-screen bg-[#f5f7fb] p-4 md:p-8">
      <div className="mx-auto max-w-7xl">
        <Link href="/silsilah" className="text-sm font-medium text-[#18345b] hover:underline">← Silsilah Keluarga</Link>
        <header className="mb-6 mt-4">
          <p className="text-sm text-slate-500">Peta hubungan keluarga</p>
          <h1 className="mt-1 text-2xl font-bold text-[#18345b]">Bagan Silsilah</h1>
          <p className="mt-2 text-sm text-slate-500">Telusuri anggota per generasi, cari nama, dan jelajahi relasi orang tua, pasangan, anak, serta saudara.</p>
        </header>
        {error ? <p role="alert" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">Data bagan belum dapat dimuat. Pastikan migrasi Supabase sudah dijalankan.</p> : null}
        {!error ? <FamilyTreeCanvas members={enriched} relationships={relationships ?? []} /> : null}
      </div>
    </main>
  );
}
