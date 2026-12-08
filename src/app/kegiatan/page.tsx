import Link from "next/link";
import ConfirmSubmitButton from "@/components/ConfirmSubmitButton";
import { requireSignedIn } from "@/lib/auth";
import { createEvent, updateEvent, archiveEvent } from "./actions";

type PageProps = { searchParams: Promise<{ error?: string; success?: string }> };

export default async function EventsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const { supabase, profile } = await requireSignedIn();
  const isAdmin = profile.role === "admin";
  const { data: events, error } = await supabase.from("family_events")
    .select("id, title, description, event_category, event_date, location")
    .is("deleted_at", null)
    .order("event_date", { ascending: false });

  return (
    <main className="min-h-screen bg-[#f5f7fb] p-4 md:p-8">
      <div className="mx-auto max-w-5xl">
        <Link href="/" className="text-sm font-medium text-[#18345b] hover:underline">← Dashboard</Link>
        <header className="mb-6 mt-4"><p className="text-sm text-slate-500">Agenda dan sejarah keluarga</p><h1 className="mt-1 text-2xl font-bold text-[#18345b]">Kegiatan Keluarga</h1></header>
        {params.error ? <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{params.error}</p> : null}
        {params.success ? <p role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{params.success}</p> : null}
        {error ? <p role="alert" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">Kegiatan belum dapat dimuat. Periksa migrasi 0007 dan RLS.</p> : null}

        {isAdmin ? (
          <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 font-semibold text-[#18345b]">Tambah Kegiatan</h2>
            <form action={createEvent} className="grid gap-3 sm:grid-cols-2">
              <input name="title" required maxLength={180} placeholder="Nama kegiatan" className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
              <select name="event_category" required defaultValue="Pertemuan Keluarga" className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"><option>Pertemuan Keluarga</option><option>Pernikahan</option><option>Kelahiran</option><option>Ulang Tahun</option><option>Takziah</option><option>Perayaan</option><option>Lainnya</option></select>
              <input name="event_date" type="date" className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
              <input name="location" placeholder="Lokasi" className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
              <textarea name="description" rows={2} placeholder="Deskripsi" className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm sm:col-span-2" />
              <button className="rounded-lg bg-[#18345b] px-4 py-2.5 text-sm font-semibold text-white sm:col-span-2">Simpan Kegiatan</button>
            </form>
          </section>
        ) : <p className="mb-5 rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-blue-800">Mode baca-saja. Pengelolaan kegiatan hanya dapat dilakukan Admin.</p>}

        <section className="space-y-3">
          {(events ?? []).map(event => (
            <article key={event.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600">{event.event_category}</span><h2 className="mt-2 font-semibold text-[#18345b]">{event.title}</h2><p className="mt-1 text-xs text-slate-500">{event.event_date ?? "Tanggal belum ditentukan"}{event.location ? ` · ${event.location}` : ""}</p>{event.description ? <p className="mt-3 text-sm leading-6 text-slate-600">{event.description}</p> : null}</div>
                {isAdmin ? <span className="text-xs text-slate-400">Admin</span> : null}
              </div>
              {isAdmin ? <details className="mt-4 border-t border-slate-100 pt-3"><summary className="cursor-pointer text-sm font-medium text-[#18345b]">Edit / Arsipkan</summary>
                <form action={updateEvent} className="mt-3 grid gap-2 sm:grid-cols-2">
                  <input type="hidden" name="id" value={event.id} />
                  <input name="title" required defaultValue={event.title} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  <select name="event_category" defaultValue={event.event_category} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"><option>Pertemuan Keluarga</option><option>Pernikahan</option><option>Kelahiran</option><option>Ulang Tahun</option><option>Takziah</option><option>Perayaan</option><option>Lainnya</option></select>
                  <input name="event_date" type="date" defaultValue={event.event_date ?? ""} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  <input name="location" defaultValue={event.location ?? ""} placeholder="Lokasi" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  <textarea name="description" defaultValue={event.description ?? ""} rows={2} className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2" />
                  <button className="rounded-lg bg-[#18345b] px-3 py-2 text-sm font-semibold text-white">Simpan Perubahan</button>
                </form>
                <form action={archiveEvent} className="mt-2"><input type="hidden" name="id" value={event.id} /><ConfirmSubmitButton message="Arsipkan kegiatan ini? Kegiatan tidak akan tampil di daftar keluarga." className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-medium text-rose-700">Arsipkan</ConfirmSubmitButton></form>
              </details> : null}
            </article>
          ))}
          {!error && !events?.length ? <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">Belum ada kegiatan keluarga.</div> : null}
        </section>
      </div>
    </main>
  );
}
