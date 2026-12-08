"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSignedIn } from "@/lib/auth";

export async function changePassword(formData: FormData) {
  const { supabase } = await requireSignedIn();
  const password = String(formData.get("password") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");
  if (password.length < 12) {
    redirect("/pengaturan?error=" + encodeURIComponent("Password baru minimal 12 karakter."));
  }
  if (password !== confirmation) {
    redirect("/pengaturan?error=" + encodeURIComponent("Konfirmasi password tidak sama."));
  }
  const { error } = await supabase.auth.updateUser({ password });
  if (error) redirect("/pengaturan?error=" + encodeURIComponent("Password gagal diperbarui: " + error.message));
  revalidatePath("/pengaturan");
  revalidatePath("/", "layout");
  redirect("/pengaturan?success=" + encodeURIComponent("Password berhasil diperbarui."));
}
