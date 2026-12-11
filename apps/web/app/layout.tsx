import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Galung — Musik untuk Semua",
    template: "%s | Galung",
  },
  description:
    "Galung membantu semua orang bermain angklung bersama melalui pengalaman visual yang inklusif.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
