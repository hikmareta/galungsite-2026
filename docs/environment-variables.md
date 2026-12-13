# Environment variables

`NEXT_PUBLIC_WEB_URL` dan `NEXT_PUBLIC_CMS_URL` digunakan untuk URL aplikasi.
`NEXT_PUBLIC_CONTACT_EMAIL` mengisi tautan email kontak pada halaman pengumuman;
atur nilainya di environment kedua aplikasi web dan CMS agar tombol kontak aktif.
`DATABASE_URL` adalah server-only dan berisi connection string PostgreSQL.

Session authentication menggunakan cookie server-side dan tidak memerlukan secret
tambahan pada fase ini. `DATABASE_URL` wajib tersedia untuk server CMS, website
publik, dan Prisma CLI.

`DATABASE_URL` tidak boleh digunakan dalam Client Component atau diberi prefix
`NEXT_PUBLIC_`. Secret autentikasi, object storage, webhook, dan preview token
akan ditambahkan pada fase fitur terkait dan harus tetap server-only.

`ADMIN_NAME`, `ADMIN_EMAIL`, dan `ADMIN_PASSWORD` hanya digunakan oleh seed untuk
bootstrap akun Admin pertama. Jangan mengisi kredensial produksi di repository.
`ADMIN_PASSWORD` wajib minimal 12 karakter dan harus diganti melalui secret
environment sebelum menjalankan seed.

Production Supabase project URL:

```env
SUPABASE_URL="https://nqovexdfchlwaetmvlux.supabase.co"
SUPABASE_PUBLIC_MEDIA_BUCKET="public-media"
SUPABASE_PRIVATE_MEDIA_BUCKET="private-media"
```

`SUPABASE_SECRET_KEY` hanya boleh tersedia pada server CMS dan tidak boleh
memakai prefix `NEXT_PUBLIC_`. Masukkan nilainya langsung melalui Vercel
Environment Variables.

Salin `.env.example` untuk development. Environment production diatur melalui
Vercel, bukan repository.
