"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  ["Dashboard", "/"],
  ["Anggota", "/anggota"],
  ["Silsilah", "/silsilah"],
  ["Foto", "/foto"],
  ["Bagan", "/bagan"],
  ["Pembayaran", "/pembayaran"],
  ["Buku Kas", "/kas"],
  ["Kegiatan", "/kegiatan"],
  ["Dokumentasi", "/dokumentasi"],
  ["Laporan", "/laporan"],
  ["Pengaturan", "/pengaturan"]
];

export default function AppNavigation() {
  const pathname = usePathname();
  if (pathname === "/login" || pathname.startsWith("/login/")) return null;
  return (
    <div className="app-topnav no-print">
      <div className="app-topnav-inner">
        <Link href="/" className="app-brand">
          <span className="app-brand-mark">CPR</span>
          <span><strong>Cucu Parto Rasim</strong><small>Portal Keluarga</small></span>
        </Link>
        <nav aria-label="Navigasi aplikasi" className="app-nav-links">
          {links.map(([label, href]) => {
            const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
            return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={active ? "app-nav-link active" : "app-nav-link"}>{label}</Link>;
          })}
        </nav>
      </div>
    </div>
  );
}
