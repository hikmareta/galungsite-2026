import { ContactPage } from "../../public-pages/contact-page";

export const dynamic = "force-dynamic";

export default function EnglishContactPage() {
  return <ContactPage params={Promise.resolve({ locale: "en" })} />;
}
