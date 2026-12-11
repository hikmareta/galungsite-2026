# Environment variables

`NEXT_PUBLIC_WEB_URL` dan `NEXT_PUBLIC_CMS_URL` digunakan untuk URL aplikasi.
`DATABASE_URL` adalah server-only dan berisi connection string PostgreSQL.

`DATABASE_URL` tidak boleh digunakan dalam Client Component atau diberi prefix
`NEXT_PUBLIC_`. Secret autentikasi, object storage, webhook, dan preview token
akan ditambahkan pada fase fitur terkait dan harus tetap server-only.

Salin `.env.example` untuk development. Environment production diatur melalui
Vercel, bukan repository.
