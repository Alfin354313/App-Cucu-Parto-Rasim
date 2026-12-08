import Link from "next/link";
import { requireSignedIn } from "@/lib/auth";

export default async function ReportsPage() {
  const { profile } = await requireSignedIn();
  const reports = [
    { title: "Data Anggota", description: "Daftar profil anggota keluarga dalam format CSV.", href: "/api/reports/members" },
    { title: "Pembayaran Iuran", description: "Tagihan, nominal dibayar, sisa, dan status iuran.", href: "/api/reports/payments" },
    { title: "Buku Kas", description: "Seluruh transaksi, termasuk transaksi yang dibatalkan.", href: "/api/reports/cash" }
  ];
  return (
    <main className="min-h-screen bg-[#f5f7fb] p-4 md:p-8">
      <div className="mx-auto max-w-4xl">
        <Link href="/" className="text-sm font-medium text-[#18345b] hover:underline">← Dashboard</Link>
        <header className="mb-6 mt-4"><p className="text-sm text-slate-500">Unduh data keluarga</p><h1 className="mt-1 text-2xl font-bold text-[#18345b]">Laporan</h1><p className="mt-2 text-sm text-slate-500">File CSV menggunakan UTF-8 dan dapat dibuka di Excel atau aplikasi spreadsheet.</p></header>
        <section className="mb-4 flex flex-wrap gap-3">
          <a href="/api/reports/workbook" className="rounded-lg bg-[#18345b] px-4 py-2.5 text-sm font-semibold text-white">Unduh Excel (.xlsx)</a>
          <Link href="/laporan/cetak" className="rounded-lg border border-[#18345b]/20 bg-white px-4 py-2.5 text-sm font-semibold text-[#18345b]">Cetak / Simpan PDF</Link>
        </section>
        <section className="grid gap-4">
          {reports.map(report => <article key={report.href} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div><h2 className="font-semibold text-[#18345b]">{report.title}</h2><p className="mt-1 text-sm text-slate-500">{report.description}</p></div><a href={report.href} className="rounded-lg bg-[#18345b] px-4 py-2.5 text-sm font-semibold text-white">Unduh CSV</a></article>)}
        </section>
        <p className="mt-6 text-xs leading-6 text-slate-500">Laporan PDF dibuat melalui halaman cetak browser (pilih “Save as PDF”). File Excel berisi beberapa sheet: Anggota, Pembayaran, Buku Kas, dan Saldo Akun.</p>
        <p className="mt-3 text-xs text-slate-400">Hak akses data mengikuti sesi dan RLS Supabase. Role: {profile.role === "admin" ? "Admin" : "Anggota Keluarga (baca-saja)"}.</p>
      </div>
    </main>
  );
}
