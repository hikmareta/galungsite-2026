import type { Metadata } from "next";
import { AnnouncementPage } from "@galung/ui";

export const metadata: Metadata = {
  title: "Galung.id — Website Sedang dalam Pengembangan",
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
    images: [
      {
        url: "https://cms.galung.id/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Galung sedang menyiapkan pengalaman digital baru",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Galung.id — Coming Soon",
    description: "Kami sedang menyiapkan sesuatu yang lebih baik untuk Anda.",
    images: ["https://cms.galung.id/opengraph-image"],
  },
};

export const dynamic = "force-dynamic";

export default function AnnouncementHomePage() {
  return <AnnouncementPage contactEmail={process.env.NEXT_PUBLIC_CONTACT_EMAIL} />;
}
