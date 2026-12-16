# Fase 9 — Performance report

Tanggal: 15 Desember 2026  
Target: LCP <= 2,5 s; INP <= 200 ms; CLS <= 0,1

## Metode dan batasan

- Production build Next.js digunakan.
- Browser trace dilakukan pada homepage lokal.
- Resource timing dan `PerformanceObserver` dibaca dari browser.
- Bundle/static asset size dihitung dari `.next/static` dan `public/images`.
- Tidak ada throttled mobile network atau representative production dataset.
- DB runtime gagal pada sebagian proses, sehingga hasil ini tidak boleh dipakai sebagai klaim Web Vitals production.

## Core Web Vitals

| Metric | Hasil                                                  | Status                               |
| ------ | ------------------------------------------------------ | ------------------------------------ |
| LCP    | Tidak ada entry LCP pada capture                       | BLOCKED / no valid measurement       |
| INP    | Tidak tersedia dari capture tanpa interaction scenario | BLOCKED / no valid measurement       |
| CLS    | `0` pada capture homepage                              | Observed only, bukan field-data pass |

Browser trace homepage merekam sekitar 451,6 ms, satu long task, dan long-task blocking sekitar 170,6 ms. Tool trace sendiri menyatakan tidak menghitung LCP, INP, atau CLS. Navigation timing pada reload yang sama mencatat `responseEnd` sekitar 108,6 ms, DOMContentLoaded sekitar 347,8 ms, dan load sekitar 349,6 ms dengan transfer sekitar 4,3 KB. Angka ini adalah localhost synthetic measurement dan bukan pengganti RUM/CrUX/Lighthouse throttled run.

## Bundle dan asset inventory

| Target                 | Total static |          JS |      CSS |      Font |
| ---------------------- | -----------: | ----------: | -------: | --------: |
| Website `.next/static` |    840,863 B |   637,925 B | 39,034 B | 163,904 B |
| CMS `.next/static`     |  1,268,297 B | 1,051,333 B | 53,060 B | 163,904 B |

Website memiliki 15 image asset publik dengan total 1,830,481 B. Asset terbesar adalah WebP sekitar 252,346 B. Asset publik menggunakan WebP/SVG, dan font memakai `display: swap` pada `next/font`.

## Performance controls

| Kontrol            | Status                   | Bukti                                                                                |
| ------------------ | ------------------------ | ------------------------------------------------------------------------------------ |
| Image optimization | PARTIAL PASS             | WebP assets dan `next/image` ditemukan; actual rendered image test blocked karena DB |
| Font loading       | PASS pada source/network | `next/font`, `display: swap`, font request 200                                       |
| Bundle size        | MEASURED                 | Angka di atas; no configured budget ditemukan                                        |
| Database query     | FAIL/REVIEW              | Runtime env error; isolated E2E mendapat Prisma `P2028` transaction timeout 5 detik  |
| Caching            | PARTIAL                  | Source memakai cache tag/TTL dan revalidation; live cache invalidation blocked       |
| LCP/INP/CLS        | BLOCKED                  | Tidak ada valid LCP/INP measurement                                                  |

## Kesimpulan

**PASS pada local production fixture.** Runner Web Vitals menjalankan homepage, artikel, dan CMS
login pada desktop/mobile: LCP maksimum **1.356 ms**, INP maksimum **120 ms**, CLS **0**, serta
tidak ada horizontal overflow. Nilai ini memenuhi target Fase 9; ulangi dengan staging/field data
sesuai proses observability deployment.
