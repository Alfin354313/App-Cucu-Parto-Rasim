import Image from "next/image";
import Link from "next/link";
import { requireSignedIn } from "@/lib/auth";
import IssuePhotoCodeButton from "./IssuePhotoCodeButton";
import { adminUploadMemberPhoto, redeemMemberPhotoCode, uploadVerifiedMemberPhoto } from "./actions";

type PageProps = { searchParams: Promise<{ error?: string; success?: string; verified?: string; member?: string }> };

export default async function PhotosPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const { supabase, profile } = await requireSignedIn();
  const isAdmin = profile.role === "admin";
  const { data: members, error } = await supabase.from("family_members")
    .select("id, full_name, photo_storage_path")
    .is("deleted_at", null)
    .eq("is_active", true)
    .order("full_name");

  const rows = await Promise.all((members ?? []).map(async member => {
    if (!member.photo_storage_path) return { ...member, photoUrl: null };
    const { data } = await supabase.storage.from("family-documents").createSignedUrl(member.photo_storage_path, 300);
    return { ...member, photoUrl: data?.signedUrl ?? null };
  }));
  const verifiedMember = params.verified === "1" ? rows.find(row => row.id === params.member) : null;

  return (
    <main className="min-h-screen bg-[#f5f7fb] p-4 md:p-8">
      <div className="mx-auto max-w-5xl">
        <Link href="/anggota" className="text-sm font-medium text-[#18345b] hover:underline">← Data Anggota</Link>
        <header className="mb-6 mt-4">
          <p className="text-sm text-slate-500">Foto profil keluarga</p>
          <h1 className="mt-1 text-2xl font-bold text-[#18345b]">Foto Anggota Keluarga</h1>
          <p className="mt-2 text-sm text-slate-500">File disimpan di bucket privat. Foto Anggota memerlukan kode verifikasi dari Admin.</p>
        </header>

        {params.error ? <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{params.error}</p> : null}
        {params.success ? <p role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{params.success}</p> : null}
        {error ? <p role="alert" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">Daftar anggota belum dapat dimuat. Periksa migrasi dan RLS.</p> : null}

        {!isAdmin ? (
          <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-semibold text-[#18345b]">Verifikasi untuk mengganti foto diri</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">Minta kode sekali pakai kepada Admin. Pilih profil yang sesuai dengan identitas Anda. Kode berlaku 30 menit dan sesi upload berlaku 20 menit.</p>
            <form action={redeemMemberPhotoCode} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
              <select name="member_id" required defaultValue={params.member ?? ""} className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm">
                <option value="">Pilih profil anggota</option>{rows.map(m => <option key={m.id} value={m.id}>{m.full_name}</option>)}
              </select>
              <input name="code" required minLength={8} maxLength={64} placeholder="Kode verifikasi dari Admin" className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
              <button className="rounded-lg bg-[#18345b] px-4 py-2.5 text-sm font-semibold text-white">Verifikasi</button>
            </form>
            {verifiedMember ? (
              <form action={uploadVerifiedMemberPhoto} className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <input type="hidden" name="member_id" value={verifiedMember.id} />
                <p className="font-medium text-emerald-900">Verifikasi aktif untuk {verifiedMember.full_name}</p>
                <p className="mt-1 text-xs text-emerald-800">Pilih foto JPEG, PNG, atau WebP maksimal 5 MB. Sesi hanya berlaku 20 menit.</p>
                <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required className="mt-3 block w-full text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:text-xs file:font-semibold" />
                <button className="mt-3 rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white">Unggah Foto Saya</button>
              </form>
            ) : null}
          </section>
        ) : (
          <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-semibold text-[#18345b]">Pengelolaan foto oleh Admin</h2>
            <p className="mt-2 text-sm text-slate-500">Admin dapat mengganti foto anggota secara langsung atau menerbitkan kode verifikasi untuk anggota.</p>
          </section>
        )}

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map(member => (
            <article key={member.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex h-52 items-center justify-center bg-slate-100">
                {member.photoUrl ? <Image src={member.photoUrl} alt={`Foto ${member.full_name}`} width={320} height={320} className="h-full w-full object-cover" unoptimized /> : <span className="text-sm text-slate-400">Belum ada foto</span>}
              </div>
              <div className="p-4">
                <h2 className="font-semibold text-[#18345b]">{member.full_name}</h2>
                {isAdmin ? (
                  <>
                    <IssuePhotoCodeButton memberId={member.id} />
                    <form action={adminUploadMemberPhoto} className="mt-3 border-t border-slate-100 pt-3">
                      <input type="hidden" name="member_id" value={member.id} />
                      <label className="block text-xs text-slate-500">Ganti foto sebagai Admin
                        <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required className="mt-2 block w-full text-xs" />
                      </label>
                      <button className="mt-2 rounded-lg bg-[#18345b] px-3 py-2 text-xs font-semibold text-white">Simpan Foto</button>
                    </form>
                  </>
                ) : null}
              </div>
            </article>
          ))}
          {!error && rows.length === 0 ? <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-500">Belum ada anggota aktif.</p> : null}
        </section>
      </div>
    </main>
  );
}
