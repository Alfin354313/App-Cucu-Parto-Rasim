import Link from "next/link";
import { requireAdmin } from "@/lib/auth";

export default async function AuditPage() {
  const { supabase } = await requireAdmin();
  const { data: logs, error } = await supabase.from("activity_logs")
    .select("id, actor_id, action, entity_type, entity_id, details, created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  return (
    <main className="min-h-screen bg-[#f5f7fb] p-4 md:p-8">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="text-sm font-medium text-[#18345b] hover:underline">← Dashboard</Link>
        <header className="mb-6 mt-4"><p className="text-sm text-slate-500">Keamanan dan akuntabilitas</p><h1 className="mt-1 text-2xl font-bold text-[#18345b]">Audit Aktivitas</h1><p className="mt-2 text-sm text-slate-500">Riwayat perubahan terakhir. Nilai pribadi tidak disalin ke detail log.</p></header>
        {error ? <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Audit belum dapat dimuat. Pastikan migrasi 0001–0009 sudah dijalankan.</p> : null}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-4 text-sm text-slate-500">Maksimal 200 aktivitas terbaru</div>
          <div className="divide-y divide-slate-100">
            {(logs ?? []).map(log => (
              <article key={log.id} className="grid gap-2 p-4 md:grid-cols-[180px_1fr_1fr]">
                <div><p className="text-xs font-medium text-slate-700">{new Date(log.created_at).toLocaleString("id-ID")}</p><p className="mt-1 text-[11px] text-slate-400">Aktor: {log.actor_id ? log.actor_id.slice(0, 8) + "…" : "Sistem"}</p></div>
                <div><p className="font-semibold text-[#18345b]">{log.action.toUpperCase()} · {log.entity_type}</p><p className="mt-1 break-all text-xs text-slate-400">ID: {log.entity_id ?? "—"}</p></div>
                <div><p className="text-xs text-slate-500">Kolom berubah</p><p className="mt-1 text-sm text-slate-700">{Array.isArray(log.details?.changed_fields) ? log.details.changed_fields.join(", ") : log.details?.changed_fields ? String(log.details.changed_fields) : log.action.includes("photo") ? "Verifikasi / foto profil" : "Detail aktivitas"}</p></div>
              </article>
            ))}
            {!error && !logs?.length ? <p className="p-8 text-center text-sm text-slate-500">Belum ada aktivitas tercatat.</p> : null}
          </div>
        </section>
      </div>
    </main>
  );
}
