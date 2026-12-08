"use server";

import ExcelJS from "exceljs";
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
    death_date: value(formData, "death_date") || null,
    phone: value(formData, "phone") || null,
    email: value(formData, "email") || null,
    address: value(formData, "address") || null,
    notes: value(formData, "notes") || null,
    generation_id: value(formData, "generation_id") || null,
    is_active: true
  });

  if (error) redirect("/anggota?error=" + encodeURIComponent("Gagal menyimpan anggota: " + error.message));
  revalidatePath("/anggota");
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/", "layout");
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
    death_date: value(formData, "death_date") || null,
    phone: value(formData, "phone") || null,
    email: value(formData, "email") || null,
    address: value(formData, "address") || null,
    notes: value(formData, "notes") || null,
    generation_id: value(formData, "generation_id") || null,
    updated_at: new Date().toISOString()
  }).eq("id", id).is("deleted_at", null);

  if (error) redirect("/anggota?error=" + encodeURIComponent("Gagal memperbarui anggota: " + error.message));
  revalidatePath("/anggota");
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/", "layout");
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
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/", "layout");
  redirect("/anggota?success=" + encodeURIComponent("Anggota berhasil diarsipkan."));
}

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"' && quoted && text[i + 1] === '"') { cell += '"'; i++; }
    else if (ch === '"') quoted = !quoted;
    else if (ch === "," && !quoted) { row.push(cell); cell = ""; }
    else if ((ch === "\n" || ch === "\r") && !quoted) {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some(v => v.trim())) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some(v => v.trim())) rows.push(row);
  return rows;
}

function importDate(input: unknown): string | null {
  if (input instanceof Date && !Number.isNaN(input.getTime())) return input.toISOString().slice(0, 10);
  if (typeof input === "number" && Number.isFinite(input)) {
    return new Date(Date.UTC(1899, 11, 30) + input * 86400000).toISOString().slice(0, 10);
  }
  const text = String(input ?? "").trim();
  if (!text) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  const match = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (match) return `${match[3]}-${match[2].padStart(2, "0")}-${match[1].padStart(2, "0")}`;
  return null;
}

export async function importMembers(formData: FormData) {
  const { supabase } = await requireAdmin();
  const raw = formData.get("file");
  const file = raw instanceof File && raw.size > 0 ? raw : null;
  if (!file || file.size > 5 * 1024 * 1024) {
    redirect("/anggota?error=" + encodeURIComponent("Pilih file Excel/CSV maksimal 5 MB."));
  }

  let matrix: unknown[][];
  try {
    if (file.name.toLowerCase().endsWith(".xlsx")) {
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(await file.arrayBuffer());
      const sheet = workbook.worksheets[0];
      if (!sheet) throw new Error("Sheet pertama tidak ditemukan.");
      matrix = [];
      sheet.eachRow({ includeEmpty: false }, row => {
        const values = row.values;
        const cells = Array.isArray(values) ? values.slice(1) : Object.values(values);
        matrix.push(cells as unknown[]);
      });
    } else if (file.name.toLowerCase().endsWith(".csv") || file.type === "text/csv") {
      matrix = parseCsvRows(await file.text());
    } else {
      throw new Error("Format file harus .xlsx atau .csv.");
    }
  } catch (err) {
    redirect("/anggota?error=" + encodeURIComponent(err instanceof Error ? err.message : "File tidak dapat dibaca."));
  }

  if (matrix.length < 2 || matrix.length > 1001) {
    redirect("/anggota?error=" + encodeURIComponent("File harus memiliki header dan maksimal 1.000 baris data."));
  }

  const normalize = (value: unknown) => String(value ?? "").trim().toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ");
  const headers = matrix[0].map(normalize);
  const find = (row: unknown[], aliases: string[]) => {
    const index = headers.findIndex(h => aliases.includes(h));
    return index < 0 ? "" : row[index];
  };

  if (!headers.some(h => ["nama lengkap", "full name", "nama", "name"].includes(h))) {
    redirect("/anggota?error=" + encodeURIComponent("Kolom wajib tidak ditemukan. Gunakan header Nama Lengkap atau full_name."));
  }

  const { data: generations } = await supabase.from("family_generations").select("id, label, generation_number").eq("is_active", true);
  const imported = matrix.slice(1).map(row => {
    const full_name = String(find(row, ["nama lengkap", "full name", "nama", "name"]) ?? "").trim();
    const generationRaw = String(find(row, ["generasi", "generation", "nama generasi"]) ?? "").trim();
    const matchedGeneration = (generations ?? []).find(g => String(g.generation_number) === generationRaw || g.label.toLowerCase() === generationRaw.toLowerCase());
    const genderRaw = normalize(find(row, ["jenis kelamin", "gender"]));
    const gender = ["l", "laki laki", "male", "pria"].includes(genderRaw) ? "male"
      : ["p", "perempuan", "female", "wanita"].includes(genderRaw) ? "female"
      : ["other", "lainnya"].includes(genderRaw) ? "other" : "unknown";
    return {
      member_code: String(find(row, ["kode anggota", "member code", "member_code"]) ?? "").trim() || null,
      full_name,
      nickname: String(find(row, ["nama panggilan", "nickname", "panggilan"]) ?? "").trim() || null,
      gender,
      birth_place: String(find(row, ["tempat lahir", "birth place", "birth_place"]) ?? "").trim() || null,
      birth_date: importDate(find(row, ["tanggal lahir", "birth date", "birth_date"])),
      death_date: importDate(find(row, ["tanggal wafat", "death date", "death_date"])),
      address: String(find(row, ["alamat", "address"]) ?? "").trim() || null,
      phone: String(find(row, ["telepon", "phone", "nomor telepon"]) ?? "").trim() || null,
      email: String(find(row, ["email", "surel"]) ?? "").trim() || null,
      notes: String(find(row, ["catatan", "notes"]) ?? "").trim() || null,
      generation_id: matchedGeneration?.id ?? null,
      is_active: true
    };
  }).filter(row => row.full_name);

  if (!imported.length || imported.some(row => row.full_name.length < 2 || row.full_name.length > 160)) {
    redirect("/anggota?error=" + encodeURIComponent("Tidak ada nama valid atau terdapat nama di luar batas 2–160 karakter."));
  }

  const { error } = await supabase.from("family_members").insert(imported);
  if (error) redirect("/anggota?error=" + encodeURIComponent("Impor gagal. Periksa duplikasi kode anggota dan format data: " + error.message));
  revalidatePath("/anggota");
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/", "layout");
  redirect("/anggota?success=" + encodeURIComponent(`${imported.length} anggota berhasil diimpor.`));
}
