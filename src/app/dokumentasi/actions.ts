"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";

const allowed: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
  "video/mp4": "mp4"
};

export async function uploadFamilyDocument(formData: FormData) {
  const { supabase, user } = await requireAdmin();
  const title = String(formData.get("title") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const rawFile = formData.get("file");
  const file = rawFile instanceof File && rawFile.size > 0 ? rawFile : null;

  if (!title || !category || !file || !allowed[file.type] || file.size > 10 * 1024 * 1024) {
    redirect("/dokumentasi?error=" + encodeURIComponent("Lengkapi judul/kategori dan pilih JPEG, PNG, WebP, PDF, atau MP4 maksimal 10 MB."));
  }

  const path = `documents/${crypto.randomUUID()}.${allowed[file.type]}`;
  const { error: uploadError } = await supabase.storage.from("family-documents").upload(path, file, {
    contentType: file.type,
    upsert: false
  });
  if (uploadError) redirect("/dokumentasi?error=" + encodeURIComponent("File gagal diunggah: " + uploadError.message));

  const { error: insertError } = await supabase.from("family_documents").insert({
    title,
    category,
    description: description || null,
    file_name: file.name,
    mime_type: file.type,
    file_size_bytes: file.size,
    storage_path: path,
    uploaded_by: user.id,
    uploaded_at: new Date().toISOString()
  });
  if (insertError) {
    await supabase.storage.from("family-documents").remove([path]);
    redirect("/dokumentasi?error=" + encodeURIComponent("Metadata dokumen gagal disimpan: " + insertError.message));
  }

  revalidatePath("/dokumentasi");
  revalidatePath("/", "layout");
  redirect("/dokumentasi?success=" + encodeURIComponent("Dokumentasi berhasil diunggah."));
}

export async function archiveFamilyDocument(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(formData.get("id") ?? "").trim();
  if (!id) redirect("/dokumentasi?error=" + encodeURIComponent("ID dokumentasi tidak ditemukan."));
  const { error } = await supabase.from("family_documents")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .is("deleted_at", null);
  if (error) redirect("/dokumentasi?error=" + encodeURIComponent("Dokumentasi gagal diarsipkan: " + error.message));
  revalidatePath("/dokumentasi");
  revalidatePath("/", "layout");
  redirect("/dokumentasi?success=" + encodeURIComponent("Dokumentasi berhasil diarsipkan. File tetap tersimpan di Storage."));
}
