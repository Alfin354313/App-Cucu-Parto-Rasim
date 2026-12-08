import type { Metadata } from "next";
import "./globals.css";

// Seluruh halaman membaca data terbaru dari Supabase; jangan gunakan cache statis untuk data keluarga.
export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Buku Keluarga Digital Cucu Parto Rasim",
  description: "Administrasi, silsilah, keuangan, dan dokumentasi keluarga."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
