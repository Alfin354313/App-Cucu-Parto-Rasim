"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";

const get = (formData: FormData, key: string) => {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
};

export async function createCashAccount(formData: FormData) {
  const { supabase } = await requireAdmin();
  const account_name = get(formData, "account_name");
  const account_type = get(formData, "account_type");
  const opening_balance = Number(get(formData, "opening_balance") || "0");

  if (!account_name || !["cash", "bank", "other"].includes(account_type) || !Number.isFinite(opening_balance)) {
    redirect("/kas?error=" + encodeURIComponent("Periksa nama, jenis akun, dan saldo awal."));
  }

  const { error } = await supabase.from("cash_accounts").insert({
    account_name, account_type, opening_balance, is_active: true
  });
  if (error) redirect("/kas?error=" + encodeURIComponent("Akun kas gagal dibuat: " + error.message));
  revalidatePath("/kas");
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/", "layout");
  redirect("/kas?success=" + encodeURIComponent("Akun kas/bank berhasil ditambahkan."));
}

export async function createCashTransaction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const transactionType = get(formData, "transaction_type");
  const amount = Number(get(formData, "amount"));
  const accountId = get(formData, "account_id");
  const destinationId = get(formData, "destination_account_id") || null;
  const category = get(formData, "category");
  const description = get(formData, "description");
  const memberId = get(formData, "member_id") || null;
  const date = get(formData, "transaction_date");

  if (!["income", "expense", "transfer"].includes(transactionType) || !Number.isFinite(amount) || amount <= 0 || !accountId || !category || !description) {
    redirect("/kas?error=" + encodeURIComponent("Periksa jenis, nominal, akun, kategori, dan uraian transaksi."));
  }

  const { error } = await supabase.rpc("admin_create_cash_transaction", {
    p_transaction_type: transactionType,
    p_transaction_date: date || new Date().toISOString().slice(0, 10),
    p_category: category,
    p_description: description,
    p_amount: amount,
    p_account_id: accountId,
    p_destination_account_id: destinationId,
    p_member_id: transactionType === "transfer" ? null : memberId
  });
  if (error) redirect("/kas?error=" + encodeURIComponent("Transaksi gagal disimpan: " + error.message));
  revalidatePath("/kas");
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/", "layout");
  redirect("/kas?success=" + encodeURIComponent("Transaksi kas berhasil dicatat."));
}

export async function voidCashTransaction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = get(formData, "id");
  const reason = get(formData, "reason");
  if (!id || reason.length < 5) redirect("/kas?error=" + encodeURIComponent("ID transaksi dan alasan pembatalan minimal 5 karakter wajib diisi."));

  const { error } = await supabase.rpc("admin_void_cash_transaction", {
    p_transaction_id: id,
    p_reason: reason
  });
  if (error) redirect("/kas?error=" + encodeURIComponent("Transaksi tidak dapat dibatalkan: " + error.message));
  revalidatePath("/kas");
  revalidatePath("/", "layout");
  revalidatePath("/pembayaran");
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/", "layout");
  redirect("/kas?success=" + encodeURIComponent("Transaksi dibatalkan dan saldo dihitung ulang."));
}

export async function updateCashAccount(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = get(formData, "id");
  const account_name = get(formData, "account_name");
  const account_type = get(formData, "account_type");
  const opening_balance = Number(get(formData, "opening_balance"));
  if (!id || !account_name || !["cash", "bank", "other"].includes(account_type) || !Number.isFinite(opening_balance)) {
    redirect("/kas?error=" + encodeURIComponent("Data akun tidak valid."));
  }
  const { data: existing } = await supabase.from("cash_accounts").select("opening_balance").eq("id", id).maybeSingle();
  if (existing && Number(existing.opening_balance) !== opening_balance) {
    const { data: linked } = await supabase.from("cash_transactions").select("id").or(`account_id.eq.${id},destination_account_id.eq.${id}`).limit(1);
    if (linked?.length) redirect("/kas?error=" + encodeURIComponent("Saldo awal tidak dapat diubah setelah akun memiliki transaksi. Catat koreksi sebagai transaksi penyesuaian."));
  }
  const { error } = await supabase.from("cash_accounts").update({
    account_name, account_type, opening_balance
  }).eq("id", id);
  if (error) redirect("/kas?error=" + encodeURIComponent("Akun gagal diperbarui: " + error.message));
  revalidatePath("/kas");
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/", "layout");
  redirect("/kas?success=" + encodeURIComponent("Akun kas/bank berhasil diperbarui."));
}

export async function deactivateCashAccount(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = get(formData, "id");
  if (!id) redirect("/kas?error=" + encodeURIComponent("ID akun tidak ditemukan."));
  const { error } = await supabase.from("cash_accounts").update({ is_active: false }).eq("id", id);
  if (error) redirect("/kas?error=" + encodeURIComponent("Akun gagal dinonaktifkan: " + error.message));
  revalidatePath("/kas");
  revalidatePath("/", "layout");
  revalidatePath("/pembayaran");
  revalidatePath("/", "layout");
  redirect("/kas?success=" + encodeURIComponent("Akun kas/bank dinonaktifkan."));
}
