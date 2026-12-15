BEGIN;
ALTER TABLE "orders" ADD COLUMN "reminder_at" TIMESTAMP(3), ADD COLUMN "basket" JSONB;
ALTER TABLE "users" ADD COLUMN "invited_by" TEXT, ADD COLUMN "watch_settings" JSONB;
CREATE TABLE "studio_metrics" (
  "day" DATE NOT NULL, "seller_id" TEXT NOT NULL, "item_id" TEXT NOT NULL,
  "kind" TEXT NOT NULL, "hits" INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY ("seller_id","day","item_id","kind")
);
COMMIT;
