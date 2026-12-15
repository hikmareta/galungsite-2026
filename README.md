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

## Artikel dan Media Library

CMS menyediakan pengelolaan artikel bilingual, rich text yang disanitasi,
kategori, tag, preview, publikasi, revisions, dan Media Library berbasis
Supabase Storage. Upload menerima JPEG, PNG, WebP, dan PDF hingga 4 MB. PDF
selalu disimpan pada bucket private dan disajikan sebagai unduhan.
Kategori awal dibuat oleh migration Fase 5 dan dapat dikelola melalui CMS.

Sebelum memakai fitur editorial pada database target, tinjau
`docs/phase-5-acceptance.md` dan pastikan migration Fase 5
`0008_editorial_media_library`, `0009_related_posts_join_table`, dan
`0010_private_media_nullable_url` sudah diterapkan pada database target atau
diterapkan melalui pipeline database berikutnya.
Isi `SUPABASE_URL`,
`SUPABASE_SECRET_KEY`, `SUPABASE_PUBLIC_MEDIA_BUCKET`, dan
`SUPABASE_PRIVATE_MEDIA_BUCKET` pada environment server CMS. Jangan menaruh
secret storage di source control atau environment publik. Upload juga
memiliki validasi statis dan dapat berjalan tanpa ClamAV. Ini bukan pemindaian
antivirus umum. Jika `CLAMAV_HOST`/`CLAMAV_PORT` dikonfigurasi, scanner menjadi
wajib dan upload gagal tertutup jika layanan tidak tersedia.

Jalankan E2E editorial dengan `node scripts/phase5-e2e.mjs`. Runner memakai
PostgreSQL dari `packages/database/.env`, menjalankan CMS/website lokal,
Supabase Storage dan ClamAV protocol test doubles; fixture database dan object
dibersihkan setelah test. Untuk staging services nyata, set
`PHASE5_USE_REAL_SERVICES=true` serta env storage/scanner yang sesuai. Lihat
`docs/clamav-deployment.md` untuk konfigurasi ClamAV dan jaringan Vercel.

## Product, portfolio, download, dan contact

CMS mengelola produk bilingual, fitur dan use case produk; project portfolio
bilingual dengan kategori, tahun, cover, dan galeri; serta rilis download per
produk, platform, versi, dan bahasa. Rilis hanya tampil pada website setelah
dipublikasikan dan memiliki URL HTTPS atau path `/downloads/`, persyaratan sistem,
dan metadata rilis. Jangan publikasikan URL sebelum file dan informasinya
diverifikasi.

Form kontak website menyimpan submission ke PostgreSQL. Inbox hanya tersedia
untuk permission `contact.manage` (ADMIN secara default). Pesan tidak dikirim
melalui email otomatis; balasan dibuka lewat email client staf. Pengiriman
memerlukan consent dan dibatasi maksimal tiga pesan per alamat email per jam.
Kontak dan sosial publik dikelola lewat Site Settings dengan key `site.contactEmail`,
`site.contactPhone`, `site.contactAddress`, `site.socialInstagram`,
`site.socialYouTube`, `site.socialLinkedIn`, dan `site.socialFacebook`. Hanya email,
nomor telepon, dan URL HTTPS yang valid yang ditampilkan.

Berita bilingual mendukung pencarian title/excerpt, kategori/tag dari konten
terbit, dan paginasi server-side. Portfolio mendukung pencarian, kategori, dan
paginasi dari project yang benar-benar published.

Migration `0011_product_portfolio_download_contact` menambah persistence untuk
modul tersebut. Terapkan migration lewat pipeline database terkontrol sebelum
mengaktifkan fitur pada environment bersama. Analytics page views dan download
events belum terhubung; dashboard menampilkan empty state, tidak membuat angka
perkiraan.

## Bilingual, SEO, dan localization

Fase 7 memakai URL Indonesia tanpa prefix (`/`, `/articles`, `/products`) dan
prefix `/en` untuk English (`/en`, `/en/articles`, `/en/products`). Route
`/id/*` lama tetap diterima oleh route kompatibilitas, tetapi canonical dan link
baru memakai URL Indonesia tanpa prefix.

`PageTranslation`, `PostTranslation`, `ProductTranslation`, dan
`PortfolioTranslation` menyimpan `isPublished` masing-masing bahasa. Website
hanya membaca translation yang published, sehingga bahasa yang belum lengkap
tidak dipakai sebagai fallback, sitemap, atau hreflang. Metadata bilingual
mencakup canonical, Open Graph, Twitter, JSON-LD breadcrumb/content, sitemap,
robots, dan redirect management di CMS.

Migration `0012_localization_seo_redirects` wajib dijalankan melalui pipeline
terkontrol sebelum fitur ini dipakai pada database bersama:

```bash
pnpm --filter @galung/database db:migrate:deploy
```
