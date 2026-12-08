"use client";

import { useState, useTransition } from "react";
import { issueMemberPhotoCode } from "./actions";

export default function IssuePhotoCodeButton({ memberId }: { memberId: string }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function generate() {
    setError("");
    setCode("");
    startTransition(async () => {
      try {
        const value = await issueMemberPhotoCode(memberId);
        setCode(value);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Kode gagal dibuat.");
      }
    });
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      setError("Salin manual kode yang tampil di layar.");
    }
  }

  return (
    <div className="mt-3">
      <button type="button" onClick={generate} disabled={pending} className="rounded-lg border border-[#18345b]/20 px-3 py-2 text-xs font-semibold text-[#18345b] disabled:opacity-50">
        {pending ? "Membuat kode..." : "Terbitkan kode foto"}
      </button>
      {code ? <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-3">
        <p className="text-[11px] text-amber-800">Berikan kode ini langsung kepada anggota. Berlaku 30 menit dan hanya dapat dipakai sekali.</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <code className="text-lg font-bold tracking-widest text-[#18345b]">{code}</code>
          <button type="button" onClick={copyCode} className="rounded-md bg-white px-2 py-1 text-xs font-medium text-[#18345b]">Salin</button>
        </div>
      </div> : null}
      {error ? <p role="alert" className="mt-2 text-xs text-rose-700">{error}</p> : null}
    </div>
  );
}
