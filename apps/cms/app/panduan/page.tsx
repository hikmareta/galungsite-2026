import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@galung/auth";
import { CmsShell } from "../components/cms-shell";
import { guides } from "./guides";

export default async function GuidePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  return (
    <CmsShell user={user} title="Panduan CMS" breadcrumb="Panduan CMS">
      <section className="guide-intro">
        <p className="eyebrow">PUSAT BANTUAN</p>
        <h1>Panduan penggunaan CMS</h1>
        <p className="muted">
          Pilih fitur yang ingin dipelajari. Setiap panduan dibuka pada halaman tersendiri agar lebih
          nyaman diikuti langkah demi langkah.
        </p>
      </section>
      <section className="guide-notice" aria-label="Alur kerja yang disarankan">
        <strong>Alur yang disarankan</strong>
        <span>
          Siapkan media → buat atau perbarui konten → cek bahasa dan SEO → preview → publikasikan →
          cek hasil di website.
        </span>
      </section>
      <nav className="guide-list" aria-label="Daftar panduan fitur CMS">
        {guides.map((guide, index) => (
          <Link className="guide-list-card panel" href={`/panduan/${guide.id}`} key={guide.id}>
            <span>{String(index + 1).padStart(2, "0")}</span>
            <div>
              <h2>{guide.title}</h2>
              <p>{guide.description}</p>
              {guide.access && <small>{guide.access}</small>}
            </div>
            <b aria-hidden="true">→</b>
          </Link>
        ))}
      </nav>
    </CmsShell>
  );
}
