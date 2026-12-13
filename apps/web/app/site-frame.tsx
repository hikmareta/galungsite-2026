import Link from "next/link";
import { db } from "@galung/database";

type MenuEntry = { id: string; parentId: string | null; label: string; href: string; sortOrder: number };
type SiteMenu = { key: string; items: MenuEntry[] };
function nestedItems(items: MenuEntry[], parentId: string | null = null): React.ReactNode {
  const children = items.filter((item) => item.parentId === parentId).sort((a, b) => a.sortOrder - b.sortOrder);
  if (!children.length) return null;
  return <ul>{children.map((item) => <li key={item.id}><Link href={item.href}>{item.label}</Link>{nestedItems(items, item.id)}</li>)}</ul>;
}

export async function SiteFrame({ children, locale }: { children: React.ReactNode; locale: "id" | "en" }) {
  let menus: SiteMenu[] = [];
  let englishHome: { slug: string } | null = null;
  try {
    const [menuRows, homeTranslation] = await Promise.all([
      db.menu.findMany({ where: { key: { in: ["main", "footer"] } }, include: { items: { where: { locale }, orderBy: { sortOrder: "asc" } } } }),
      db.pageTranslation.findFirst({ where: { locale: "en", page: { key: "home", status: "PUBLISHED" } }, select: { slug: true } }),
    ]);
    menus = menuRows;
    englishHome = homeTranslation;
  } catch {
    console.error("[Galung web] Navigation lookup failed; rendering page without database navigation.");
  }
  const main = menus.find((menu) => menu.key === "main");
  const footer = menus.find((menu) => menu.key === "footer");
  return <div className="site-frame">
    <header className="site-header"><Link className="site-brand" href="/">galung<span>.</span></Link>{main && <nav aria-label={locale === "id" ? "Navigasi utama" : "Main navigation"}>{nestedItems(main.items)}</nav>}<div className="language-links"><Link href="/">ID</Link>{englishHome && <Link href={`/en/${englishHome.slug}`}>EN</Link>}</div></header>
    <main>{children}</main>
    <footer className="site-footer"><Link className="site-brand" href="/">galung<span>.</span></Link>{footer && <nav aria-label={locale === "id" ? "Navigasi footer" : "Footer navigation"}>{nestedItems(footer.items)}</nav>}<small>© {new Date().getFullYear()} Galung</small></footer>
  </div>;
}
