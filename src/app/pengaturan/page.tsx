import Link from "next/link";
import { requireSignedIn } from "@/lib/auth";
import { changePassword } from "./actions";

type PageProps = { searchParams: Promise<{ error?: string; success?: string }> };

export default async function SettingsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const { user, profile } = await requireSignedIn();
  return (
    <main className="min-h-screen bg-[#f5f7fb] p-4 md:p-8">
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="text-sm font-medium text-[#18345b] hover:underline">← Dashboard</Link>
        <header className="mb-6 mt-4"><p className="text-sm text-slate-500">Akun dan keamanan</p><h1 className="mt-1 text-2xl font-bold text-[#18345b]">Pengaturan</h1></header>
        {params.error ? <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{params.error}</p> : null}
        {params.success ? <p role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{params.success}</p> : null}
        <section className="mb-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-[#18345b]">Informasi akun</h2>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div><dt className="text-slate-400">Email login</dt><dd className="mt-1 font-medium text-slate-700">{user.email}</dd></div>
            <div><dt className="text-slate-400">Hak akses</dt><dd className="mt-1 font-medium text-slate-700">{profile.role === "admin" ? "Admin" : "Anggota Keluarga (baca-saja)"}</dd></div>
          </dl>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-[#18345b]">Ganti Password</h2>
          <p className="mt-2 text-sm text-slate-500">Gunakan password panjang dan unik. Untuk akun Anggota bersama, perubahan password akan berlaku bagi seluruh keluarga yang menggunakan akun tersebut.</p>
          <form action={changePassword} className="mt-4 grid gap-3">
            <label className="text-sm text-slate-600">Password baru<input name="password" type="password" minLength={12} autoComplete="new-password" required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" /></label>
            <label className="text-sm text-slate-600">Ulangi password baru<input name="confirmation" type="password" minLength={12} autoComplete="new-password" required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" /></label>
            <button className="rounded-lg bg-[#18345b] px-4 py-2.5 text-sm font-semibold text-white">Perbarui Password</button>
          </form>
        </section>
      </div>
    </main>
  );
}
