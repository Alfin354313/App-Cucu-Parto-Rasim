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

  if (!memberId || !periodId || !accountId || !Number.isFinite(amount) || amount <= 0) {
    redirect("/pembayaran?error=" + encodeURIComponent("Pilih anggota, periode, akun kas, dan nominal pembayaran yang valid."));
  }

  const { error } = await supabase.rpc("admin_record_family_payment", {
    p_member_id: memberId,
    p_period_id: periodId,
    p_amount: amount,
    p_account_id: accountId,
    p_payment_date: paymentDate,
    p_payment_method: paymentMethod,
    p_description: description
  });
  if (error) redirect("/pembayaran?error=" + encodeURIComponent("Pembayaran gagal dicatat: " + error.message));
  revalidatePath("/pembayaran");
  revalidatePath("/kas");
  revalidatePath("/");
  redirect("/pembayaran?success=" + encodeURIComponent("Pembayaran berhasil dicatat dan otomatis masuk ke buku kas."));
}
