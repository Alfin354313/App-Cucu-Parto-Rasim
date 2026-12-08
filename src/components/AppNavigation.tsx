"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  ["Dashboard", "/"],
  ["Anggota", "/anggota"],
  ["Silsilah", "/silsilah"],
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
    <header
      className="app-topnav no-print"
      style={{
        position: "sticky",
        top: 0,
        zIndex: 100,
        width: "100%",
        background: "#ffffff",
        borderBottom: "1px solid #e3eaf3",
        boxShadow: "0 4px 18px rgba(22, 48, 79, 0.06)"
      }}
    >
      <div
        className="app-topnav-inner"
        style={{
          display: "flex",
          alignItems: "center",
          gap: "28px",
          maxWidth: "1600px",
          minHeight: "76px",
          margin: "0 auto",
          padding: "12px clamp(16px, 3vw, 42px)"
        }}
      >
        <Link
          href="/"
          className="app-brand"
          style={{
            display: "flex",
            flex: "0 0 auto",
            alignItems: "center",
            gap: "12px",
            color: "#17345b",
            textDecoration: "none"
          }}
        >
          <span
            className="app-brand-mark"
            style={{
              display: "grid",
              width: "44px",
              height: "44px",
              placeItems: "center",
              borderRadius: "13px",
              background: "linear-gradient(145deg, #244c79, #102847)",
              color: "#f4dfb8",
              fontSize: "12px",
              fontWeight: 800,
              letterSpacing: ".08em",
              boxShadow: "0 5px 14px rgba(23,52,91,.16)"
            }}
          >
            CPR
          </span>
          <span style={{ display: "block", lineHeight: 1.25 }}>
            <strong style={{ display: "block", fontSize: "14px", fontWeight: 750, letterSpacing: "-.02em" }}>
              Cucu Parto Rasim
            </strong>
            <small style={{ display: "block", marginTop: "3px", color: "#8290a4", fontSize: "11px" }}>
              Portal Keluarga
            </small>
          </span>
        </Link>

        <nav
          aria-label="Navigasi aplikasi"
          className="app-nav-links"
          style={{
            display: "flex",
            flex: "1 1 auto",
            minWidth: 0,
            alignItems: "center",
            gap: "5px",
            overflowX: "auto",
            scrollbarWidth: "none"
          }}
        >
          {links.map(([label, href]) => {
            const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={active ? "app-nav-link active" : "app-nav-link"}
                style={{
                  display: "inline-flex",
                  flex: "0 0 auto",
                  alignItems: "center",
                  justifyContent: "center",
                  minHeight: "38px",
                  padding: "8px 12px",
                  borderRadius: "9px",
                  background: active ? "#eaf1fa" : "transparent",
                  color: active ? "#17345b" : "#61738b",
                  fontSize: "12px",
                  fontWeight: active ? 750 : 600,
                  textDecoration: "none",
                  whiteSpace: "nowrap"
                }}
              >
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
