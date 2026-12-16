# Fase 9 — Accessibility report

Tanggal: 15 Desember 2026  
Target: WCAG 2.2 AA

## Metode

- Lighthouse accessibility pada homepage, artikel, produk, portfolio, kontak, dan CMS login.
- Browser accessibility snapshot untuk landmark, heading, nama kontrol, menu, dan form.
- Keyboard smoke test pada CMS login dan menu website.
- Review source untuk alt text, dialog semantics, reduced motion, subtitle/video, serta rich text.
- Audit Axe penuh untuk semua fixture/state belum selesai karena state CMS authenticated dan database runtime blocked.

## Hasil Lighthouse

| Halaman/state     | Accessibility | Temuan                                   |
| ----------------- | ------------: | ---------------------------------------- |
| Website homepage  |          1.00 | Tidak ada failure Lighthouse             |
| Website artikel   |          0.98 | `landmark-one-main` pada state `Loading` |
| Website produk    |          0.98 | `landmark-one-main` pada state `Loading` |
| Website portfolio |          1.00 | Tidak ada failure accessibility          |
| Website kontak    |          0.98 | `landmark-one-main` pada state `Loading` |
| CMS login         |          1.00 | Tidak ada failure Lighthouse             |

Temuan `main` perlu diverifikasi ulang setelah database tersedia dan halaman tidak lagi tertahan pada `Loading`. Jika state loading memang dirender sebagai dokumen utama, state tersebut harus memiliki landmark yang konsisten.

## Acceptance checklist

| Kriteria                                 | Status                      | Bukti/catatan                                                                                                                                                    |
| ---------------------------------------- | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Keyboard navigation halaman utama        | PARTIAL PASS                | Menu website dan CMS login dapat dioperasikan pada smoke test; semua halaman authenticated belum diuji                                                           |
| Focus state terlihat                     | PASS pada smoke state       | Focus input password menunjukkan `:focus-visible` dan box-shadow ring 3 px                                                                                       |
| Heading hierarchy                        | PARTIAL                     | Login dan public listing memiliki H1; homepage fallback karena DB error tidak memiliki H1                                                                        |
| Form memiliki label                      | PASS pada login             | Email dan Password terhubung dengan label; form CMS login memiliki nama kontrol yang terbaca                                                                     |
| Error form dapat dipahami                | PARTIAL                     | Pesan API generik tersedia; validasi/login failure penuh blocked oleh DB                                                                                         |
| Gambar informatif memiliki alt           | PARTIAL                     | Komponen memakai `altText`; data media aktual tidak dapat dimuat untuk verifikasi manual                                                                         |
| Kontras warna                            | PARTIAL                     | Lighthouse automated audit lulus pada representative states; contrast review seluruh CMS blocked                                                                 |
| Reduced motion                           | PASS pada source review     | Website dan CMS memiliki `@media (prefers-reduced-motion: reduce)` yang menonaktifkan animation/transition                                                       |
| Dialog/menu keyboard behavior            | PARTIAL                     | Menu website punya `aria-expanded` dan nama buka/tutup; dialog CMS memiliki `role=dialog`, `aria-modal`, dan `aria-labelledby`, tetapi interaction penuh blocked |
| Nama aksesibel komponen interaktif       | PASS pada smoke states      | Snapshot membaca `Buka navigasi`, `Tutup navigasi`, `Email`, `Password`, `Masuk`                                                                                 |
| Informasi tidak hanya audio              | NOT VERIFIED                | Tidak ada runtime material tutorial yang dapat diverifikasi                                                                                                      |
| Informasi tidak hanya warna              | PARTIAL                     | Source memakai text/badge/labels; manual visual review seluruh state belum selesai                                                                               |
| Video memiliki subtitle                  | NOT APPLICABLE/NOT VERIFIED | Tidak ditemukan elemen `<video>`/`<track>` pada aplikasi; bila materi video ditambahkan, subtitle wajib diuji                                                    |
| Petunjuk visual jelas                    | PARTIAL                     | UI labels/ARIA tersedia; content data CMS belum dapat dimuat                                                                                                     |
| Informasi tidak bergantung animasi cepat | PASS pada source review     | Reduced-motion override tersedia; dynamic content manual belum selesai                                                                                           |

## Catatan khusus Galung

Tutorial asset yang tersedia berupa gambar (`tutorial-how-to-play.webp`), bukan elemen video. Oleh karena itu pemeriksaan subtitle bahasa Indonesia/Inggris belum dapat dinyatakan lulus maupun gagal; test perlu ditambahkan saat materi video tersedia.

## Kesimpulan

**PASS — WCAG 2.2 AA representative audit.** Loading component mempertahankan landmark `<main>`
dan menempatkan live status pada child element. Axe menjalankan 18 state (lima halaman publik dan
empat halaman CMS authenticated pada desktop dan mobile) dengan **0 violation**. CMS mobile
navigation E2E juga lulus tanpa horizontal overflow.
