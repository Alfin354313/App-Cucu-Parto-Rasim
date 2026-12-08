"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";

const get = (formData: FormData, key: string) => {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
};

export async function createRelationship(formData: FormData) {
  const { supabase } = await requireAdmin();
  const from_member_id = get(formData, "from_member_id");
  const to_member_id = get(formData, "to_member_id");
  const relationship_type = get(formData, "relationship_type");

  if (!from_member_id || !to_member_id || from_member_id === to_member_id ||
      !["parent", "spouse", "sibling"].includes(relationship_type)) {
    redirect("/silsilah?error=" + encodeURIComponent("Pilih dua anggota berbeda dan jenis hubungan yang valid."));
  }

  const { error } = await supabase.from("family_relationships").insert({
    from_member_id,
    to_member_id,
    relationship_type,
    valid_from: get(formData, "valid_from") || null,
    valid_until: get(formData, "valid_until") || null,
    notes: get(formData, "notes") || null
  });

  if (error) redirect("/silsilah?error=" + encodeURIComponent("Relasi tidak dapat disimpan: " + error.message));
  revalidatePath("/silsilah");
  revalidatePath("/", "layout");
  revalidatePath("/bagan");
  revalidatePath("/", "layout");
  redirect("/silsilah?success=" + encodeURIComponent("Relasi keluarga berhasil ditambahkan."));
}

export async function deleteRelationship(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = get(formData, "id");
  if (!id) redirect("/silsilah?error=" + encodeURIComponent("Relasi tidak ditemukan."));

  const { error } = await supabase.from("family_relationships").delete().eq("id", id);
  if (error) redirect("/silsilah?error=" + encodeURIComponent("Relasi tidak dapat dihapus: " + error.message));
  revalidatePath("/silsilah");
  revalidatePath("/", "layout");
  revalidatePath("/bagan");
  revalidatePath("/", "layout");
  redirect("/silsilah?success=" + encodeURIComponent("Relasi dihapus."));
}

export async function createGeneration(formData: FormData) {
  const { supabase } = await requireAdmin();
  const label = get(formData, "label");
  const generation_number = Number(get(formData, "generation_number"));
  const description = get(formData, "description");
  if (!label || !Number.isInteger(generation_number) || generation_number < 1 || generation_number > 100) {
    redirect("/silsilah?error=" + encodeURIComponent("Nomor generasi (1–100) dan nama generasi wajib diisi."));
  }
  const { error } = await supabase.from("family_generations").insert({ label, generation_number, description: description || null });
  if (error) redirect("/silsilah?error=" + encodeURIComponent("Generasi gagal ditambahkan: " + error.message));
  revalidatePath("/silsilah");
  revalidatePath("/", "layout");
  revalidatePath("/anggota");
  revalidatePath("/", "layout");
  revalidatePath("/bagan");
  revalidatePath("/", "layout");
  redirect("/silsilah?success=" + encodeURIComponent("Generasi berhasil ditambahkan."));
}

export async function updateGeneration(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = get(formData, "id");
  const label = get(formData, "label");
  const generation_number = Number(get(formData, "generation_number"));
  const description = get(formData, "description");
  if (!id || !label || !Number.isInteger(generation_number) || generation_number < 1 || generation_number > 100) {
    redirect("/silsilah?error=" + encodeURIComponent("Data generasi tidak valid."));
  }
  const { error } = await supabase.from("family_generations").update({
    label, generation_number, description: description || null, updated_at: new Date().toISOString()
  }).eq("id", id);
  if (error) redirect("/silsilah?error=" + encodeURIComponent("Generasi gagal diperbarui: " + error.message));
  revalidatePath("/silsilah");
  revalidatePath("/", "layout");
  revalidatePath("/anggota");
  revalidatePath("/", "layout");
  revalidatePath("/bagan");
  revalidatePath("/", "layout");
  redirect("/silsilah?success=" + encodeURIComponent("Generasi berhasil diperbarui."));
}
