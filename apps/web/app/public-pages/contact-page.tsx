import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@galung/database";
import { SiteFrame } from "../site-frame";
import { ContactForm } from "./contact-form";
import { localizedMetadata, localizedPath } from "../seo";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (locale !== "id" && locale !== "en") return { title: "Contact | Galung" };
  return localizedMetadata({
    locale,
    title: locale === "id" ? "Kontak | Galung" : "Contact | Galung",
    description:
      locale === "id"
        ? "Hubungi tim Galung untuk informasi dan kolaborasi."
        : "Contact the Galung team about information and collaboration.",
    path: "/contact",
    alternates: {
      [locale === "id" ? "en" : "id"]: localizedPath(locale === "id" ? "en" : "id", "/contact"),
    },
  });
}

export async function ContactPage({ params }: Props) {
  const { locale } = await params;
  if (locale !== "id" && locale !== "en") notFound();
  const isId = locale === "id";
  let contact: {
    email?: string;
    phone?: string;
    address?: string;
    socials: Array<{ label: string; href: string }>;
  } = { socials: [] };
  try {
    const settings = await db.siteSetting.findMany({
      where: {
        key: {
          in: [
            "site.contactEmail",
            "site.contactPhone",
            "site.contactAddress",
            "site.socialInstagram",
            "site.socialYouTube",
            "site.socialLinkedIn",
            "site.socialFacebook",
          ],
        },
      },
      select: { key: true, value: true },
    });
    const values = new Map(
      settings.map(({ key, value }) => [key, typeof value === "string" ? value.trim() : ""]),
    );
    const email = values.get("site.contactEmail");
    const phone = values.get("site.contactPhone");
    const address = values.get("site.contactAddress");
    contact = {
      ...(email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? { email } : {}),
      ...(phone && /^[+0-9().\-\s]{7,40}$/.test(phone) ? { phone } : {}),
      ...(address && address.length <= 300 ? { address } : {}),
      socials: (
        [
          ["Instagram", values.get("site.socialInstagram")],
          ["YouTube", values.get("site.socialYouTube")],
          ["LinkedIn", values.get("site.socialLinkedIn")],
          ["Facebook", values.get("site.socialFacebook")],
        ] as const
      ).flatMap(([label, href]) => {
        if (typeof href !== "string") return [];
        try {
          return new URL(href).protocol === "https:" ? [{ label, href }] : [];
        } catch {
          return [];
        }
      }),
    };
  } catch {
    console.error("[Galung web] Contact detail lookup failed.");
  }
  return (
    <SiteFrame locale={locale} currentPath={localizedPath(locale, "/contact")}>
      <section className="page-section contact-page-hero">
        <p className="page-eyebrow">{isId ? "MARI BERBINCANG" : "LET'S TALK"}</p>
        <h1>{isId ? "Hubungi Galung" : "Contact Galung"}</h1>
        <p className="page-lead">
          {isId
            ? "Ada pertanyaan, ide kolaborasi, atau ingin mengenal Galung lebih jauh? Tim kami siap mendengarkan."
            : "Have a question, a collaboration idea, or want to learn more about Galung? Our team is ready to listen."}
        </p>
      </section>
      <section className="page-section contact-page-content">
        <div>
          <p className="page-eyebrow">{isId ? "CERITAKAN KEPADA KAMI" : "TELL US ABOUT IT"}</p>
          <h2>{isId ? "Mulai percakapan" : "Start a conversation"}</h2>
          <p>
            {isId
              ? "Formulir ini mengirimkan pesan ke inbox tim Galung. Informasi yang wajib diisi digunakan untuk menanggapi permintaan Anda."
              : "This form sends a message to the Galung team inbox. Required information is used to respond to your request."}
          </p>
          <p className="contact-response-note">
            {isId
              ? "Pesan Anda tidak dipublikasikan di website."
              : "Your message will not be published on the website."}
          </p>
          {(contact.email || contact.phone || contact.address || contact.socials.length > 0) && (
            <address className="contact-details">
              {contact.email && <a href={`mailto:${contact.email}`}>{contact.email}</a>}
              {contact.phone && (
                <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}>{contact.phone}</a>
              )}
              {contact.address && <span>{contact.address}</span>}
              {contact.socials.map((social) => (
                <a href={social.href} key={social.label} target="_blank" rel="noopener noreferrer">
                  {social.label} ↗
                </a>
              ))}
            </address>
          )}
        </div>
        <ContactForm locale={locale} />
      </section>
    </SiteFrame>
  );
}

export default ContactPage;
