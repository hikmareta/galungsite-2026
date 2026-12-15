import { redirect } from "next/navigation";
import { db } from "@galung/database";
import { getSessionUser, hasPermission } from "@galung/auth";
import { CmsShell } from "../components/cms-shell";
import { ContactsPanel } from "./contacts-panel";

export const dynamic = "force-dynamic";

export default async function ContactsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!hasPermission(user, "contact.manage")) redirect("/dashboard");
  const submissions = await db.contactSubmission.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { managedBy: { select: { name: true } } },
  });
  return (
    <CmsShell user={user} title="Contact Inbox" breadcrumb="Contact Inbox">
      <p className="eyebrow">INBOX</p>
      <h1>Contact messages</h1>
      <p className="muted">Tinjau pesan masuk dan kelola status tindak lanjut.</p>
      <ContactsPanel initialSubmissions={JSON.parse(JSON.stringify(submissions))} />
    </CmsShell>
  );
}
