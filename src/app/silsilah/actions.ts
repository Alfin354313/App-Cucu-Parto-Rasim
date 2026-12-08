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
  revalidatePath("/bagan");
  redirect("/silsilah?success=" + encodeURIComponent("Relasi keluarga berhasil ditambahkan."));
}

export async function deleteRelationship(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = get(formData, "id");
  if (!id) redirect("/silsilah?error=" + encodeURIComponent("Relasi tidak ditemukan."));

  const { error } = await supabase.from("family_relationships").delete().eq("id", id);
  if (error) redirect("/silsilah?error=" + encodeURIComponent("Relasi tidak dapat dihapus: " + error.message));
  revalidatePath("/silsilah");
  revalidatePath("/bagan");
  redirect("/silsilah?success=" + encodeURIComponent("Relasi dihapus."));
}
