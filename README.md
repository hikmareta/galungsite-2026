# Galung Platform

Monorepo awal untuk platform Galung:

- `apps/web`: website publik
- `apps/cms`: dashboard CMS
- `packages/database`: Prisma schema dan konfigurasi PostgreSQL
- `packages/ui`, `packages/auth`, `packages/config`, `packages/types`: shared packages

Dokumentasi arsitektur tersedia di `docs/architecture.md`, dengan panduan
struktur folder, workflow development, teknologi, dan deployment.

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
2. Salin `.env.example` menjadi `.env` di root (jangan commit file ini), lalu isi
   `DATABASE_URL`.
3. Dari root repository, jalankan:

```bash
pnpm install --frozen-lockfile
pnpm --filter @galung/database db:validate
pnpm --filter @galung/database db:generate
pnpm --filter @galung/database db:migrate
```

Prisma dikunci ke versi `7.10.1`. Jalankan migration production melalui
pipeline terkontrol dengan `db:migrate:deploy`, bukan saat request website.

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

## Page Builder dan navigasi

CMS menyediakan pengelolaan draft halaman, terjemahan Indonesia/Inggris,
section builder terstruktur, preview berizin, publikasi, serta menu dengan
submenu dan validasi tautan. Website membaca halaman, navigation, dan artikel
terbit dari PostgreSQL. Tambahkan migration baru melalui proses deployment
terkontrol sebelum menggunakan fitur ini pada database bersama.
