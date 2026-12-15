# Phase 6 — Visual Review

Date: 15 December 2026

## Reference comparison

The public fallback was reviewed against the supplied reference composition:

- Warm cream and ivory dominate the page.
- Forest green is reserved for the final CTA and dark editorial surfaces.
- Playfair Display carries the large statement and section headings.
- Manrope carries navigation, body copy, metadata, and controls.
- Hero image sits on the right with negative space for the headline.
- Gold is used as a restrained accent for emphasis and CTA details.
- Four value cards are arranged in a clear editorial strip.
- Mobile uses a single column, a compact menu control, and touch-sized CTA.
- CMS login uses the same cream, ivory, gold, and Deep Green identity.

The local database has no valid password in this workspace. Development-only review routes now
provide clearly labelled sample fixtures to review the full homepage composition, CMS dashboard,
Page Editor, and Media Library without creating content in the production database. The CMS
visual-review route returns not-found in production.

## Screenshots

- [Desktop 1440 × 900](evidence/phase-6-web.png)
- [Laptop 1366 × 768](evidence/phase-6-web-laptop.png)
- [Tablet 768 × 1024](evidence/phase-6-web-tablet.png)
- [Mobile 390 × 844](evidence/phase-6-web-mobile.png)
- [CMS login desktop](evidence/phase-6-cms-login.png)
- [CMS login mobile](evidence/phase-6-cms-login-mobile.png)
- [Homepage design review](evidence/phase-6-web-design-review.png)
- [Homepage mobile design review](evidence/phase-6-web-design-review-mobile.png)
- [Products empty state](evidence/phase-6-web-products-empty.png)
- [Portfolio empty state](evidence/phase-6-web-portfolio-empty.png)
- [Download empty state](evidence/phase-6-web-download-empty.png)
- [Contact form](evidence/phase-6-web-contact.png)
- [Contact form mobile](evidence/phase-6-web-contact-mobile.png)
- [Products mobile](evidence/phase-6-web-products-empty-mobile.png)
- [Portfolio mobile](evidence/phase-6-web-portfolio-empty-mobile.png)
- [Download mobile](evidence/phase-6-web-download-empty-mobile.png)
- [CMS dashboard mobile](evidence/phase-6-cms-dashboard-mobile.png)
- [CMS dashboard](evidence/phase-6-cms-dashboard.png)
- [CMS Page Editor](evidence/phase-6-cms-page-editor.png)
- [CMS Page Editor mobile](evidence/phase-6-cms-page-editor-mobile.png)
- [CMS Page Editor SEO tab](evidence/phase-6-cms-page-editor-seo.png)
- [CMS Page Editor Settings tab](evidence/phase-6-cms-page-editor-settings.png)
- [CMS Media Library](evidence/phase-6-cms-media-library.png)
- [CMS Media Library mobile](evidence/phase-6-cms-media-library-mobile.png)
- [CMS Media detail drawer](evidence/phase-6-cms-media-detail.png)
- [Database-backed CMS dashboard E2E](evidence/phase-6-cms-dashboard-e2e.png)
- [Database-backed Products editor E2E](evidence/phase-6-cms-products-e2e.png)
- [Database-backed Portfolio editor E2E](evidence/phase-6-cms-portfolio-e2e.png)
- [Database-backed Downloads editor E2E](evidence/phase-6-cms-downloads-e2e.png)
- [Database-backed Contact inbox E2E](evidence/phase-6-cms-contacts-e2e.png)
- [Published product E2E](evidence/phase-6-web-product-e2e.png)
- [Published portfolio E2E](evidence/phase-6-web-portfolio-e2e.png)
- [Published download E2E](evidence/phase-6-web-download-e2e.png)
- [Published news search E2E](evidence/phase-6-web-news-search-e2e.png)
- [Contact form E2E](evidence/phase-6-web-contact-e2e.png)

The `-e2e` screenshots show records created only in the disposable local PostgreSQL E2E database;
they are not production or real Galung content.

Screenshots are reproducible with:

```text
cd apps/cms
pnpm exec node scripts/phase6-screenshots.mjs
```

The script accepts `PHASE6_WEB_URL` and `PHASE6_CMS_URL` for production or preview servers.
Database-backed screenshots were captured against a disposable PostgreSQL 19 test cluster with
labelled E2E fixture records; those records are not production content.
