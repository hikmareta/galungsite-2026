# Galung Platform — Starter

Monorepo awal untuk platform Galung:
- `apps/web`: website publik
- `apps/cms`: dashboard CMS
- `packages/database`: Prisma schema dan konfigurasi PostgreSQL

## Prasyarat

- Node.js 20.19+ (ikuti persyaratan Next.js/Prisma saat instalasi)
- pnpm
- Git
- Akun GitHub dan Vercel

## Menjalankan lokal

```bash
corepack enable
pnpm install
pnpm dev
```

- Website: http://localhost:3000
- CMS: http://localhost:3001

## Repository GitHub

Repository target:
`https://github.com/hikmareta/galungsite-2026`

Jika repository sudah dibuat kosong di GitHub:

```bash
git init
git add .
git commit -m "chore: initialize Galung platform monorepo"
git branch -M main
git remote add origin https://github.com/hikmareta/galungsite-2026.git
git push -u origin main
```

Jika GitHub meminta autentikasi, gunakan GitHub CLI atau HTTPS credential manager. Jangan menaruh token di file atau chat.

## Database

1. Buat PostgreSQL managed database melalui Vercel Marketplace (Prisma Postgres) atau provider PostgreSQL yang dipilih.
2. Salin connection string ke `packages/database/.env` (jangan commit file ini).
3. Dari root repository, jalankan:

```bash
pnpm --filter @galung/database add -D prisma
pnpm --filter @galung/database add @prisma/client
pnpm --filter @galung/database exec prisma generate
pnpm --filter @galung/database exec prisma migrate dev --name init
```

Catatan: schema menggunakan Prisma ORM versi terbaru. Periksa panduan versi Prisma yang dipasang sebelum menjalankan migrasi production. Jalankan migrasi production melalui pipeline terkontrol, bukan saat request website.

## Vercel

Buat dua Vercel Projects yang mengimpor repository yang sama:

### Project website
- Project name: `galung-web`
- Root Directory: `apps/web`
- Domain: `galung.id`
- Framework: Next.js

### Project CMS
- Project name: `galung-cms`
- Root Directory: `apps/cms`
- Domain: `cms.galung.id`
- Framework: Next.js

Untuk monorepo, pastikan konfigurasi install/build menggunakan workspace root dan filter package yang sesuai. Lakukan deployment preview terlebih dahulu sebelum menghubungkan domain production.

## Status starter

Ini adalah fondasi UI dan struktur repository, belum merupakan CMS siap produksi. Login, RBAC, API konten, Page Builder, media upload, workflow publikasi, webhook revalidation, dan migrasi data lama harus diimplementasikan serta diuji sebelum peluncuran.
