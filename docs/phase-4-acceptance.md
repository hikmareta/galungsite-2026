# PHASE ACCEPTANCE REPORT

Project: Galung
Phase: Fase 4 — Page Builder dan Navigation Management
Date: 2026-12-13

Overall Status: **COMPLETED**

## Acceptance Criteria

- AC-4.1:
  Status: **PASS**
  Evidence: Playwright pada PostgreSQL lokal terisolasi menguji create/edit/delete melalui CMS, konflik slug per locale, status, timestamps, dan `publishedAt`.
  Notes: Semua 7 migration termasuk `0007_page_builder_navigation` telah diterapkan pada database target.

- AC-4.2:
  Status: **PASS**
  Evidence: Playwright menguji tambah/edit/reorder melalui builder; semua 12 jenis section disimpan dan dibaca kembali dari PostgreSQL. Vitest menguji konfigurasi tidak valid ditolak.
  Notes: Data section tetap terstruktur dalam page translation; tidak ada raw HTML/JavaScript.

- AC-4.3:
  Status: **PASS**
  Evidence: Playwright merender seluruh section di preview draft dan website publik serta memeriksa overflow pada viewport 390px. Vitest menguji escaping markup, URL berbahaya, section tak dikenal, dan 12 renderer.
  Notes: Rich text dirender sebagai teks React; URL media dibatasi ke path internal atau HTTP(S).

- AC-4.4:
  Status: **PASS**
  Evidence: Playwright memverifikasi draft terbaru setelah update, preview tanpa index, akses Admin/Editor, dan redirect pengguna anonim ke login.
  Notes: Page/preview data authorization diperiksa di server melalui session dan permission `content.read`.

- AC-4.5:
  Status: **PASS**
  Evidence: Playwright memverifikasi publish menampilkan halaman publik, unpublish mengembalikan 404, timestamp publikasi tersimpan, dan audit event `PUBLISH`/`UPDATE` tercatat.
  Notes: Workflow diuji pada database lokal terisolasi yang sudah menggunakan migration target.

- AC-4.6:
  Status: **PASS**
  Evidence: Playwright menguji menu dengan child sebelum parent, submenu publik, external link, target internal terbit, dan penolakan URL berbahaya, internal target hilang, siklus parent, serta parent beda bahasa melalui endpoint item.
  Notes: Endpoint collection dan endpoint item memakai validasi tautan yang sama. Reorder tidak lagi mensyaratkan parent berada sebelum child dalam payload.

- AC-4.7:
  Status: **PASS**
  Evidence: Editor E2E dapat membuka Pages/Navigation, membuat halaman/menu, preview, dan menerima 403 pada Users. Pemeriksaan role database target memastikan Admin memiliki permission penuh dan Editor memiliki `content.delete` serta `navigation.manage`.
  Notes: Permission Editor disinkronkan pada database target tanpa menjalankan ulang bootstrap Admin seed.

## Implementation

New Files: Section schema/validator, renderer bersama, CMS navigation manager dan menu-delete API, CMS preview route, route website bilingual untuk pages/articles, migration `0007_page_builder_navigation`, unit test page builder, dan dokumen fase.

Modified Files: API CMS pages/navigation, UI Pages/Navigation, Prisma schema/client/seed, shared UI/types, website routes/config/dependencies, Vercel build config, lockfile, README, serta dokumentasi architecture/environment.

Deleted Files: Tidak ada.

## Tests

CMS Vitest: **PASS**, 2 test files, 7 tests.

Playwright E2E: **PASS**, 2 test pada PostgreSQL lokal terisolasi. Uji mencakup CRUD, bilingual slug, seluruh section, preview, publication/audit, submenu/navigation, authorization Admin/Editor, dan responsive 390px.

Playwright E2E user-management lama tidak dijalankan; test fase ini membuat fixture sendiri pada database lokal terisolasi.

## Build

CMS production build: **PASS**. Website production build: **PASS**.

## Lint

CMS ESLint: **PASS**. Website ESLint: **PASS**.

## Typecheck

CMS, website, dan database package: **PASS**. Prisma schema validation: **PASS**.

## Security

Page dan navigation mutation serta preview memeriksa permission server. Renderer tidak menjalankan HTML/JavaScript dari database. Kedua jalur mutasi MenuItem memvalidasi URL, locale parent, dan siklus tree.

## Accessibility

Builder CMS dan website diuji di viewport 390px tanpa horizontal overflow; kontrol builder memiliki label dan focus-visible state. Audit screen-reader belum dilakukan.

## Performance

Build produksi lulus. `getPublishedArticles` mengambil hingga 24 body artikel penuh pada setiap halaman publik, termasuk halaman yang tidak memiliki section Article Listing. Pemeriksaan link internal juga melakukan query database berurutan per item menu.

## Known Issues

- Screen-reader audit belum dilakukan.
- Vercel application deployment tidak dilakukan dalam pekerjaan ini.
- Saat setup test awal, tiga login gagal mengenai server CMS lama di port 3001. Satu `LoginAttempt` untuk email test ditemukan dan dibersihkan secara targeted. Tidak ada konten yang berubah.

## Blocked Items

- Tidak ada acceptance criterion fase ini yang masih blocked setelah schema dan permission database disinkronkan.

## Technical Decisions

- Status fase tidak dianggap lulus berdasarkan build atau implementasi saja.
- Migration aditif `0007_page_builder_navigation` diterapkan ke database target.
- Permission Editor disinkronkan secara targeted; bootstrap Admin tidak dijalankan ulang.
- E2E dilakukan pada PostgreSQL lokal terisolasi agar fixture tidak mengubah data konten database target.

## Documentation

README, architecture, deployment/environment, dan laporan ini diperbarui.

## Next Phase Readiness

**READY.** AC-4.1 sampai AC-4.7 lulus berdasarkan implementasi, E2E lokal terisolasi, build, dan verifikasi schema/permission database target. Fase berikutnya belum dimulai.
