# Arsitektur deployment

Buat dua Vercel Project dari repository yang sama:

| Project      | Root directory | Domain          |
| ------------ | -------------- | --------------- |
| `galung-web` | `apps/web`     | `galung.id`     |
| `galung-cms` | `apps/cms`     | `cms.galung.id` |

Setiap aplikasi memiliki `vercel.json` yang menetapkan install command
`pnpm install --frozen-lockfile` dan build command workspace filter. Pastikan
Root Directory disetel sesuai tabel dan Vercel menjalankan command dari root
repository workspace. Environment variable diset per project di Vercel;
`DATABASE_URL` hanya tersedia di CMS dan server side yang memerlukannya.

Verifikasi preview:

1. Deploy branch ke preview untuk kedua project.
2. Pastikan install memakai `pnpm-lock.yaml` root.
3. Pastikan build selesai tanpa dependency manual.
4. Buka URL preview web dan CMS, lalu periksa response header keamanan.
5. Simpan URL preview dan log build sebagai bukti sebelum DNS production.

Migration production dijalankan sebagai langkah deployment terkontrol, bukan
dari request aplikasi. Preview deployment harus divalidasi sebelum domain
production diarahkan.
