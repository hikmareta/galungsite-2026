import type { Metadata, Viewport } from "next";
import { Manrope, Playfair_Display } from "next/font/google";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin"], display: "swap", variable: "--font-sans" });
const playfair = Playfair_Display({ subsets: ["latin"], display: "swap", variable: "--font-serif" });

export const metadata: Metadata = {
  title: {
    default: "Galung.id — Website Sedang dalam Pengembangan",
    template: "%s | Galung",
  },
  description:
    "Website Galung.id sedang dalam masa pengembangan. Kami sedang mempersiapkan pengalaman digital yang lebih baik, cepat, aman, dan bermanfaat untuk Anda.",
  metadataBase: new URL("https://galung.id"),
  alternates: { canonical: "/" },
  openGraph: {
    title: "Galung.id — Coming Soon",
    description: "Kami sedang menyiapkan sesuatu yang lebih baik untuk Anda.",
    url: "https://galung.id",
    siteName: "Galung.id",
    locale: "id_ID",
    type: "website",
    images: [{ url: "https://galung.id/opengraph-image.png", width: 1200, height: 630, alt: "Galung sedang menyiapkan pengalaman digital baru" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Galung.id — Coming Soon",
    description: "Kami sedang menyiapkan sesuatu yang lebih baik untuk Anda.",
    images: ["/opengraph-image.png"],
  },
  icons: { icon: "/favicon.svg" },
};

export const viewport: Viewport = { themeColor: "#063F32" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={`${manrope.variable} ${playfair.variable}`}>
      <body>{children}</body>
    </html>
  );
}
