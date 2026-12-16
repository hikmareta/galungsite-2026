# Fase 9 — Security report

Tanggal: 15 Desember 2026  
Metode: source review, safe unauthenticated requests, browser network/header inspection, dan isolated E2E. Tidak dilakukan destructive testing atau brute force terhadap layanan eksternal.

## Hasil ringkas

| Kontrol               | Status                        | Bukti                                                                                                              |
| --------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Authentication bypass | PARTIAL PASS                  | `/dashboard` dan route CMS protected mengarah ke `/login`; API anonim mengembalikan 401/403                        |
| Authorization bypass  | PARTIAL PASS                  | Server route memeriksa `getSessionUser()` dan permission; full Admin/Editor matrix blocked                         |
| XSS                   | PASS untuk jalur yang diuji   | Rich text disanitasi; SVG ditolak; payload script/handler tidak dipertahankan dalam sanitizer                      |
| CSRF                  | REVIEW REQUIRED               | Cookie `httpOnly`, `secure` production, `SameSite=Lax`; tidak ditemukan token CSRF atau explicit Origin check      |
| SQL injection         | PASS pada review implementasi | Prisma ORM dipakai; raw query hanya `SELECT CURRENT_TIMESTAMP` dengan `Prisma.sql` constant                        |
| File upload           | PARTIAL PASS                  | MIME/extension/signature/size validation, private PDF, EICAR, SVG, oversized, dan mismatch diuji oleh isolated E2E |
| Session security      | PASS pada review implementasi | Random 32-byte token, hash di DB, TTL 8 jam, cookie flags, logout delete                                           |
| Rate limiting         | PASS pada review implementasi | Login 5 attempt/15 menit; revalidation 120/min; contact limit tersedia                                             |
| Secret exposure       | PASS pada pemeriksaan lokal   | Tidak ada secret name yang ditemukan di client static bundles; `.env` di-ignore                                    |
| Broken access control | PARTIAL PASS                  | Anonymous resource denial teruji; role-specific mutation coverage blocked                                          |

## Dynamic boundary checks

Dengan server runtime yang memiliki env yang tersedia, hasil request anonim representative:

| Request                                      |    Expected |                    Observed |
| -------------------------------------------- | ----------: | --------------------------: |
| `GET /api/pages`                             |     401/403 |                         403 |
| `GET /api/articles`                          |     401/403 |                         403 |
| `GET /api/media`                             |     401/403 |                         403 |
| `GET /api/users`                             |         401 |                         401 |
| `GET /api/settings`                          |     401/403 |                         403 |
| `POST /api/pages` tanpa session              |     401/403 |                         403 |
| `POST /api/media` tanpa session              |     401/403 |                         403 |
| `POST /api/revalidate` tanpa bearer          |         401 |                         401 |
| `POST /api/contact` payload tidak lengkap    |         400 |                         400 |
| `POST /api/auth/login` pada runtime tanpa DB | 200/401/400 | 503 karena DB configuration |

Pada server yang dijalankan tanpa env root, request berikutnya dapat berubah menjadi gateway `502` setelah proses berhenti; hasil tersebut diperlakukan sebagai environment failure, bukan security pass.

## Authentication dan session

Implementasi `packages/auth/src/index.ts` menggunakan token random, menyimpan SHA-256 token hash, dan memasang cookie `galung_session` dengan:

- `httpOnly: true`;
- `secure: true` pada production;
- `sameSite: "lax"`;
- `path: "/"`;
- masa berlaku 8 jam.

Login memakai Argon2id dan rate-limit record di database. Logout menghapus session database dan cookie. Login sukses/logout/session expiry belum dapat dibuktikan melalui browser karena database runtime tidak tersedia pada smoke test utama.

## XSS dan injection

`apps/cms/lib/article-content.ts` dan renderer artikel publik menggunakan `sanitize-html`, whitelist tag/attribute, allowed schemes `http`, `https`, `mailto`, serta mengubah link menjadi `noopener noreferrer`. Test editorial mengirim markup `onclick` dan `<script>` sebagai bagian rich text; test berjalan melewati tahap sanitasi sebelum gagal di tahap revision restore.

`dangerouslySetInnerHTML` yang terdeteksi berada pada:

- JSON-LD structured data yang dibuat server-side;
- rich text artikel yang melewati sanitizer.

Raw SQL yang terdeteksi tidak menerima input user secara langsung. Search/query content memakai Prisma query builder.

## CSRF assessment

Mutating CMS API sekarang memeriksa `Origin` atau `Referer` melalui proxy. Origin yang tidak sama
dengan request origin atau `NEXT_PUBLIC_CMS_URL` ditolak sebelum route handler berjalan. Smoke test
memverifikasi `POST /api/products` dengan `Origin: https://evil.example` menghasilkan **403**,
sementara login dan mutation same-origin tetap berhasil.

## File upload

Validasi server memeriksa ukuran maksimum 4 MB, MIME, extension, magic bytes, filename, EICAR signature, optional ClamAV, dan pemisahan public/private bucket. PDF disimpan private dan disajikan sebagai download. Isolated E2E melewati assertion untuk:

- PNG valid;
- PDF private;
- SVG ditolak;
- extension/MIME mismatch ditolak;
- file >4 MB ditolak;
- PDF active-content ditolak;
- EICAR/infected test file ditolak;
- akses anonim ke media private ditolak.

Upload full workflow tetap belum release-ready karena test suite gagal pada revision transaction.

## Kesimpulan

Tidak ada critical exploit yang ditemukan dalam scope safe test ini. Security sign-off belum dapat diberikan sampai environment diperbaiki, role matrix Admin/Editor selesai, CSRF defense ditinjau, dan seluruh E2E lulus.
