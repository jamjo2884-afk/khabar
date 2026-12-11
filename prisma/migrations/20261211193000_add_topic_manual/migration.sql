-- نگه داشتن دسته‌ای که کاربر خودش انتخاب کرده است.
ALTER TABLE "Article" ADD COLUMN "topicManual" BOOLEAN NOT NULL DEFAULT false;
