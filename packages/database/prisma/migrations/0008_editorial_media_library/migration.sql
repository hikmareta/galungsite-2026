ALTER TABLE "Post" ADD COLUMN "publishedAt" TIMESTAMP(3);
ALTER TABLE "Post" ADD COLUMN "featuredImageId" TEXT;
ALTER TABLE "Post" ADD CONSTRAINT "Post_featuredImageId_fkey" FOREIGN KEY ("featuredImageId") REFERENCES "Media"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "Post_publishedAt_idx" ON "Post"("publishedAt");
CREATE TABLE "MediaFolder" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "parentId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MediaFolder_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "MediaFolder_parentId_name_key" ON "MediaFolder"("parentId", "name");
CREATE UNIQUE INDEX "MediaFolder_root_name_key" ON "MediaFolder"("name") WHERE "parentId" IS NULL;
CREATE INDEX "MediaFolder_parentId_idx" ON "MediaFolder"("parentId");
ALTER TABLE "MediaFolder" ADD CONSTRAINT "MediaFolder_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "MediaFolder"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Media" ADD COLUMN "caption" TEXT;
ALTER TABLE "Media" ADD COLUMN "folderId" TEXT;
CREATE INDEX "Media_folderId_idx" ON "Media"("folderId");
ALTER TABLE "Media" ADD CONSTRAINT "Media_folderId_fkey" FOREIGN KEY ("folderId") REFERENCES "MediaFolder"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE TABLE "RelatedPosts" (
  "A" TEXT NOT NULL,
  "B" TEXT NOT NULL
);
CREATE UNIQUE INDEX "RelatedPosts_AB_unique" ON "RelatedPosts"("A", "B");
CREATE INDEX "RelatedPosts_B_index" ON "RelatedPosts"("B");
ALTER TABLE "RelatedPosts" ADD CONSTRAINT "RelatedPosts_A_fkey" FOREIGN KEY ("A") REFERENCES "Post"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RelatedPosts" ADD CONSTRAINT "RelatedPosts_B_fkey" FOREIGN KEY ("B") REFERENCES "Post"("id") ON DELETE CASCADE ON UPDATE CASCADE;
INSERT INTO "Permission" ("id", "key", "description")
VALUES ('phase5-permission-media-manage', 'media.manage', 'Mengelola media dan object storage.')
ON CONFLICT ("key") DO NOTHING;
INSERT INTO "RolePermission" ("roleId", "permissionId")
SELECT "Role"."id", "Permission"."id"
FROM "Role" CROSS JOIN "Permission"
WHERE "Role"."name" = 'EDITOR' AND "Permission"."key" = 'media.manage'
ON CONFLICT DO NOTHING;
INSERT INTO "Category" ("id", "name", "slug", "description", "createdAt", "updatedAt") VALUES
  ('phase5-category-news', 'Berita Galung', 'berita-galung', 'Berita dan kabar terbaru Galung.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('phase5-category-tutorial', 'Tutorial', 'tutorial', 'Panduan menggunakan Galung dan angklung.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('phase5-category-angklung', 'Pengetahuan Angklung', 'pengetahuan-angklung', 'Informasi dan pengetahuan mengenai angklung.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('phase5-category-inclusive', 'Musik Inklusif', 'musik-inklusif', 'Musik, aksesibilitas, dan praktik inklusif.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('phase5-category-tech', 'Teknologi Musik', 'teknologi-musik', 'Teknologi untuk pengalaman bermusik.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('phase5-category-stories', 'Cerita dan Dokumentasi', 'cerita-dokumentasi', 'Cerita komunitas dan dokumentasi Galung.', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("slug") DO NOTHING;
