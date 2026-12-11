-- CreateTable
CREATE TABLE "RewriteVersion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "articleId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "model" TEXT,
    "provider" TEXT,
    "gatePassed" BOOLEAN,
    "gateJson" TEXT,
    "source" TEXT NOT NULL DEFAULT 'rewrite',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RewriteVersion_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "Article" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "RewriteVersion_articleId_createdAt_idx" ON "RewriteVersion"("articleId", "createdAt");

