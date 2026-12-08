"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requireSignedIn } from "@/lib/auth";

const allowedTypes: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp"
};

function fileFrom(formData: FormData): File | null {
  const value = formData.get("photo");
  return value instanceof File && value.size > 0 ? value : null;
}

function validImage(file: File | null): file is File {
  return Boolean(file && allowedTypes[file.type] && file.size <= 5 * 1024 * 1024);
}

export async function issueMemberPhotoCode(memberId: string) {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.rpc("admin_issue_member_photo_code", { p_member_id: memberId });
  if (error || typeof data !== "string") throw new Error(error?.message ?? "Kode verifikasi gagal dibuat.");
  return data;
}

export async function redeemMemberPhotoCode(formData: FormData) {
  const { supabase, profile } = await requireSignedIn();
  const memberId = String(formData.get("member_id") ?? "");
  const code = String(formData.get("code") ?? "").trim();
  if (profile.role !== "family_member") redirect("/foto?error=" + encodeURIComponent("Gunakan akun Anggota Keluarga untuk verifikasi foto."));
  if (!memberId || !code) redirect("/foto?error=" + encodeURIComponent("Pilih anggota dan masukkan kode verifikasi."));

  const { data, error } = await supabase.rpc("redeem_member_photo_code", {
    p_member_id: memberId,
    p_code: code
  });
  if (error || data !== true) redirect("/foto?error=" + encodeURIComponent("Kode salah, sudah dipakai, atau kedaluwarsa."));
  redirect("/foto?verified=1&member=" + encodeURIComponent(memberId));
}

export async function uploadVerifiedMemberPhoto(formData: FormData) {
  const { supabase, profile } = await requireSignedIn();
  const memberId = String(formData.get("member_id") ?? "");
  const file = fileFrom(formData);
  if (profile.role !== "family_member") redirect("/foto?error=" + encodeURIComponent("Akun Anggota Keluarga diperlukan."));
  if (!memberId || !validImage(file)) {
    redirect("/foto?error=" + encodeURIComponent("Pilih foto JPEG, PNG, atau WebP maksimal 5 MB."));
  }

  const extension = allowedTypes[file.type];
  const path = `member-photos/${memberId}/${crypto.randomUUID()}.${extension}`;
  const { error: uploadError } = await supabase.storage.from("family-documents").upload(path, file, {
    contentType: file.type,
    upsert: false
  });
  if (uploadError) redirect("/foto?error=" + encodeURIComponent("Upload foto gagal: " + uploadError.message));

  const { error: confirmError } = await supabase.rpc("confirm_my_member_photo", {
    p_member_id: memberId,
    p_object_path: path
  });
  if (confirmError) {
    await supabase.storage.from("family-documents").remove([path]);
    redirect("/foto?error=" + encodeURIComponent("Verifikasi penyimpanan foto gagal: " + confirmError.message));
  }

  revalidatePath("/foto");
  revalidatePath("/", "layout");
  revalidatePath("/anggota");
  revalidatePath("/", "layout");
  redirect("/foto?success=" + encodeURIComponent("Foto profil berhasil diperbarui."));
}

export async function adminUploadMemberPhoto(formData: FormData) {
  const { supabase } = await requireAdmin();
  const memberId = String(formData.get("member_id") ?? "");
  const file = fileFrom(formData);
  if (!memberId || !validImage(file)) {
    redirect("/foto?error=" + encodeURIComponent("Pilih foto JPEG, PNG, atau WebP maksimal 5 MB."));
  }

  const extension = allowedTypes[file.type];
  const path = `member-photos/${memberId}/admin-${crypto.randomUUID()}.${extension}`;
  const { error: uploadError } = await supabase.storage.from("family-documents").upload(path, file, {
    contentType: file.type,
    upsert: false
  });
  if (uploadError) redirect("/foto?error=" + encodeURIComponent("Upload foto gagal: " + uploadError.message));

  const { error: updateError } = await supabase.from("family_members")
    .update({ photo_storage_path: path, updated_at: new Date().toISOString() })
    .eq("id", memberId)
    .is("deleted_at", null);
  if (updateError) {
    await supabase.storage.from("family-documents").remove([path]);
    redirect("/foto?error=" + encodeURIComponent("Foto tidak dapat disimpan: " + updateError.message));
  }

  revalidatePath("/foto");
  revalidatePath("/", "layout");
  revalidatePath("/anggota");
  revalidatePath("/", "layout");
  redirect("/foto?success=" + encodeURIComponent("Foto anggota berhasil diperbarui oleh Admin."));
}
