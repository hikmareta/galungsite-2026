# Galung — Environment Development Windows

Dokumen ini adalah catatan final environment development Galung pada Windows.

## Status

Fase 0 selesai pada 11 Desember 2026.

| Komponen                         | Versi atau konfigurasi             |
| -------------------------------- | ---------------------------------- |
| Windows                          | Windows 10 Pro, build 22631        |
| PowerShell                       | Windows PowerShell 5.1.22621.6133  |
| Git                              | 2.56.1.windows.2                   |
| Node.js                          | v26.15.0                           |
| npm                              | v12.2.3                            |
| pnpm                             | v10.0.0                            |
| Visual Studio Code               | v1.150.0                           |
| PostgreSQL yang digunakan Galung | PostgreSQL 17.10, `127.0.0.1:5433` |
| Database                         | `galung_dev`                       |

PostgreSQL 19.0 juga terpasang pada port `5432`, tetapi tidak digunakan oleh Galung.

## Repository

Lokasi lokal contoh:

```text
D:\Projects\galung-site\galungsite-2026
```

Repository:

```text
https://github.com/hikmareta/galungsite-2026.git
```

## Membuka proyek

Buka PowerShell, lalu jalankan:

```powershell
Set-Location D:\Projects\galung-site\galungsite-2026
code .
```

## Verifikasi environment

Perintah berikut harus dapat dijalankan dari terminal baru:

```powershell
node -v
npm -v
git --version
pnpm -v
code --version
psql --version
pg_isready -h 127.0.0.1 -p 5433
```

## Konfigurasi database lokal

Gunakan nilai berikut dalam file `.env` lokal:

```env
DATABASE_URL="postgresql://postgres:PASSWORD@127.0.0.1:5433/galung_dev"
```

Ganti `PASSWORD` dengan password PostgreSQL lokal. Jangan commit file `.env` atau password ke repository.

Verifikasi koneksi database:

```powershell
psql -h 127.0.0.1 -p 5433 -U postgres -d galung_dev
```

## Perintah proyek

Instal dependency:

```powershell
pnpm install
```

Perintah development dan pemeriksaan kualitas:

```powershell
pnpm dev
pnpm build
pnpm lint
pnpm typecheck
```

Script `dev`, `build`, `start`, dan CMS `test:e2e` memuat environment dari process terlebih dahulu,
lalu memakai `.env` root atau `packages/database/.env` lokal sebagai fallback. File tersebut tetap
di-ignore dan tidak boleh di-commit. Pada CI/Vercel, environment harus diinjeksi oleh provider;
fallback lokal tidak menggantikan konfigurasi secret production.

## PATH dan permission

Direktori yang diperlukan sudah ditambahkan ke User PATH:

```text
C:\Program Files\nodejs
C:\Users\USER\AppData\Roaming\npm
C:\Users\USER\AppData\Local\Programs\Microsoft VS Code\bin
C:\Program Files\PostgreSQL\19\bin
```

Jika terminal lama belum mengenali perubahan PATH, tutup dan buka PowerShell baru. Hindari menjalankan package manager sebagai Administrator.

## Troubleshooting

### Perintah tidak dikenali

Buka PowerShell baru, kemudian periksa lokasi executable:

```powershell
Get-Command node
Get-Command npm
Get-Command pnpm
Get-Command code
Get-Command psql
```

Jika `node`, `npm`, `pnpm`, atau `code` tidak ditemukan, periksa User PATH dan pastikan direktori terkait pada bagian PATH tersedia.

### PostgreSQL tidak terhubung

Pastikan service `postgresql-x64-17` berjalan dan port `5433` menerima koneksi:

```powershell
Get-Service postgresql-x64-17
pg_isready -h 127.0.0.1 -p 5433
```

Periksa kembali host, port, database, username, dan password pada `DATABASE_URL`.
