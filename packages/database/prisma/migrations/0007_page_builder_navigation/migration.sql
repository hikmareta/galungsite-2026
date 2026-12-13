ALTER TABLE "Page" ADD COLUMN "publishedAt" TIMESTAMP(3);
ALTER TABLE "MenuItem" ADD COLUMN "locale" "Locale" NOT NULL DEFAULT 'id';
CREATE INDEX "MenuItem_menuId_locale_sortOrder_idx" ON "MenuItem"("menuId", "locale", "sortOrder");
