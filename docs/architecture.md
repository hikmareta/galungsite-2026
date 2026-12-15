# Arsitektur Galung

Galung menggunakan monorepo pnpm dengan dua aplikasi Next.js: `apps/web` untuk
website publik dan `apps/cms` untuk dashboard editorial. Keduanya berbagi
kontrak melalui `packages/types`, konfigurasi melalui `packages/config`, UI
melalui `packages/ui`, autentikasi melalui `packages/auth`, dan akses database
melalui `packages/database`.

Aliran publikasi:

```text
Editor -> CMS -> PostgreSQL
                    |
              Web membaca konten terbit
                    |
                Pengunjung
```

Saat content API dan revalidasi ditambahkan, CMS akan memicu revalidasi halaman
publik setelah publish atau unpublish. Data sensitif tetap berada di server.

Page Builder menyimpan section tervalidasi di `PageTranslation.sections`.
CMS dan website menggunakan renderer bersama dari `packages/ui`; konten rich
text tidak dieksekusi sebagai HTML. Website membaca halaman berstatus
`PUBLISHED` dan `isPublished` per locale, navigation sesuai locale, dan artikel
melalui Prisma di server.
Karena itu `DATABASE_URL` harus tersedia sebagai environment server-only pada
Vercel Project CMS dan website. Migration deployment tetap merupakan langkah
terkontrol di luar request aplikasi.

Artikel disimpan pada `Post` dan `PostTranslation`; HTML rich text disanitasi
oleh CMS saat penyimpanan dan disanitasi kembali sebelum ditampilkan website.
Revisi menyimpan snapshot artikel beserta aktor dan waktu perubahan. Media
disimpan di Supabase Storage, sedangkan metadata, folder, checksum, dan relasi
featured image disimpan di PostgreSQL. Bucket privat hanya diakses lewat signed
URL yang dibuat oleh API CMS setelah pemeriksaan session dan permission.

Media upload memvalidasi ukuran, ekstensi, MIME, serta signature container.
PDF diperiksa untuk action aktif, termasuk marker pada stream Flate dan
signature EICAR. Penghapusan media menolak object yang direferensikan artikel
atau section halaman. Public dan private bucket harus memakai nama terpisah;
private object hanya disajikan melalui signed URL setelah authorization.

Produk dan project portfolio memakai model bilingual terpisah dari pages dan
articles, dengan media publik yang divalidasi sebelum penyimpanan. Rilis download
terkait ke produk dan hanya tampil di website setelah field platform, versi, URL,
persyaratan sistem, dan izin publikasi lolos validasi. Form kontak menyimpan pesan
ke `ContactSubmission`; akses inbox dibatasi permission `contact.manage`.

Website memakai URL default Indonesia tanpa prefix dan `/en` untuk bahasa Inggris.
`apps/web/app/sitemap.ts` hanya memasukkan konten yang published dan memasang
alternate language yang benar-benar tersedia. `apps/web/app/robots.ts` melarang
endpoint API/preview diindeks. Redirect dikelola melalui model `Redirect` dan
CMS permission `redirects.manage`.

Dashboard menghitung artikel, portfolio, produk, halaman, dan media langsung dari
PostgreSQL. Page views dan download events belum memiliki provider analytics, jadi
dashboard menampilkan empty state dan tanda data tidak tersedia. Tidak ada metrik
yang diperkirakan atau dibuat dari fixture preview.
