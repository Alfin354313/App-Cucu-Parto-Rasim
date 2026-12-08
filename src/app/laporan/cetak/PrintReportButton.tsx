"use client";

export default function PrintReportButton() {
  return <button type="button" onClick={() => window.print()} className="no-print rounded-lg bg-[#18345b] px-4 py-2.5 text-sm font-semibold text-white">Cetak / Simpan PDF</button>;
}
