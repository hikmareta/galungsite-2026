# Fase 8 — Integrasi CMS, Publishing, dan Revalidation

Status: **COMPLETED — seluruh acceptance criteria lulus pada disposable staging environment.**

## Implementasi

- Website membaca halaman, artikel, kategori/tag, dan navigasi dari PostgreSQL yang dikelola CMS melalui server-side data access.
- Semua query publik memfilter `PUBLISHED`; draft hanya tersedia melalui halaman preview CMS yang memerlukan session dan permission `content.read`.
- Data CMS publik untuk page, article, taxonomy, dan navigation menggunakan `unstable_cache` dengan tag `cms:*` dan TTL lima menit.
- Endpoint `POST /api/revalidate` pada website:
  - hanya menerima bearer `WEB_REVALIDATION_SECRET` server-side dengan perbandingan constant-time;
  - menolak token/body tidak valid;
  - memiliki rate limit per sumber request;
  - menginvalidasi tag publik serta seluruh route publik yang relevan;
  - mengembalikan error generik tanpa stack trace.
- Semua mutation editorial, product, portfolio, download, media, taxonomy, navigation, settings, delete, dan restore revision memanggil revalidation setelah database write berhasil.
- CMS mencoba revalidation sampai tiga kali. Kegagalan dicatat melalui structured server log dan dikembalikan sebagai `revalidation.ok: false`; data yang sudah tersimpan tidak dibatalkan.
- CMS menampilkan feedback pemulihan ketika data tersimpan tetapi website publik belum berhasil di-revalidate.
- Preview halaman dan artikel memakai `force-dynamic`, authorization server-side, `robots: noindex`, `X-Robots-Tag`, dan `Cache-Control: private, no-store`.

## Acceptance matrix

| Kriteria                   | Status | Bukti                                                                                                 |
| -------------------------- | ------ | ----------------------------------------------------------------------------------------------------- |
| AC-8.1 Content integration | PASS   | `public-content.ts`, filter `PUBLISHED`/`isPublished`, phase5 editorial production E2E                |
| AC-8.2 Publishing workflow | PASS   | API Pages/Articles, preview, publish/update/unpublish, phase4 + phase8 production E2E                 |
| AC-8.3 Revalidation        | PASS   | endpoint auth smoke `401/401/200`, CMS response `revalidation.ok`, retries, targeted production E2E   |
| AC-8.4 Cache               | PASS   | cache tags/TTL/deduplication tests, pre-publish cache miss, publish/update/unpublish invalidation E2E |
| AC-8.5 Preview             | PASS   | authorization, latest draft, noindex/no-store, preview checks in phase4/phase5/phase8 E2E             |
| AC-8.6 API security        | PASS   | server RBAC, validation, constant-time token, rate limit, generic errors, E2E authorization           |
| AC-8.7 Reliability         | PASS   | retry exhaustion test, structured failure logs, persisted write ordering, dan UI recovery feedback    |

Status fase `COMPLETED` berdasarkan disposable staging E2E dengan PostgreSQL 19,
CMS, dan website berjalan sebagai dua production Next.js servers. Fallback
`notFound()` streaming pada Next.js dapat mengembalikan HTTP 200 setelah stream
dimulai; E2E memverifikasi invariant yang relevan: konten unpublished tidak
dirender dan response memiliki fallback/noindex.

## Pengujian

Automated checks yang dijalankan:

- `pnpm.cmd --filter @galung/cms test -- --run`
- `pnpm.cmd --filter @galung/web typecheck`
- `pnpm.cmd --filter @galung/cms typecheck`
- `pnpm.cmd --filter @galung/web lint`
- `pnpm.cmd --filter @galung/cms lint`
- `pnpm.cmd --filter @galung/database db:validate`
- `pnpm.cmd --filter @galung/database db:generate`
- Disposable PostgreSQL 19: migrations `0001`–`0012` applied successfully.
- Phase5 production editorial E2E: **1 passed**.
- Targeted production E2E (`phase4-workflow` + `phase8-publishing`): **2 passed**.

Test `apps/cms/test/phase8-integration.test.ts` dan
`apps/cms/test/phase8-web-runtime.test.ts` memverifikasi retry, server-only
secret header, rejection token/body invalid, cache deduplication, cache tags/TTL,
behavior saat revalidation belum dikonfigurasi, dan feedback editor. Local
production-server smoke test memverifikasi response `401` untuk token
missing/mismatch dan `200` untuk token valid.

Catatan: menjalankan seluruh directory Playwright tanpa file filter juga
menjadwalkan test phase3, phase4-page-builder, dan user-management. Test lintas
fase tersebut masih memiliki failure akibat perubahan phase7 concurrent dan
bukan bagian dari acceptance Fase 8; targeted phase4 workflow dan phase8
publishing lulus.

## Operational follow-up

1. Atur `WEB_REVALIDATION_SECRET` yang sama, minimal 32 karakter, pada kedua Vercel Project.
2. Terapkan migration melalui pipeline production terkontrol setelah approval deployment.
3. Verifikasi observability/log retention dan retry pada provider deployment.
