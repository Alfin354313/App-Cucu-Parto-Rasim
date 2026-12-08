import Link from "next/link";
import ConfirmSubmitButton from "@/components/ConfirmSubmitButton";
import { requireSignedIn } from "@/lib/auth";
import { uploadFamilyDocument, archiveFamilyDocument } from "./actions";

type PageProps = { searchParams: Promise<{ error?: string; success?: string }> };

export default async function DocumentsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const { supabase, profile } = await requireSignedIn();
  const isAdmin = profile.role === "admin";
  const { data: documents, error } = await supabase.from("family_documents")
    .select("id, title, description, category, file_name, mime_type, file_size_bytes, storage_path, uploaded_at")
    .is("deleted_at", null)
    .order("uploaded_at", { ascending: false });

  const rows = await Promise.all((documents ?? []).map(async doc => {
    if (!doc.storage_path) return { ...doc, signedUrl: null };
    const { data } = await supabase.storage.from("family-documents").createSignedUrl(doc.storage_path, 300);
    return { ...doc, signedUrl: data?.signedUrl ?? null };
  }));

  return (
    <main className="min-h-screen bg-[#f5f7fb] p-4 md:p-8">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="text-sm font-medium text-[#18345b] hover:underline">← Dashboard</Link>
        <header className="mb-6 mt-4">
          <p className="text-sm text-slate-500">Arsip digital keluarga</p>
          <h1 className="mt-1 text-2xl font-bold text-[#18345b]">Dokumentasi Keluarga</h1>
          <p className="mt-2 text-sm text-slate-500">Foto, video, dan dokumen disimpan di Supabase Storage privat. Tautan akses dibuat sementara.</p>
        </header>

        {params.error ? <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{params.error}</p> : null}
        {params.success ? <p role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{params.success}</p> : null}
        {error ? <p role="alert" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">Dokumentasi belum dapat dimuat. Pastikan migrasi 0001–0006 telah dijalankan.</p> : null}

        {isAdmin ? (
          <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 font-semibold text-[#18345b]">Unggah Dokumentasi</h2>
            <form action={uploadFamilyDocument} className="grid gap-3 sm:grid-cols-2">
              <input name="title" required maxLength={180} placeholder="Judul dokumentasi" className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
              <select name="category" required defaultValue="" className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"><option value="" disabled>Pilih kategori</option><option value="Foto Keluarga">Foto Keluarga</option><option value="Video">Video</option><option value="Dokumen">Dokumen</option><option value="Acara Keluarga">Acara Keluarga</option><option value="Arsip">Arsip</option></select>
              <textarea name="description" rows={2} placeholder="Keterangan (opsional)" className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm sm:col-span-2" />
              <input name="file" type="file" required accept="image/jpeg,image/png,image/webp,application/pdf,video/mp4" className="rounded-lg border border-slate-300 p-2 text-sm sm:col-span-2" />
              <button className="rounded-lg bg-[#18345b] px-4 py-2.5 text-sm font-semibold text-white sm:col-span-2">Unggah File</button>
            </form>
          </section>
        ) : <p className="mb-5 rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-blue-800">Mode baca-saja. Unggah dan pengelolaan dokumentasi hanya dapat dilakukan Admin.</p>}

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map(doc => (
            <article key={doc.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-3 flex items-center justify-between gap-2"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600">{doc.category}</span><span className="text-[10px] uppercase text-slate-400">{doc.mime_type?.split("/")[1] ?? "File"}</span></div>
              <h2 className="font-semibold text-[#18345b]">{doc.title}</h2>
              {doc.description ? <p className="mt-2 text-sm text-slate-500">{doc.description}</p> : null}
              <p className="mt-3 break-all text-xs text-slate-400">{doc.file_name ?? "Lampiran"}</p>
              <p className="mt-1 text-xs text-slate-400">{doc.file_size_bytes ? `${(doc.file_size_bytes / 1024 / 1024).toFixed(2)} MB` : ""}{doc.uploaded_at ? ` · ${new Date(doc.uploaded_at).toLocaleDateString("id-ID")}` : ""}</p>
              {doc.signedUrl ? <a href={doc.signedUrl} target="_blank" rel="noreferrer" className="mt-4 inline-flex rounded-lg bg-[#18345b] px-3 py-2 text-xs font-semibold text-white">Buka File</a> : <p className="mt-4 text-xs text-amber-700">File belum tersedia atau tautan sementara gagal dibuat.</p>}
              {isAdmin ? <form action={archiveFamilyDocument} className="mt-3"><input type="hidden" name="id" value={doc.id} /><ConfirmSubmitButton message="Arsipkan dokumentasi ini? File tetap tersimpan di Storage." className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-medium text-rose-700">Arsipkan Dokumentasi</ConfirmSubmitButton></form> : null}
            </article>
          ))}
          {!error && rows.length === 0 ? <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-500">Belum ada dokumentasi keluarga.</p> : null}
        </section>
      </div>
    </main>
  );
}
