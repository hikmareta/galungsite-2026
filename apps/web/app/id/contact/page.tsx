import { ContactPage } from "../../public-pages/contact-page";

export const dynamic = "force-dynamic";

export default function IndonesianContactPage() {
  return <ContactPage params={Promise.resolve({ locale: "id" })} />;
}
