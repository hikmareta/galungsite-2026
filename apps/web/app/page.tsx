import { AnnouncementPage } from "@galung/ui";

export default function HomePage() {
  return <AnnouncementPage contactEmail={process.env.NEXT_PUBLIC_CONTACT_EMAIL} />;
}
