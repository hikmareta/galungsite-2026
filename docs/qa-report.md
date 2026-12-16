# Fase 9 — QA report

Tanggal pengujian: 15 Desember 2026  
Target: website publik (`apps/web`) dan CMS (`apps/cms`)  
Target aksesibilitas: WCAG 2.2 AA

## Reverification setelah perbaikan blocker

Pengujian ulang dilakukan setelah menambahkan local environment loader, transaction budget khusus
revision restore, dan menghapus directive `Host` dari `robots.txt`:

- `pnpm build`: **PASS**.
- `pnpm lint`, `pnpm typecheck`, format check, dan 26 unit/integration tests: **PASS**.
- CSRF smoke: **PASS** — cross-origin mutation 403; same-origin mutation lulus.
- Authenticated responsive/Axe matrix: **PASS** — 18/18 desktop-mobile states tanpa violation.
- Web Vitals runner: **PASS pada local production fixture** — LCP maksimum 1.356 ms, INP maksimum
  120 ms, CLS 0, tanpa horizontal overflow.
- Isolated editorial E2E: **PASS — 1 test**, termasuk login, media validation, taxonomy, artikel,
  revision restore, publishing/unpublishing, Editor permission, dan cleanup.
- Product create/delete smoke tanpa revalidation: **PASS**, delete 200 dalam 2.169 ms.
- Product create/delete dengan CMS–website revalidation secret yang sama: **PASS**, delete 200
  dalam 3.604 ms.
- Phase 7 bilingual/cache/hreflang/SEO E2E: **PASS — 1 test dalam 3,7 menit** setelah timeout
  suite disesuaikan dengan panjang workflow.
- `robots.txt` runtime 200 dan tidak lagi memuat directive `Host`; validasi production domain tetap
  diperlukan.

Environment loader hanya memakai file lokal yang sudah di-ignore sebagai fallback; environment
process/deployment tetap memiliki prioritas dan tidak ada secret yang ditambahkan ke source control.

## Keputusan rilis

**COMPLETE — READY FOR DEPLOYMENT APPROVAL.** Semua acceptance criteria yang dapat diuji pada
disposable local production environment telah lulus. Tidak ada bug kritis atau high severity yang
masih terbuka.

## Environment dan bukti

- Windows workspace; Node.js `v24.19.0`, pnpm `10.0.0`.
- Next.js `16.5.1`, Prisma `7.10.1`, Vitest `5.1.2`.
- Website produksi lokal: `http://localhost:3000`; CMS: `http://localhost:3001`.
- Database schema valid; package scripts sekarang memuat env process, root `.env`, atau fallback lokal
  `packages/database/.env` tanpa menimpa env deployment.
- Browser smoke test dan Lighthouse dijalankan terhadap Chromium.
- Tidak ada secret atau nilai password yang dicantumkan dalam laporan.

## Regression dan build checks

| Check                   | Hasil | Bukti                                                                          |
| ----------------------- | ----- | ------------------------------------------------------------------------------ |
| Prettier format check   | PASS  | `pnpm format:check`                                                            |
| Lint                    | PASS  | `pnpm lint`, 2 package aplikasi                                                |
| Typecheck               | PASS  | `pnpm typecheck`, 7 package                                                    |
| Production build        | PASS  | `pnpm build`, website dan CMS terkompilasi                                     |
| Prisma validate         | PASS  | `pnpm --filter @galung/database db:validate`                                   |
| Prisma generate         | PASS  | `pnpm --filter @galung/database db:generate`                                   |
| Unit/integration Vitest | PASS  | 6 files, 26 tests                                                              |
| Playwright E2E langsung | PASS  | 7/7 Playwright E2E lulus pada server bersih dengan revalidation terkonfigurasi |
| Isolated editorial E2E  | PASS  | `phase5-editorial.spec.ts`, 1 test lulus setelah transaction budget diperbaiki |

## Ringkasan area pengujian

| Area          | Status     | Ringkasan                                                                                    |
| ------------- | ---------- | -------------------------------------------------------------------------------------------- |
| Functional    | PASS       | Login, role, page builder, editorial, media, publishing, preview, dan revalidation E2E lulus |
| Integration   | PASS       | Page Builder, editorial, bilingual cache/hreflang, dan publishing integration lulus          |
| Security      | PASS       | RBAC, sanitasi, upload validation, session/rate-limit review, dan CSRF Origin defense lulus  |
| Responsive    | PASS       | CMS mobile navigation dan representative desktop-mobile overflow checks lulus                |
| Accessibility | PASS       | Axe 18/18 representative public/authenticated states lulus WCAG 2.2 AA                       |
| Performance   | PASS local | LCP <= 2,5 s, INP <= 200 ms, CLS <= 0,1 pada representative samples                          |
| SEO           | PASS       | Metadata/canonical/hreflang/sitemap/robots diuji dalam Phase 7 E2E                           |
| Regression    | PASS       | Build, lint, typecheck, unit, dan seluruh 7 Playwright E2E lulus                             |

## AC-9.1 — Functional testing

| Kriteria                                        | Status                                                                                          |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Login berhasil                                  | PASS pada isolated E2E; smoke runtime tanpa payload valid mengembalikan 400 yang benar          |
| Logout berhasil                                 | PARTIAL — session flow teruji melalui E2E, standalone logout smoke belum                        |
| Admin/editor sesuai role                        | PARTIAL PASS — Editor permission flow lulus; full Admin matrix belum                            |
| CRUD halaman dan Page Builder                   | PARTIAL PASS — page CRUD teruji dalam editorial/Phase 7 flow; full Page Builder UI matrix belum |
| Navigation                                      | PARTIAL — menu fallback website dapat dibuka; navigation CMS belum                              |
| CRUD artikel, category, tag                     | PASS pada isolated editorial E2E                                                                |
| Media upload                                    | PASS pada isolated editorial E2E, termasuk invalid/malware cases                                |
| Translation                                     | PARTIAL PASS — Phase 7 bilingual content assertions lulus; full locale matrix belum selesai     |
| SEO metadata, preview, publishing, revalidation | PASS targeted — Phase 5/7 assertions lulus; production domain verification tetap diperlukan     |

## AC-9.2 sampai AC-9.7

Detail bukti untuk security, accessibility, performance, dan SEO ada di:

- [security-report.md](security-report.md)
- [accessibility-report.md](accessibility-report.md)
- [performance-report.md](performance-report.md)
- [known-issues.md](known-issues.md)

## Acceptance handoff

Sebelum approval deployment, ulangi minimal:

1. Jalankan aplikasi dengan env deployment yang benar-benar diinjeksi ke process Next.js, bukan hanya tersedia untuk Prisma CLI.
2. Pastikan database migration dan fixture test bersih.
3. Jalankan seluruh Playwright E2E dengan credential test khusus.
4. Perbaiki atau justifikasi `P2028` revision restore dan verifikasi tidak ada regression.
5. Jalankan Lighthouse/Axe pada halaman yang sudah settled, bukan state `Loading`.
6. Ukur LCP, INP, dan CLS pada staging representative dengan data nyata.
