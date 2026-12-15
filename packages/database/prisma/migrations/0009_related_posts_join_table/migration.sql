ALTER TABLE "RelatedPosts" RENAME TO "_RelatedPosts";
ALTER INDEX "RelatedPosts_AB_unique" RENAME TO "_RelatedPosts_AB_unique";
ALTER INDEX "RelatedPosts_B_index" RENAME TO "_RelatedPosts_B_index";
ALTER TABLE "_RelatedPosts" RENAME CONSTRAINT "RelatedPosts_A_fkey" TO "_RelatedPosts_A_fkey";
ALTER TABLE "_RelatedPosts" RENAME CONSTRAINT "RelatedPosts_B_fkey" TO "_RelatedPosts_B_fkey";
