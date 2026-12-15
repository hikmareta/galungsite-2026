import { redirect } from "next/navigation";
import { getSessionUser } from "@galung/auth";
import { CmsShell } from "../components/cms-shell";
import { AccountForm } from "./profile-form";
export default async function AccountPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return (
    <CmsShell user={user} title="Profil" breadcrumb="Profil">
      <p className="eyebrow">ACCOUNT</p>
      <h1>Pengaturan akun</h1>
      <p className="muted">Perbarui nama dan password akun Anda.</p>
      <AccountForm user={user} />
    </CmsShell>
  );
}
