import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@galung/auth";
import { CmsShell } from "../../components/cms-shell";
import { guides } from "../guides";

export default async function GuideDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const index = guides.findIndex((guide) => guide.id === id);
  if (index === -1) notFound();

  const guide = guides[index];
  const previous = guides[index - 1];
  const next = guides[index + 1];

  return (
    <CmsShell user={user} title={guide.title} breadcrumb="Panduan CMS">
      <Link className="guide-back" href="/panduan">← Semua panduan</Link>
      <article className="guide-detail panel">
        <span className="guide-number">{String(index + 1).padStart(2, "0")}</span>
        <p className="eyebrow">PANDUAN FITUR</p>
        <h1>{guide.title}</h1>
        <p className="guide-description">{guide.description}</p>
        {guide.access && <p className="guide-access">{guide.access}</p>}
        <section aria-labelledby="guide-steps">
          <h2 id="guide-steps">Langkah penggunaan</h2>
          <ol className="guide-steps">
            {guide.steps.map((step) => <li key={step}>{step}</li>)}
          </ol>
        </section>
        {guide.tip && <p className="guide-tip"><strong>Tips:</strong> {guide.tip}</p>}
      </article>
      <nav className="guide-pagination" aria-label="Panduan sebelumnya dan berikutnya">
        {previous ? <Link href={`/panduan/${previous.id}`}>← {previous.title}</Link> : <span />}
        {next ? <Link href={`/panduan/${next.id}`}>{next.title} →</Link> : <span />}
      </nav>
    </CmsShell>
  );
}
