import type { Metadata } from "next";
import "./globals.css";
import AppNavigation from "@/components/AppNavigation";

export const metadata: Metadata = {
  title: "Buku Keluarga Digital Cucu Parto Rasim",
  description: "Administrasi, silsilah, keuangan, dan dokumentasi keluarga."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>
        <AppNavigation />
        {children}
      </body>
    </html>
  );
}
