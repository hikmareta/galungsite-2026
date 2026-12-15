import type { Metadata, Viewport } from "next";
import { Manrope, Playfair_Display } from "next/font/google";
import "./globals.css";
import "./articles.css";
import "./design-system.css";

const manrope = Manrope({ subsets: ["latin"], display: "swap", variable: "--font-sans" });
const playfair = Playfair_Display({ subsets: ["latin"], display: "swap", variable: "--font-serif" });

export const metadata: Metadata = {
  title: {
    default: "Galung — Music Beyond Sound",
    template: "%s | Galung",
  },
  description:
    "Galung adalah platform musik visual untuk ensemble angklung, membuat pembelajaran musik lebih inklusif dan kolaboratif.",
  metadataBase: new URL("https://galung.id"),
  alternates: { canonical: "/" },
  openGraph: {
    title: "Galung — Music Beyond Sound",
    description: "Platform musik visual untuk ensemble angklung.",
    url: "https://galung.id",
    siteName: "Galung.id",
    locale: "id_ID",
    type: "website",
    images: [{ url: "https://galung.id/opengraph-image.png", width: 1200, height: 630, alt: "Galung — Music Beyond Sound" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Galung — Music Beyond Sound",
    description: "Platform musik visual untuk ensemble angklung.",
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
