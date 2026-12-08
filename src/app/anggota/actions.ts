"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";

function value(formData: FormData, key: string) {
  const raw = formData.get(key);
  return typeof raw === "string" ? raw.trim() : "";
}

export async function createMember(formData: FormData) {
  const { supabase } = await requireAdmin();
  const full_name = value(formData, "full_name");
  if (full_name.length < 2 || full_name.length > 160) {
    redirect("/anggota?error=" + encodeURIComponent("Nama anggota wajib diisi (2–160 karakter)."));
  }

  const { error } = await supabase.from("family_members").insert({
    full_name,
    nickname: value(formData, "nickname") || null,
    gender: value(formData, "gender") || "unknown",
    birth_place: value(formData, "birth_place") || null,
    birth_date: value(formData, "birth_date") || null,
    phone: value(formData, "phone") || null,
    email: value(formData, "email") || null,
    address: value(formData, "address") || null,
    notes: value(formData, "notes") || null,
    is_active: true
  });

  if (error) redirect("/anggota?error=" + encodeURIComponent("Gagal menyimpan anggota: " + error.message));
  revalidatePath("/anggota");
  revalidatePath("/");
  redirect("/anggota?success=" + encodeURIComponent("Anggota berhasil ditambahkan."));
}

export async function updateMember(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = value(formData, "id");
  const full_name = value(formData, "full_name");
  if (!id || full_name.length < 2 || full_name.length > 160) {
    redirect("/anggota?error=" + encodeURIComponent("Data anggota tidak valid."));
  }

  const { error } = await supabase.from("family_members").update({
    full_name,
    nickname: value(formData, "nickname") || null,
    gender: value(formData, "gender") || "unknown",
    birth_place: value(formData, "birth_place") || null,
    birth_date: value(formData, "birth_date") || null,
    phone: value(formData, "phone") || null,
    email: value(formData, "email") || null,
    address: value(formData, "address") || null,
    notes: value(formData, "notes") || null,
    updated_at: new Date().toISOString()
  }).eq("id", id).is("deleted_at", null);

  if (error) redirect("/anggota?error=" + encodeURIComponent("Gagal memperbarui anggota: " + error.message));
  revalidatePath("/anggota");
  revalidatePath("/");
  redirect("/anggota?success=" + encodeURIComponent("Data anggota diperbarui."));
}

export async function archiveMember(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = value(formData, "id");
  if (!id) redirect("/anggota?error=" + encodeURIComponent("ID anggota tidak ditemukan."));

  const { error } = await supabase.from("family_members").update({
    is_active: false,
    deleted_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }).eq("id", id).is("deleted_at", null);

  if (error) redirect("/anggota?error=" + encodeURIComponent("Gagal mengarsipkan anggota: " + error.message));
  revalidatePath("/anggota");
  revalidatePath("/");
  redirect("/anggota?success=" + encodeURIComponent("Anggota berhasil diarsipkan."));
}
