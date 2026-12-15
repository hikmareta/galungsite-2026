import { notFound } from "next/navigation";
import type { SessionUser } from "@galung/auth";
import { CmsShell } from "../components/cms-shell";
import { PagesPanel } from "../pages/pages-panel";
import { MediaLibraryPanel } from "../media/media-panel";
import { ProductPanel } from "../products/product-panel";
import { PortfolioPanel } from "../portfolio/portfolio-panel";
import { DownloadPanel } from "../downloads/download-panel";
import { ContactsPanel } from "../contacts/contacts-panel";

export const dynamic = "force-dynamic";

const previewUser: SessionUser = {
  id: "visual-review",
  name: "Galung Design Review",
  email: "design-review@local.invalid",
  roles: ["ADMIN"],
  permissions: [
    "content.read",
    "content.create",
    "content.update",
    "content.delete",
    "content.publish",
    "media.manage",
    "users.manage",
    "roles.manage",
    "settings.manage",
    "navigation.manage",
    "audit.read",
    "contact.manage",
  ],
};

const previewPage = {
  id: "preview-home",
  key: "home",
  status: "DRAFT" as const,
  createdAt: new Date("2026-12-14T08:00:00.000Z"),
  updatedAt: new Date("2026-12-14T10:30:00.000Z"),
  publishedAt: null,
  translations: [
    {
      id: "preview-home-id",
      locale: "id" as const,
      title: "Music Beyond Sound",
      slug: "home",
      description: "Galung — musik dapat dipelajari dan dinikmati bersama.",
      sections: [
        {
          type: "hero" as const,
          data: {
            eyebrow: "MUSIK UNTUK SEMUA",
            heading: "Music Beyond Sound",
            body: "Visual music platform for Angklung ensembles.",
            image: "/galung-development-hero.webp",
            imageAlt: "Pratinjau aset visual Galung",
            buttonLabel: "Jelajahi fitur",
            buttonHref: "/id/fitur",
          },
        },
        {
          type: "feature-cards" as const,
          data: {
            heading: "Music, Inclusion, Together",
            cards: [{ title: "Visual", body: "Panduan ritme yang mudah diikuti." }],
          },
        },
      ],
    },
  ],
};

const previewMedia = [
  {
    id: "preview-media-1",
    filename: "galung-hero-preview.webp",
    originalFilename: "galung-hero-preview.webp",
    url: "/galung-development-hero.webp",
    mimeType: "image/webp",
    size: 110358,
    checksum: "visual-review",
    altText: "Pratinjau aset visual Galung",
    caption: "Contoh visual review lokal",
    createdAt: "2026-12-14T10:30:00.000Z",
    bucket: "public-media",
    folderId: "preview-folder",
    uploader: { name: "Design Review" },
    folder: { id: "preview-folder", name: "Homepage", parentId: null },
  },
];

const previewFolders = [
  {
    id: "preview-folder",
    name: "Homepage",
    parentId: null,
    _count: { media: 1, children: 0 },
  },
];

const previewProduct = {
  id: "preview-product",
  key: "galung",
  status: "DRAFT",
  featuredImageId: "preview-media-1",
  featuredImage: { id: "preview-media-1", filename: "galung-product-preview.webp" },
  translations: [
    {
      locale: "id" as const,
      title: "Galung Software",
      slug: "galung-software",
      tagline: "Musik visual untuk semua",
      description: "Platform musik visual untuk ensemble angklung dan pembelajaran bersama.",
      features: ["Panduan visual", "Mode ensemble"],
      howItWorks: ["Pilih lagu", "Ikuti panduan visual"],
      useCases: ["Sekolah", "Komunitas musik"],
      seoTitle: null,
      seoDescription: null,
    },
  ],
  releases: [
    { id: "preview-release", platform: "windows", version: "Preview only", isPublished: false },
  ],
};

const previewProject = {
  id: "preview-portfolio",
  status: "DRAFT",
  category: "Music education",
  year: 2026,
  coverImageId: "preview-media-1",
  translations: [
    {
      locale: "id" as const,
      title: "Belajar Angklung Bersama",
      slug: "belajar-angklung-bersama",
      excerpt: "Project preview",
      description: "Contoh project untuk meninjau tata letak editor portfolio.",
      seoTitle: null,
      seoDescription: null,
    },
  ],
  gallery: [
    {
      mediaId: "preview-media-1",
      altText: "Preview image",
      caption: null,
      media: {
        id: "preview-media-1",
        filename: "galung-preview.webp",
        url: "/galung-development-hero.webp",
        altText: "Preview image",
      },
    },
  ],
};

const previewRelease = {
  id: "preview-download",
  productId: "preview-product",
  locale: "id" as const,
  platform: "windows",
  version: "1.0.0-preview",
  downloadUrl: "https://downloads.example.invalid/galung-preview",
  fileName: "galung-preview-installer.exe",
  sizeBytes: null,
  checksum: null,
  systemRequirements: ["Windows 10 atau lebih baru"],
  installationGuide: ["Unduh installer setelah rilis dipublikasikan."],
  faq: [],
  releaseNotes: "Fixture visual, bukan rilis download.",
  isPublished: false,
  releasedAt: null,
  product: {
    id: "preview-product",
    key: "galung",
    translations: [{ locale: "id", title: "Galung Software" }],
  },
};

const previewContact = {
  id: "preview-contact",
  name: "Sahabat Galung",
  email: "preview@example.invalid",
  subject: "Pertanyaan tentang kolaborasi",
  message: "Saya ingin mengetahui pilihan kolaborasi untuk workshop musik visual.",
  consent: true,
  status: "NEW" as const,
  createdAt: "2026-12-14T10:30:00.000Z",
  managedBy: null,
};

function DashboardPreview() {
  return (
    <>
      <div className="welcome-row">
        <div>
          <p className="eyebrow">OVERVIEW</p>
          <h1>Welcome back, Admin</h1>
          <p className="muted">A quick view of Galung content and activity.</p>
        </div>
        <span className="badge">Preview data</span>
      </div>
      <section className="metric-grid" aria-label="Preview metric cards">
        {[
          ["Pages", "24", "18 published", "pages"],
          ["Articles", "48", "32 published", "articles"],
          ["Drafts", "12", "Pages and articles", "activity"],
          ["Media assets", "126", "Stored files", "media"],
        ].map(([label, value, hint, icon]) => (
          <article className="metric-card" key={label}>
            <span className="metric-icon" aria-hidden="true">
              {icon === "pages" ? "▤" : icon === "articles" ? "▧" : icon === "media" ? "▣" : "◷"}
            </span>
            <p>{label}</p>
            <strong>{value}</strong>
            <small>{hint}</small>
          </article>
        ))}
      </section>
      <div className="dashboard-columns">
        <section className="panel analytics-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">INSIGHTS</p>
              <h2>Website Analytics</h2>
            </div>
            <span className="badge">Not connected</span>
          </div>
          <div className="analytics-empty">
            <span aria-hidden="true">⌁</span>
            <div>
              <strong>Analytics will appear here</strong>
              <p className="muted">
                This empty state is shown until a verified analytics source is connected.
              </p>
            </div>
          </div>
        </section>
        <section className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">ACTIVITY</p>
              <h2>Recent activity</h2>
            </div>
            <span>View all →</span>
          </div>
          {["News article published", "Homepage updated", "Media uploaded"].map((item, index) => (
            <div className="activity-row" key={item}>
              <span className="avatar">{["N", "H", "M"][index]}</span>
              <div>
                <strong>{item}</strong>
                <small>{index + 1}h ago · Design Review Preview</small>
              </div>
            </div>
          ))}
        </section>
      </div>
      <div className="dashboard-columns">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">CONTENT OVERVIEW</p>
              <h2>Content at a glance</h2>
            </div>
          </div>
          {[
            ["Pages", "24"],
            ["Articles", "48"],
            ["Portfolio projects", "—"],
            ["Media assets", "126"],
          ].map(([label, value]) => (
            <div className="list-row" key={label}>
              <strong>{label}</strong>
              <strong>{value}</strong>
            </div>
          ))}
        </section>
        <section className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">EDITORIAL</p>
              <h2>Latest News</h2>
            </div>
            <span>View all →</span>
          </div>
          {[
            "Angklung at the world music education summit",
            "A visual guide for ensemble practice",
            "Community workshop in Bandung",
          ].map((title) => (
            <div className="dashboard-news-row" key={title}>
              <span className="dashboard-news-placeholder">G</span>
              <span>
                <strong>{title}</strong>
                <small>Preview article · 14 Dec 2026</small>
              </span>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}

export default async function DesignReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ screen?: string }>;
}) {
  if (process.env.NODE_ENV !== "development") notFound();
  const { screen = "dashboard" } = await searchParams;
  const validScreens = [
    "dashboard",
    "page-editor",
    "media",
    "products",
    "portfolio",
    "downloads",
    "contacts",
  ] as const;
  const validScreen = validScreens.includes(screen as (typeof validScreens)[number])
    ? (screen as (typeof validScreens)[number])
    : "dashboard";
  const pageTitle = {
    dashboard: "Dashboard",
    "page-editor": "Page Editor",
    media: "Media Library",
    products: "Products",
    portfolio: "Portfolio",
    downloads: "Downloads",
    contacts: "Contact Inbox",
  }[validScreen];
  const breadcrumb = {
    dashboard: "Dashboard",
    "page-editor": "Pages",
    media: "Media Library",
    products: "Products",
    portfolio: "Portfolio",
    downloads: "Downloads",
    contacts: "Contact Inbox",
  }[validScreen];

  return (
    <CmsShell user={previewUser} title={pageTitle} breadcrumb={breadcrumb}>
      <aside className="design-review-notice" role="note">
        <strong>Development visual review</strong>
        <span>
          Sample fixture only. This route is available in development and is not part of the
          production CMS.
        </span>
        <nav aria-label="Choose preview screen">
          <a href="?screen=dashboard">Dashboard</a>
          <a href="?screen=page-editor">Page Editor</a>
          <a href="?screen=media">Media Library</a>
          <a href="?screen=products">Products</a>
          <a href="?screen=portfolio">Portfolio</a>
          <a href="?screen=downloads">Downloads</a>
          <a href="?screen=contacts">Contacts</a>
        </nav>
      </aside>
      {validScreen === "dashboard" && <DashboardPreview />}
      {validScreen === "page-editor" && (
        <>
          <p className="eyebrow">CONTENT</p>
          <h1>Pages</h1>
          <p className="muted">Build and arrange a published page.</p>
          <PagesPanel
            initialPages={[previewPage]}
            initialSelectionId={previewPage.id}
            canCreate={false}
            canUpdate={false}
            canDelete={false}
            canPublish={false}
          />
        </>
      )}
      {validScreen === "media" && (
        <>
          <MediaLibraryPanel
            initialMedia={previewMedia}
            initialFolders={previewFolders}
            initialPreview={{ "preview-media-1": "/galung-development-hero.webp" }}
          />
        </>
      )}
      {validScreen === "products" && (
        <>
          <p className="eyebrow">PRODUCT MANAGEMENT</p>
          <h1>Products</h1>
          <p className="muted">Development-only product fixture.</p>
          <ProductPanel
            initialProducts={[previewProduct]}
            media={[
              {
                id: "preview-media-1",
                filename: "galung-product-preview.webp",
                altText: "Laptop showing an abstract visual music interface",
              },
            ]}
            canCreate
            canUpdate
            canDelete
            canPublish
          />
        </>
      )}
      {validScreen === "portfolio" && (
        <>
          <p className="eyebrow">PROJECT MANAGEMENT</p>
          <h1>Portfolio</h1>
          <p className="muted">Development-only project fixture.</p>
          <PortfolioPanel
            initialProjects={[previewProject]}
            media={[
              {
                id: "preview-media-1",
                filename: "galung-project-preview.webp",
                altText: "Illustrative portfolio preview",
              },
            ]}
            canCreate
            canUpdate
            canDelete
            canPublish
          />
        </>
      )}
      {validScreen === "downloads" && (
        <>
          <p className="eyebrow">RELEASE MANAGEMENT</p>
          <h1>Downloads</h1>
          <p className="muted">
            The sample release is not a real download and cannot be published.
          </p>
          <DownloadPanel
            initialReleases={[previewRelease]}
            products={[
              {
                id: "preview-product",
                key: "galung",
                translations: [{ locale: "id", title: "Galung Software" }],
              },
            ]}
            canCreate
            canUpdate
            canDelete
            canPublish
          />
        </>
      )}
      {validScreen === "contacts" && (
        <>
          <p className="eyebrow">INBOX</p>
          <h1>Contact messages</h1>
          <p className="muted">Development-only fictional contact fixture.</p>
          <ContactsPanel initialSubmissions={[previewContact]} />
        </>
      )}
    </CmsShell>
  );
}
