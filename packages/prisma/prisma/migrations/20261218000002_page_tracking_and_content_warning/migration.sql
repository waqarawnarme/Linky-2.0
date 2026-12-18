-- Page owners' analytics/ad pixel IDs and the sensitive-content warning.
ALTER TABLE "Page" ADD COLUMN "googleAnalyticsId" TEXT;
ALTER TABLE "Page" ADD COLUMN "metaPixelId" TEXT;
ALTER TABLE "Page" ADD COLUMN "tiktokPixelId" TEXT;
ALTER TABLE "Page" ADD COLUMN "contentWarning" BOOLEAN NOT NULL DEFAULT false;
