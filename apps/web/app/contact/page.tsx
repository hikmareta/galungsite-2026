import type { Metadata } from "next";
import { ContactPage } from "../public-pages/contact-page";
import { localizedMetadata } from "../seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = localizedMetadata({
  locale: "id",
  title: "Kontak | Galung",
  description: "Hubungi tim Galung untuk informasi dan kolaborasi.",
  path: "/contact",
  alternates: { en: "/en/contact" },
});

export default function DefaultContactPage() {
  return <ContactPage params={Promise.resolve({ locale: "id" })} />;
}
