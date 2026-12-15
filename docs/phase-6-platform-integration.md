# Phase 6 — Product, Portfolio, Download, Contact, and Dashboard Integration

Date: 15 December 2026

## Implemented data and access

- `Product` and `ProductTranslation` store published capabilities and bilingual content.
- `PortfolioProject`, `PortfolioTranslation`, and `PortfolioImage` store bilingual projects,
  category/year, cover media, and ordered galleries.
- `DownloadRelease` stores product, locale, platform, version, URL, checksum, file metadata,
  system requirements, installation steps, FAQ, and publication state.
- `ContactSubmission` stores validated contact form messages and inbox status.
- Existing content permissions govern product, portfolio, and release management. Contact inbox
  access requires `contact.manage`, granted to ADMIN by default.
- Media deletion checks prevent removal of product and portfolio cover/gallery references.

## Public behavior

- `/[locale]/products` and `/[locale]/products/[slug]` show published product data and SEO fields.
- `/[locale]/portfolio` and `/[locale]/portfolio/[slug]` show published projects, category/year,
  cover, and gallery. Search and category filters use published CMS data; listings are
  server-paginated.
- `/[locale]/articles` searches published title/excerpt, filters locale-valid CMS categories and
  tags, and paginates on the server.
- `/[locale]/download` shows only published releases for published products and matching locale.
  Download URLs must be HTTPS or same-origin `/downloads/` paths. Releases expose recorded system
  requirements, installation instructions, FAQ, file size, checksum, platform, and version.
- `/[locale]/contact` validates the form in browser and server, requires consent, uses a honeypot,
  limits messages to three per normalized email per hour, and stores accepted submissions in
  PostgreSQL. Replies open in the staff email client; no automated email delivery is claimed.
- Contact details/social links are read from Site Settings keys `site.contactEmail`,
  `site.contactPhone`, `site.contactAddress`, `site.socialInstagram`, `site.socialYouTube`,
  `site.socialLinkedIn`, and `site.socialFacebook`. Only validated email/phone values and HTTPS
  social URLs render publicly.
- `/translations` reports which of Indonesian and English records exist for pages, articles,
  products, and portfolio. It derives completion from stored locale records rather than fixture
  assumptions.
- Site Settings has grouped identity, contact, social, default SEO, and advanced key/value fields.
  The page and API require `settings.manage`.

## CMS-to-web revalidation

- The web app exposes `POST /api/revalidate`, protected by a server-only bearer
  `WEB_REVALIDATION_SECRET` of at least 32 characters. Missing or mismatched tokens receive 401.
- CMS mutations for pages, articles, products, portfolio, downloads, navigation, taxonomy, media,
  and site settings call `revalidatePublicWebsite()` after a successful database write.
- The helper uses `NEXT_PUBLIC_WEB_URL`, a five-second timeout, and does not roll back saved CMS data
  when the web app is unavailable. Configure the same secret in both deployments.
- Current public pages query CMS data dynamically. The invalidation also clears the root layout for
  route/data caching introduced in future changes.

## Dashboard

- Page, article, product, portfolio, media, audit activity, and latest-news data are queried from
  PostgreSQL.
- Activity/news range options are `7d`, `30d`, `90d`, and `all`.
- Page Views and Downloads are shown as unavailable until an analytics provider is configured.
  No chart values or growth percentages are invented.

## Isolated database E2E

Migration `0011_product_portfolio_download_contact` was applied to a newly created disposable
PostgreSQL 19 cluster on localhost. Playwright E2E verified:

1. Bilingual product create, publish, and public detail rendering.
2. Ten bilingual portfolio records, search, category filtering, page 2 pagination, and localized detail.
3. Thirteen published news records, title search, CMS category filtering, and page 2 pagination.
4. Download release validation (including HTTP URL rejection), publishing, and public platform/version/requirements rendering.
5. Public contact form UI/API submission, consent enforcement, honeypot, size validation, and persistence in Contact Inbox.
6. Contact status update, three-message hourly per-email limit, and Editor denial without `contact.manage` or `content.publish`.
7. Dashboard database counts, activity range filter, latest news, and analytics empty state.

The isolated database and test records were local and temporary. They were not production or
shared database records. The configured shared/Supabase database still reports migration 0011 as
pending; apply it through the controlled deployment migration pipeline before deploying these
features there.

## Evidence

Data-backed local E2E captures are labelled by filename with `-e2e`:

- CMS: dashboard, products, portfolio, downloads, and contact inbox.
- Public web: localized product/portfolio detail, download release, news search, and contact form.
- Run `apps/cms/scripts/phase6-platform-e2e.mjs` against a disposable PostgreSQL database with
  `PHASE6_ADMIN_EMAIL` and `PHASE6_ADMIN_PASSWORD` set.
- Run `apps/cms/scripts/phase6-platform-screenshots.mjs` against that same database to regenerate
  the captures.
