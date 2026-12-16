# Arsitektur deployment

Buat dua Vercel Project dari repository yang sama:

| Project      | Root directory | Domain          |
| ------------ | -------------- | --------------- |
| `galung-web` | `apps/web`     | `galung.id`     |
| `galung-cms` | `apps/cms`     | `cms.galung.id` |

Setiap aplikasi memiliki `vercel.json` yang berpindah ke root workspace sebelum
menjalankan install dan build. Pastikan Root Directory disetel sesuai tabel;
pengaturan ini diperlukan agar Vercel menemukan `next` pada `package.json`
aplikasi. Environment variable diset per project di Vercel;
`DATABASE_URL` tersedia pada kedua project dan hanya dipakai pada server side.
Website memerlukan PostgreSQL untuk membaca halaman, navigation, dan artikel yang
dipublikasikan. CMS menggunakan database yang sama untuk pengelolaan konten.
Untuk runtime serverless, set `DATABASE_URL` ke endpoint transaction/serverless
pooler provider dan `DATABASE_POOL_MAX=1` pada **kedua** project. Jangan
menggunakan Session Pooler dengan batas client kecil untuk runtime aplikasi.
Jika migration dijalankan dari pipeline, gunakan `DIRECT_DATABASE_URL` khusus
untuk koneksi direct Prisma CLI.

Atur Node.js Version project Vercel ke `22.x` atau lebih baru. Prisma 7
memerlukan Node.js minimal `20.19.0` dan package aplikasi juga menetapkan
engine tersebut.

Verifikasi preview:

1. Deploy branch ke preview untuk kedua project.
2. Pastikan install memakai `pnpm-lock.yaml` root.
3. Pastikan build selesai tanpa dependency manual.
4. Buka URL preview web dan CMS, lalu periksa response header keamanan.
5. Simpan URL preview dan log build sebagai bukti sebelum DNS production.

Migration production dijalankan sebagai langkah deployment terkontrol, bukan
dari request aplikasi. Preview deployment harus divalidasi sebelum domain
production diarahkan.
