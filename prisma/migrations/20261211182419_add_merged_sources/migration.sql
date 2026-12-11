-- CreateTable
CREATE TABLE "MergedSource" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "mergedArticleId" TEXT NOT NULL,
    "sourceArticleId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MergedSource_mergedArticleId_fkey" FOREIGN KEY ("mergedArticleId") REFERENCES "Article" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "MergedSource_sourceArticleId_fkey" FOREIGN KEY ("sourceArticleId") REFERENCES "Article" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
-- CreateIndex
CREATE UNIQUE INDEX "MergedSource_sourceArticleId_key" ON "MergedSource"("sourceArticleId");
-- CreateIndex
CREATE INDEX "MergedSource_mergedArticleId_idx" ON "MergedSource"("mergedArticleId");
