# Environment variables

`NEXT_PUBLIC_WEB_URL` dan `NEXT_PUBLIC_CMS_URL` digunakan untuk URL aplikasi.
`WEB_URL` adalah URL server-only website publik yang dipakai CMS saat mengirim
permintaan revalidasi; gunakan `https://galung.id` pada environment production.
`NEXT_PUBLIC_CONTACT_EMAIL` mengisi tautan email kontak pada halaman pengumuman;
atur nilainya di environment kedua aplikasi web dan CMS agar tombol kontak aktif.
`DATABASE_URL` adalah server-only dan berisi connection string PostgreSQL untuk
runtime aplikasi. Pada Vercel/serverless, gunakan endpoint **transaction atau
serverless pooler** dari provider database, bukan Session Pooler atau koneksi
direct yang kuota client-nya kecil. Tetapkan `DATABASE_POOL_MAX=1` pada project
`galung-web` dan `galung-cms`; production juga membatasi nilai ini ke satu
koneksi per runtime untuk mencegah instance paralel menghabiskan pool database.

`DIRECT_DATABASE_URL` bersifat opsional dan hanya digunakan Prisma CLI untuk
`migrate`, `db:validate`, atau `db:generate`. Bila diisi, gunakan koneksi direct
provider untuk pekerjaan administrasi database; aplikasi tetap memakai
`DATABASE_URL` yang dipool.

Session authentication menggunakan cookie server-side dan tidak memerlukan secret
tambahan pada fase ini. `DATABASE_URL` wajib tersedia untuk server CMS, website
publik, dan Prisma CLI.

`WEB_REVALIDATION_SECRET` harus berupa random secret minimal 32 karakter dan
diatur dengan nilai yang sama di server CMS dan website. CMS mengirim
permintaan revalidation terautentikasi setelah perubahan konten atau navigasi.
Website menolak permintaan tanpa bearer secret yang cocok. Secret ini tidak boleh
menggunakan prefix `NEXT_PUBLIC_`. CMS mencoba request sampai tiga kali; jika
website tetap tidak tersedia, data CMS tetap tersimpan dan UI menampilkan
feedback agar operator dapat memulihkan revalidation.

Untuk production, atur `WEB_URL` dan `WEB_REVALIDATION_SECRET` di project
`galung-cms`; atur `WEB_REVALIDATION_SECRET` yang sama di `galung-web`.
Jangan gunakan database production untuk `next dev` lokal: buat database
development terpisah agar pool production tidak habis oleh proses lokal.

Website memakai cache server bertag untuk content page, artikel, taxonomy, dan
navigasi dengan TTL lima menit. Endpoint `/api/revalidate` menghapus tag publik
dan route cache setelah mutation CMS berhasil. Data publik selalu memakai filter
`PUBLISHED`, sehingga invalidasi/cache tidak dapat membuat draft tampil.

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

Upload memiliki validasi statis dan dapat berjalan tanpa ClamAV. Pemeriksaan ini
menolak format yang tidak diizinkan, signature yang tidak cocok, EICAR, dan PDF
dengan active content yang terdeteksi; ini tidak menjamin deteksi semua malware.
PDF selalu disimpan di bucket private sebagai `application/octet-stream`.

Untuk menambah pemindaian antivirus, atur `CLAMAV_HOST` dan `CLAMAV_PORT`
(default `3310`) ke instance `clamd` berprotokol INSTREAM. Jika `CLAMAV_HOST`
disetel, scanner menjadi wajib dan upload gagal tertutup jika layanan tak
terjangkau. `CLAMAV_HOST` adalah hostname/IP tanpa skema URL. Jalankan
`freshclam` secara teratur, lalu atur `StreamMaxLength` dan `MaxFileSize`
sekurangnya 10 MB pada `clamd.conf`.

Protokol TCP ClamAV tidak terenkripsi dan tidak memiliki autentikasi. Jangan
membuka port 3310 ke Internet publik. Hubungkan Vercel ke scanner melalui private
network/Secure Compute, atau tempatkan TLS/authenticated gateway yang didukung
client scanner di depannya. Untuk Vercel Static IP, atur egress IP dan allowlist
di firewall scanner, tetapi gunakan lapisan jaringan privat/TLS karena static IP
sendiri bukan enkripsi.

Salin `.env.example` untuk development. Environment production diatur melalui
Vercel, bukan repository.
