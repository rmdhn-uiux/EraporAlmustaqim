import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "E-Rapor Pondok Pesantren Al Mustaqim",
  description:
    "Sistem E-Rapor Digital Pondok Pesantren dengan output F4 RTL Bahasa Arab (DOCX & PDF)",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body className="font-sans">{children}</body>
    </html>
  );
}
