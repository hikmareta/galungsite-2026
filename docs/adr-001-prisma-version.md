# ADR 001: Prisma 7 stable

Galung menggunakan Prisma `7.10.1` untuk fondasi. CLI dan client wajib memakai
versi yang sama. Prisma 8 release candidate mengubah workflow generate menjadi
contract based dan membuat script starter gagal, sehingga upgrade major
dilakukan sebagai perubahan arsitektur terpisah.
