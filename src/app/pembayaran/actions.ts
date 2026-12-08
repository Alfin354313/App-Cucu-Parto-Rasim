"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";

const get = (formData: FormData, key: string) => {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
};

export async function createPaymentPeriod(formData: FormData) {
  const { supabase } = await requireAdmin();
  const period_name = get(formData, "period_name");
  const starts_on = get(formData, "starts_on");
  const ends_on = get(formData, "ends_on");
  const default_amount = Number(get(formData, "default_amount"));

  if (!period_name || !starts_on || !ends_on || !Number.isFinite(default_amount) || default_amount < 0 || ends_on < starts_on) {
    redirect("/pembayaran?error=" + encodeURIComponent("Periksa nama periode, tanggal, dan nominal tagihan."));
  }
  const { error } = await supabase.from("payment_periods").insert({
    period_name, starts_on, ends_on, default_amount, is_active: true
  });
  if (error) redirect("/pembayaran?error=" + encodeURIComponent("Periode gagal dibuat: " + error.message));
  revalidatePath("/pembayaran");
  revalidatePath("/", "layout");
  redirect("/pembayaran?success=" + encodeURIComponent("Periode iuran berhasil dibuat."));
}

export async function recordFamilyPayment(formData: FormData) {
  const { supabase } = await requireAdmin();
  const memberId = get(formData, "member_id");
  const periodId = get(formData, "period_id");
  const accountId = get(formData, "account_id");
  const amount = Number(get(formData, "amount"));
  const paymentDate = get(formData, "payment_date") || new Date().toISOString().slice(0, 10);
  const paymentMethod = get(formData, "payment_method") || "Tunai";
  const description = get(formData, "description") || "Pembayaran iuran keluarga";
  const rawProof = formData.get("proof");
  const proof = rawProof instanceof File && rawProof.size > 0 ? rawProof : null;
  const proofTypes: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "application/pdf": "pdf"
  };

  if (!memberId || !periodId || !accountId || !Number.isFinite(amount) || amount <= 0) {
    redirect("/pembayaran?error=" + encodeURIComponent("Pilih anggota, periode, akun kas, dan nominal pembayaran yang valid."));
  }
  if (proof && (!proofTypes[proof.type] || proof.size > 10 * 1024 * 1024)) {
    redirect("/pembayaran?error=" + encodeURIComponent("Bukti harus berupa JPG, PNG, WebP, atau PDF maksimal 10 MB."));
  }

  let proofPath: string | null = null;
  if (proof) {
    proofPath = `payment-proofs/${memberId}/${periodId}/${crypto.randomUUID()}.${proofTypes[proof.type]}`;
    const { error: uploadError } = await supabase.storage.from("family-documents").upload(proofPath, proof, {
      contentType: proof.type,
      upsert: false
    });
    if (uploadError) redirect("/pembayaran?error=" + encodeURIComponent("Bukti pembayaran gagal diunggah: " + uploadError.message));
  }

  const { error } = await supabase.rpc("admin_record_family_payment", {
    p_member_id: memberId,
    p_period_id: periodId,
    p_amount: amount,
    p_account_id: accountId,
    p_payment_date: paymentDate,
    p_payment_method: paymentMethod,
    p_description: description,
    p_proof_storage_path: proofPath
  });
  if (error) {
    if (proofPath) await supabase.storage.from("family-documents").remove([proofPath]);
    redirect("/pembayaran?error=" + encodeURIComponent("Pembayaran gagal dicatat: " + error.message));
  }
  revalidatePath("/pembayaran");
  revalidatePath("/", "layout");
  revalidatePath("/kas");
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/", "layout");
  redirect("/pembayaran?success=" + encodeURIComponent("Pembayaran berhasil dicatat dan otomatis masuk ke buku kas."));
}
