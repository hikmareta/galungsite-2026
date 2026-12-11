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
