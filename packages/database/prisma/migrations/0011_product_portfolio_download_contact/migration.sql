CREATE TYPE "ContactStatus" AS ENUM ('NEW', 'IN_PROGRESS', 'CLOSED');

CREATE TABLE "Product" (
  "id" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
  "featuredImageId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Product_key_key" ON "Product"("key");
CREATE INDEX "Product_status_idx" ON "Product"("status");
CREATE INDEX "Product_featuredImageId_idx" ON "Product"("featuredImageId");
ALTER TABLE "Product" ADD CONSTRAINT "Product_featuredImageId_fkey"
  FOREIGN KEY ("featuredImageId") REFERENCES "Media"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "ProductTranslation" (
  "id" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "locale" "Locale" NOT NULL,
  "title" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "tagline" TEXT,
  "description" TEXT,
  "features" JSONB NOT NULL,
  "howItWorks" JSONB NOT NULL,
  "useCases" JSONB NOT NULL,
  "seoTitle" TEXT,
  "seoDescription" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ProductTranslation_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ProductTranslation_productId_locale_key" ON "ProductTranslation"("productId", "locale");
CREATE UNIQUE INDEX "ProductTranslation_locale_slug_key" ON "ProductTranslation"("locale", "slug");
CREATE INDEX "ProductTranslation_locale_idx" ON "ProductTranslation"("locale");
ALTER TABLE "ProductTranslation" ADD CONSTRAINT "ProductTranslation_productId_fkey"
  FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "DownloadRelease" (
  "id" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "locale" "Locale" NOT NULL DEFAULT 'id',
  "platform" TEXT NOT NULL,
  "version" TEXT NOT NULL,
  "downloadUrl" TEXT NOT NULL,
  "fileName" TEXT,
  "sizeBytes" INTEGER,
  "checksum" TEXT,
  "systemRequirements" JSONB NOT NULL,
  "installationGuide" JSONB NOT NULL,
  "faq" JSONB NOT NULL,
  "releaseNotes" TEXT,
  "isPublished" BOOLEAN NOT NULL DEFAULT false,
  "releasedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "DownloadRelease_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "DownloadRelease_productId_platform_version_locale_key" ON "DownloadRelease"("productId", "platform", "version", "locale");
CREATE INDEX "DownloadRelease_productId_locale_isPublished_releasedAt_idx" ON "DownloadRelease"("productId", "locale", "isPublished", "releasedAt");
ALTER TABLE "DownloadRelease" ADD CONSTRAINT "DownloadRelease_productId_fkey"
  FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "PortfolioProject" (
  "id" TEXT NOT NULL,
  "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
  "category" TEXT,
  "year" INTEGER,
  "coverImageId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "publishedAt" TIMESTAMP(3),
  CONSTRAINT "PortfolioProject_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "PortfolioProject_status_publishedAt_idx" ON "PortfolioProject"("status", "publishedAt");
CREATE INDEX "PortfolioProject_category_year_idx" ON "PortfolioProject"("category", "year");
CREATE INDEX "PortfolioProject_coverImageId_idx" ON "PortfolioProject"("coverImageId");
ALTER TABLE "PortfolioProject" ADD CONSTRAINT "PortfolioProject_coverImageId_fkey"
  FOREIGN KEY ("coverImageId") REFERENCES "Media"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "PortfolioTranslation" (
  "id" TEXT NOT NULL,
  "projectId" TEXT NOT NULL,
  "locale" "Locale" NOT NULL,
  "title" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "excerpt" TEXT,
  "description" TEXT,
  "seoTitle" TEXT,
  "seoDescription" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PortfolioTranslation_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "PortfolioTranslation_projectId_locale_key" ON "PortfolioTranslation"("projectId", "locale");
CREATE UNIQUE INDEX "PortfolioTranslation_locale_slug_key" ON "PortfolioTranslation"("locale", "slug");
CREATE INDEX "PortfolioTranslation_locale_idx" ON "PortfolioTranslation"("locale");
ALTER TABLE "PortfolioTranslation" ADD CONSTRAINT "PortfolioTranslation_projectId_fkey"
  FOREIGN KEY ("projectId") REFERENCES "PortfolioProject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "PortfolioImage" (
  "projectId" TEXT NOT NULL,
  "mediaId" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "altText" TEXT,
  "caption" TEXT,
  CONSTRAINT "PortfolioImage_pkey" PRIMARY KEY ("projectId", "mediaId")
);
CREATE INDEX "PortfolioImage_mediaId_idx" ON "PortfolioImage"("mediaId");
CREATE INDEX "PortfolioImage_projectId_sortOrder_idx" ON "PortfolioImage"("projectId", "sortOrder");
ALTER TABLE "PortfolioImage" ADD CONSTRAINT "PortfolioImage_projectId_fkey"
  FOREIGN KEY ("projectId") REFERENCES "PortfolioProject"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PortfolioImage" ADD CONSTRAINT "PortfolioImage_mediaId_fkey"
  FOREIGN KEY ("mediaId") REFERENCES "Media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "ContactSubmission" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "subject" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "consent" BOOLEAN NOT NULL DEFAULT false,
  "status" "ContactStatus" NOT NULL DEFAULT 'NEW',
  "managedById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ContactSubmission_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ContactSubmission_status_createdAt_idx" ON "ContactSubmission"("status", "createdAt");
CREATE INDEX "ContactSubmission_email_idx" ON "ContactSubmission"("email");
ALTER TABLE "ContactSubmission" ADD CONSTRAINT "ContactSubmission_managedById_fkey"
  FOREIGN KEY ("managedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

INSERT INTO "Permission" ("id", "key", "description")
VALUES ('phase6-permission-contact-manage', 'contact.manage', 'Mengelola pesan masuk dari formulir kontak.')
ON CONFLICT ("key") DO NOTHING;
INSERT INTO "RolePermission" ("roleId", "permissionId")
SELECT "Role"."id", "Permission"."id"
FROM "Role" CROSS JOIN "Permission"
WHERE "Role"."name" = 'ADMIN' AND "Permission"."key" = 'contact.manage'
ON CONFLICT DO NOTHING;
