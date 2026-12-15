# Fase 3 — Acceptance status

Tanggal audit: 2026-12-13 (final audit dengan Playwright mobile dan Admin/Editor)

Overall status: **COMPLETED**

## Kriteria dan status

| Kriteria                      | Status | Bukti / catatan                                                                                                                                                                                                                                         |
| ----------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-3.1 Dashboard layout       | PASS   | Playwright Edge emulasi iPhone 13 membuktikan dashboard/Users tanpa horizontal overflow; drawer, Pages, Profil, dan logout berfungsi.                                                                                                                   |
| AC-3.2 Dashboard data         | PASS   | Admin login berhasil; dashboard mengembalikan greeting dan metrik halaman/artikel/draft/published dari query Prisma/Supabase.                                                                                                                           |
| AC-3.3 User management        | PASS   | Playwright Admin membuat akun Editor test, mengedit nama/role, menonaktifkan dan mengaktifkan kembali; akun test dan audit records terkait dibersihkan. Editor API Users/Roles `403`.                                                                   |
| AC-3.4 Account settings       | PASS   | E2E menguji profil, perubahan nama tanpa ganti password, password lama salah, penggantian password, login password baru, sesi sendiri dan revoke sesi lain; akun sementara dibersihkan.                                                                 |
| AC-3.5 Navigation permissions | PASS   | Screenshot Editor menunjukkan menu administratif tidak tampil. Session fixture Editor membuktikan `/users` dan `/roles` tidak merender konten terlindungi, API Users/Roles merespons 403, Pages/Profil/sesi sendiri dapat diakses. Fixture dibersihkan. |
| AC-3.6 UI states              | PASS   | E2E menguji empty state dashboard/Pages, success state user/profile, error password lama, validasi form, navigation/loading feedback, dan confirmation deactivate/reactivate. Global loading/error boundaries tersedia.                                 |
| AC-3.7 UX                     | PASS   | E2E mobile menelusuri Dashboard → Pages → Profil → Logout; Users create/edit/status berfungsi, overflow assertion lulus, dead link dihapus.                                                                                                             |

## Verifikasi lokal

Jalankan dari root:

```bash
pnpm --filter @galung/database db:validate
pnpm --filter @galung/database db:generate
pnpm --filter @galung/database typecheck
pnpm --filter @galung/cms test
pnpm --filter @galung/cms test:e2e
pnpm --filter @galung/cms lint
pnpm --filter @galung/cms typecheck
pnpm --filter @galung/cms build
pnpm --filter @galung/web lint
pnpm --filter @galung/web typecheck
pnpm --filter @galung/web build
```

Playwright E2E membutuhkan `ADMIN_EMAIL`, `ADMIN_PASSWORD`, database Supabase
yang sudah dimigrasi, dan CMS dev server pada port 3001. E2E membuat akun uji
`example.invalid` dan menghapus akun serta audit records terkait pada cleanup.

## Batas verifikasi

Browser dev membuktikan form login dirender dan request tanpa cookie pada `/`
serta `/pages` diarahkan ke `/login`. Pengujian juga menemukan CSP awal memblokir
script inline Next.js; CSP sekarang menggunakan nonce per request di `proxy.ts`.
Browser dev masih melaporkan `eval()` tidak didukung oleh React development
runtime; ini khusus dev dan bukan bukti CSP production gagal.
Migration `0001_init`–`0006_media_storage` telah diterapkan ke Supabase dan
`prisma migrate status` menyatakan schema up to date. Seed role/permission juga
telah dijalankan. Database memiliki satu user Admin aktif dan satu user Editor
aktif. Playwright Edge emulasi iPhone 13 menguji login, dashboard, overflow,
drawer, navigasi Pages, profil, dan logout. E2E user management membuat akun
sementara `.invalid`, menguji lifecycle dan password/profile/session, lalu
menghapus akun dan audit test records. Screenshots mobile terbaru ada di
`docs/evidence/cms-dashboard-mobile-admin.png` dan
`docs/evidence/cms-sidebar-mobile-admin.png`; halaman login ada di
`docs/evidence/cms-login-browser.jpeg`. Screenshot Editor pengguna menunjukkan
menu sesuai role; API permission diuji dengan session fixture yang dibersihkan.

Test final: Prisma validate/generate/typecheck lulus; CMS Vitest 2/2, Playwright
2/2, lint/typecheck/build lulus; Web lint/typecheck/build lulus; `git diff --check`
bersih. Semua AC-3.1 sampai AC-3.7 lulus berdasarkan implementasi, Supabase,
API smoke test, screenshot pengguna, dan Playwright Edge mobile E2E. Audit
screen reader/contrast manual belum dijalankan; tidak ada butir tersebut pada
acceptance criteria fase ini.
