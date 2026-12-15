# Konfigurasi ClamAV untuk Galung CMS

ClamAV adalah lapisan pemindaian opsional. Tanpa scanner, CMS tetap menerima
format yang diizinkan setelah pemeriksaan signature file, ukuran, nama file,
EICAR, dan active content PDF. Ini bukan pengganti antivirus umum: file yang
valid tetapi berisi malware yang belum dikenal bisa lolos. Jika `CLAMAV_HOST`
disetel, scanner menjadi wajib; layanan yang tidak terjangkau menyebabkan HTTP
503 dan file terdeteksi ditolak dengan HTTP 422.

## 1. Sediakan layanan `clamd`

Jika memilih pemindaian ClamAV, jalankan daemon pada VM atau container yang
selalu hidup. `freshclam` harus
mengunduh dan memperbarui signature database. Kapasitas stream harus lebih besar
dari batas upload Galung, yaitu 4 MB. Contoh konfigurasi `clamd.conf`:

```conf
# Hapus atau komentari directive "Example" pada file konfigurasi bawaan.
TCPSocket 3310
TCPAddr <alamat-interface-private>
StreamMaxLength 10M
MaxFileSize 10M
MaxThreads 4
```

Sesuaikan `TCPAddr` dengan interface private scanner. Batasi firewall ke
workload CMS yang diizinkan. Protokol TCP bawaan ClamAV tidak memiliki
autentikasi maupun enkripsi; jangan membuka port 3310 ke seluruh Internet.

## 2. Hubungkan jaringan Vercel ke scanner

Pilihan yang disarankan adalah menempatkan scanner di VPC/private network yang
dapat dijangkau CMS melalui Vercel Secure Compute dan VPC peering. Fitur
Secure Compute memerlukan paket Enterprise.

Vercel Static IP tersedia pada paket Pro dan Enterprise serta dapat dipakai
untuk membatasi alamat egress pada firewall scanner. Static IP tidak mengenkripsi
trafik dan pool Pro dibagi; gunakan jalur private/TLS untuk dokumen sensitif.
Client Galung saat ini berbicara protokol ClamAV INSTREAM TCP langsung, sehingga
TLS gateway memerlukan adapter TLS pada aplikasi sebelum dipakai.

Tempatkan function CMS di region yang dekat dengan scanner. Pastikan koneksi
keluar dari **Node.js Function** diizinkan. Jangan melakukan scan dari Edge
Middleware.

## 3. Isi environment Vercel

Pada Vercel Project CMS, buat environment variables berikut untuk Preview dan
Production:

| Variable                        | Nilai                                                                                |
| ------------------------------- | ------------------------------------------------------------------------------------ |
| `CLAMAV_HOST`                   | Hostname atau alamat private scanner yang dapat dijangkau CMS, tanpa skema `http://` |
| `CLAMAV_PORT`                   | `3310`, kecuali port scanner disesuaikan                                             |
| `SUPABASE_URL`                  | URL project Supabase                                                                 |
| `SUPABASE_SECRET_KEY`           | Secret key Supabase; tandai sebagai Secret dan CMS-only                              |
| `SUPABASE_PUBLIC_MEDIA_BUCKET`  | `public-media`                                                                       |
| `SUPABASE_PRIVATE_MEDIA_BUCKET` | `private-media`                                                                      |

Atur kedua bucket dengan batas file 4 MiB agar aplikasi tetap di bawah batas
request body Vercel Free. Bucket `public-media` harus Public dengan allowlist
`image/jpeg`, `image/png`, dan `image/webp`; hapus SVG. Bucket `private-media`
harus Private dengan allowlist image tersebut dan `application/octet-stream`.
CMS mengunggah PDF hanya ke bucket private dengan MIME octet-stream supaya
browser mengunduh dokumen alih-alih membukanya sebagai PDF aktif. API CMS
menerbitkan signed URL selama 10 menit setelah memeriksa session dan permission.
Pastikan dua bucket berbeda. Secret Supabase hanya di CMS server, tidak di
`NEXT_PUBLIC_*`, website, source control, atau log.

Setelah menyimpan environment variables, buat deployment baru. Vercel tidak
menerapkan perubahan environment ke deployment yang sudah berjalan.

## 4. Uji Preview memakai layanan staging nyata

Siapkan database dan Supabase project/bucket staging; ClamAV staging opsional.
Jangan memakai data upload pengguna atau bucket production untuk tes penerimaan.
Jalankan E2E tanpa test double:

```powershell
$env:PHASE5_USE_REAL_SERVICES = "true"
node scripts/phase5-e2e.mjs
```

Berikan `DATABASE_URL`, `SUPABASE_URL`, dan `SUPABASE_SECRET_KEY` melalui
environment lokal yang tidak di-commit. `CLAMAV_HOST` dan `CLAMAV_PORT` opsional;
jika diberikan, E2E menguji scanner itu. E2E memakai fixture unik, menguji
object public/private, signed download, penolakan file tidak valid/EICAR, serta
penghapusan object dan data fixture.

Verifikasi juga di Preview:

1. Upload gambar valid ke bucket public/private dan PDF valid ke bucket private;
   periksa object muncul di bucket yang sesuai dan PDF diunduh sebagai
   `application/octet-stream`.
2. Upload MIME/ekstensi palsu, SVG, PDF dengan JavaScript/action aktif, serta
   EICAR; semua harus ditolak.
3. Jika ClamAV dikonfigurasi, matikan scanner staging sementara; upload harus
   gagal tertutup dengan 503. Tanpa ClamAV, EICAR dan PDF ber-active content
   tetap harus ditolak oleh pemeriksaan statis.
4. Pastikan private object tidak bisa dibaca dari public URL dan signed URL
   hanya didapat setelah login.
5. Pastikan media yang masih dipakai artikel atau halaman menerima HTTP 409
   saat dihapus, lalu object terhapus setelah referensi dilepas.
6. Pastikan alt text, caption, folder, ukuran, MIME, uploader, dan tanggal
   upload tersimpan di CMS.

## Referensi resmi

- [ClamAV daemon protocol](https://docs.clamav.net/manual/Usage/ClamdProtocol.html)
- [ClamAV scanning dan peringatan keamanan TCP](https://docs.clamav.net/manual/Usage/Scanning.html)
- [ClamAV Docker](https://docs.clamav.net/manual/Installing/Docker.html)
- [Vercel Static IPs](https://vercel.com/docs/networking/static-ips)
- [Vercel Secure Compute](https://vercel.com/docs/networking/secure-compute)
- [Supabase Storage access control](https://supabase.com/docs/guides/storage/security/access-control)
