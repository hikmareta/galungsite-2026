# Development workflow

```bash
corepack enable
pnpm install
pnpm dev
pnpm lint
pnpm typecheck
pnpm build
pnpm --filter @galung/database db:validate
pnpm --filter @galung/database db:generate
pnpm --filter @galung/database db:migrate
```

Website berjalan di `http://localhost:3000` dan CMS di
`http://localhost:3001`. Salin `.env.example` ke environment lokal yang sesuai;
jangan commit file `.env`.

Perubahan schema database dikerjakan dari package database dan ditinjau
sebelum migration dijalankan pada environment bersama. Untuk production,
gunakan `pnpm --filter @galung/database db:migrate:deploy`.
