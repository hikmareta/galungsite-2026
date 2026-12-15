ALTER TABLE "PageTranslation"
  ADD COLUMN "seoTitle" TEXT,
  ADD COLUMN "seoDescription" TEXT,
  ADD COLUMN "isPublished" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "PostTranslation"
  ADD COLUMN "isPublished" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "ProductTranslation"
  ADD COLUMN "isPublished" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "PortfolioTranslation"
  ADD COLUMN "isPublished" BOOLEAN NOT NULL DEFAULT false;

UPDATE "PageTranslation" AS translation
SET "isPublished" = true
FROM "Page" AS page
WHERE translation."pageId" = page."id" AND page."status" = 'PUBLISHED';

UPDATE "PostTranslation" AS translation
SET "isPublished" = true
FROM "Post" AS post
WHERE translation."postId" = post."id" AND post."status" = 'PUBLISHED';

UPDATE "ProductTranslation" AS translation
SET "isPublished" = true
FROM "Product" AS product
WHERE translation."productId" = product."id" AND product."status" = 'PUBLISHED';

UPDATE "PortfolioTranslation" AS translation
SET "isPublished" = true
FROM "PortfolioProject" AS project
WHERE translation."projectId" = project."id" AND project."status" = 'PUBLISHED';

CREATE TABLE "Redirect" (
  "id" TEXT NOT NULL,
  "source" TEXT NOT NULL,
  "destination" TEXT NOT NULL,
  "statusCode" INTEGER NOT NULL DEFAULT 301,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Redirect_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Redirect_source_key" ON "Redirect"("source");
CREATE INDEX "Redirect_isActive_idx" ON "Redirect"("isActive");

INSERT INTO "Permission" ("id", "key", "description")
VALUES ('phase7-permission-redirects-manage', 'redirects.manage', 'Mengelola redirect URL publik.')
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "RolePermission" ("roleId", "permissionId")
SELECT "Role"."id", "Permission"."id"
FROM "Role" CROSS JOIN "Permission"
WHERE "Role"."name" = 'ADMIN' AND "Permission"."key" = 'redirects.manage'
ON CONFLICT DO NOTHING;
