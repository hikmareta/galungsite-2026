# PHASE ACCEPTANCE REPORT

Project: Galung  
Phase: Fase 5 — Artikel, kategori, tag, dan Media Library  
Date: 14 Desember 2026

Overall Status: **COMPLETE WITH SECURITY LIMITATION**

## Acceptance Criteria

- AC-5.1:
  Status: **PASS**
  Evidence: Playwright membuktikan create/edit/delete, draft, preview, publish/unpublish, author, slug bilingual, excerpt, featured image, publication date, related articles, audit, dan persistensi PostgreSQL.
  Notes: CMS UI dan API sama-sama diuji.

- AC-5.2:
  Status: **PASS**
  Evidence: Rich text heading, paragraph, bold, italic, link, ordered list, quote, image, dan caption disimpan lalu dibaca kembali. Script/event handler ditolak. Vitest mencakup sanitasi konten dan validasi PDF aktif.
  Notes: Sanitasi berlangsung ketika menulis, restore, dan merender konten.

- AC-5.3:
  Status: **PASS**
  Evidence: E2E menguji create/edit, slug unik, validasi server, relasi artikel, delete yang masih berelasi ditolak, delete setelah relasi dilepas, dan filter publik.
  Notes: Constraint unique berada di PostgreSQL.

- AC-5.4:
  Status: **PASS**
  Evidence: E2E menguji create/edit, slug unik, validasi server, banyak tag pada artikel, penghapusan aman, dan filter tag publik bilingual.
  Notes: Hak Editor diuji melalui session terautentikasi.

- AC-5.5:
  Status: **PASS**
  Evidence: E2E berhasil memakai Supabase Storage production secara langsung: upload PNG public, PNG private, dan PDF private; public read, private signed download, soft delete, object removal, dan cleanup fixture berhasil.
  Notes: Bucket production disesuaikan ke MIME allowlist aplikasi dan batas 4 MiB. Batas upload CMS 4 MiB agar request multipart muat pada batas body Vercel Free 4.5 MiB. ClamAV tidak dikonfigurasi; pemindaian malware umum tidak tersedia.

- AC-5.6:
  Status: **PASS**
  Evidence: E2E memeriksa filename, byte size, MIME, SHA-256, alt text, caption, waktu upload, pembuatan folder, pemindahan media, dan penghapusan folder setelah kosong. Data metadata diverifikasi di PostgreSQL.
  Notes: Metadata/folder diuji dengan storage test double; integrasi object storage production diverifikasi pada AC-5.5.

- AC-5.7:
  Status: **PASS**
  Evidence: E2E memeriksa revision sequence, aktor/waktu/snapshot, restore revision, pembuatan revision baru saat restore, dan hasil konten yang dipulihkan.
  Notes: Restore menggunakan permission update dan permission publish jika snapshot memulihkan publikasi.

- AC-5.8:
  Status: **PASS**
  Evidence: E2E production memeriksa private signed URL dan object storage; E2E juga memeriksa 403 tanpa session, MIME/extension/signature, SVG, EICAR, PDF active content, serta proteksi referensi media artikel/halaman.
  Notes: EICAR dan PDF aktif ditolak oleh validasi statis. ClamAV tidak aktif, jadi file yang valid tetapi mengandung malware lain tidak dipindai dan bisa lolos. Jika scanner dikonfigurasi, upload fail closed saat scanner tak tersedia.

## Implementation

CMS editorial workflow, Media Library, folder/metadata, secure preview, revision restore, dan website artikel bilingual sudah terhubung ke PostgreSQL. Media tersimpan melalui Supabase Storage adapter; private object hanya diterbitkan melalui signed URL terautentikasi.

New Files:

- API dan UI artikel, folder media, preview artikel, serta test E2E editorial.
- `apps/cms/lib/media-validation.ts` dan tes validasi konten/media.
- ClamAV INSTREAM client dan test doubles Supabase Storage/ClamAV untuk E2E.
- Migration `0008_editorial_media_library`, `0009_related_posts_join_table`, dan `0010_private_media_nullable_url`.
- Runner E2E yang dapat direproduksi di `scripts/phase5-e2e.mjs`.

Modified Files:

- API media/revisions/taxonomy, UI CMS, route artikel bilingual, shared database client/pool, dokumentasi, dan E2E workflow.

Deleted Files: Tidak ada.

## Tests

- CMS Vitest: **PASS**, 4 test files, 15 tests.
- E2E Fase 5 lokal: **PASS**, 1 Playwright test dengan Supabase Storage dan ClamAV test doubles.
- E2E Fase 5 production: **PASS**, 1 Playwright test pada database dan Supabase Storage production; ClamAV tidak dikonfigurasi.
- E2E mencakup upload public/private, PDF private sebagai unduhan, signed preview, validasi EICAR/PDF aktif, batas ukuran, soft delete/object removal, metadata/folder, page/article reference protection, revision restore, artikel, filter publik, dan Editor.
- Cleanup E2E diverifikasi: kategori, tag, artikel, media, folder, page, audit/revision fixture, dan user tes tidak tersisa.

## Build

CMS production build: **PASS**. Website production build: **PASS**.

## Lint

CMS ESLint: **PASS**. Website ESLint: **PASS**.

## Typecheck

CMS, website, dan database package: **PASS**. Prisma schema validation: **PASS**.

## Security

Server-side RBAC diterapkan pada mutasi media, folder, artikel, taxonomy, dan revisions. Upload memeriksa ukuran, MIME, ekstensi, signature container, nama file, signature EICAR/ClamAV, dan action PDF (termasuk Flate stream). PDF disimpan private sebagai octet-stream. Artikel dan halaman yang merujuk media mencegah penghapusan. Private bucket memerlukan session/permission dan signed URL berumur 10 menit.

## Accessibility

Kontrol editorial memiliki label dan nama aksesibel; layout menyediakan breakpoint mobile. E2E Fase 5 memeriksa CMS UI create artikel. Audit screen reader belum dilakukan.

## Performance

Production builds lulus. Prisma pool dibatasi secara default dua koneksi per proses agar sesuai dengan Supabase Session Pooler. E2E ke PostgreSQL remote masih dibatasi latensi jaringan.

## Known Issues

- ClamAV production belum dikonfigurasi. Upload memakai validasi statis, yang tidak menjamin deteksi semua malware.
- Full E2E fase sebelumnya belum seluruhnya stabil pada PostgreSQL remote.
- Screen-reader audit belum dilakukan.

## Blocked Items

- Audit screen-reader belum dilakukan.

## Technical Decisions

- Migration `0008`–`0010` diterapkan ke database yang dikonfigurasi setelah instruksi eksplisit pengguna.
- `0009` menyelaraskan nama join table many-to-many dengan Prisma.
- `0010` membuat `Media.url` nullable untuk object private yang memakai signed URL.
- Transaksi artikel memakai nested writes dan batas waktu memadai untuk latency database.
- Pool PostgreSQL default dua koneksi per proses; dapat diatur dengan `DATABASE_POOL_MAX` (1–10).
- Test storage memakai double protokol lokal dan tidak memerlukan secret production.
- Test malware scanner memakai ClamAV INSTREAM protocol double untuk membuktikan alur clean/infected. ClamAV production tidak aktif; deployment saat ini memakai validasi statis.
- Dynamic rendering halaman login memungkinkan hidrasi client script dengan CSP nonce di production.

## Documentation

README, architecture, environment variables, dan laporan acceptance diperbarui.

## Next Phase Readiness

**READY WITH SECURITY LIMITATION.** AC-5.1–AC-5.8 PASS. Alur upload production sudah diverifikasi terhadap Supabase Storage production. ClamAV tidak dikonfigurasi, sehingga file valid tidak mendapat pemindaian malware umum; tambahkan scanner sebelum mengandalkan deteksi malware menyeluruh.
