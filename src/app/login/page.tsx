import { signIn } from "./actions";

type LoginPageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;

  return (
    <main className="login-screen flex min-h-screen items-center justify-center bg-[#f5f7fb] px-4 py-10">
      <section className="login-card w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/60">
        <div className="mb-8">\n          <div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-[#18345b] text-sm font-extrabold tracking-widest text-[#f1d8a9] shadow-lg shadow-[#18345b]/20">CPR</div>
          <p className="text-xs font-semibold uppercase tracking-[.22em] text-[#b38b4d]">Administrasi Keluarga</p>
          <h1 className="mt-3 text-2xl font-bold leading-tight text-[#18345b]">Buku Keluarga<br />Cucu Parto Rasim</h1>
          <p className="mt-3 text-sm leading-6 text-slate-500">Masuk menggunakan akun Admin atau akun bersama Anggota Keluarga.</p>
        </div>

        {params.error ? (
          <div role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {params.error}
          </div>
        ) : null}

        <form action={signIn} className="space-y-4">
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">Email</span>
            <input
              name="email"
              type="email"
              autoComplete="username"
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-[#18345b] focus:ring-2 focus:ring-[#18345b]/10"
              placeholder="Masukkan email"
            />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">Password</span>
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-[#18345b] focus:ring-2 focus:ring-[#18345b]/10"
              placeholder="Masukkan password"
            />
          </label>
          <button type="submit" className="w-full rounded-xl bg-[#18345b] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#244875] focus:outline-none focus:ring-2 focus:ring-[#18345b]/30">
            Masuk ke Aplikasi
          </button>
        </form>

        <p className="mt-6 text-center text-xs leading-5 text-slate-400">
          Pendaftaran akun baru tidak tersedia. Hubungi Admin keluarga jika mengalami kendala akses.
        </p>
      </section>
    </main>
  );
}
