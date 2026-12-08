"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";

const get = (formData: FormData, key: string) => {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
};

function eventPayload(formData: FormData) {
  const title = get(formData, "title");
  const event_category = get(formData, "event_category");
  if (title.length < 2 || title.length > 180 || !event_category) {
    redirect("/kegiatan?error=" + encodeURIComponent("Judul dan kategori kegiatan wajib diisi."));
  }
  return {
    title,
    event_category,
    description: get(formData, "description") || null,
    event_date: get(formData, "event_date") || null,
    location: get(formData, "location") || null
  };
}

export async function createEvent(formData: FormData) {
  const { supabase, user } = await requireAdmin();
  const payload = eventPayload(formData);
  const { error } = await supabase.from("family_events").insert({ ...payload, created_by: user.id });
  if (error) redirect("/kegiatan?error=" + encodeURIComponent("Kegiatan gagal disimpan: " + error.message));
  revalidatePath("/kegiatan");
  revalidatePath("/", "layout");
  redirect("/kegiatan?success=" + encodeURIComponent("Kegiatan keluarga berhasil ditambahkan."));
}

export async function updateEvent(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = get(formData, "id");
  if (!id) redirect("/kegiatan?error=" + encodeURIComponent("ID kegiatan tidak ditemukan."));
  const payload = eventPayload(formData);
  const { error } = await supabase.from("family_events").update({ ...payload, updated_at: new Date().toISOString() }).eq("id", id).is("deleted_at", null);
  if (error) redirect("/kegiatan?error=" + encodeURIComponent("Kegiatan gagal diperbarui: " + error.message));
  revalidatePath("/kegiatan");
  revalidatePath("/", "layout");
  redirect("/kegiatan?success=" + encodeURIComponent("Kegiatan berhasil diperbarui."));
}

export async function archiveEvent(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = get(formData, "id");
  if (!id) redirect("/kegiatan?error=" + encodeURIComponent("ID kegiatan tidak ditemukan."));
  const { error } = await supabase.from("family_events").update({ deleted_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", id).is("deleted_at", null);
  if (error) redirect("/kegiatan?error=" + encodeURIComponent("Kegiatan gagal diarsipkan: " + error.message));
  revalidatePath("/kegiatan");
  revalidatePath("/", "layout");
  redirect("/kegiatan?success=" + encodeURIComponent("Kegiatan berhasil diarsipkan."));
}
