import type { Metadata, Viewport } from "next";
import { Manrope, Playfair_Display } from "next/font/google";
import "./globals.css";
import "./editorial.css";
import "./admin-editorial.css";
import "./design-system.css";

const manrope = Manrope({ subsets: ["latin"], display: "swap", variable: "--font-sans" });
const playfair = Playfair_Display({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-serif",
});

export const metadata: Metadata = {
  title: { default: "Galung CMS", template: "%s | Galung CMS" },
  description: "Content management system for Galung.",
  metadataBase: new URL("https://galung.id"),
  icons: { icon: "https://galung.id/favicon.svg" },
};

export const viewport: Viewport = { themeColor: "#063F32" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={`${manrope.variable} ${playfair.variable}`}>
      <body>{children}</body>
    </html>
  );
}
