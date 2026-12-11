-- AlterTable
ALTER TABLE "Article" ADD COLUMN "topic" TEXT;
ALTER TABLE "Article" ADD COLUMN "type" TEXT;

-- CreateIndex
CREATE INDEX "Article_topic_idx" ON "Article"("topic");

-- CreateIndex
CREATE INDEX "Article_type_idx" ON "Article"("type");
