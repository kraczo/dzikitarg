BEGIN;
SET LOCAL lock_timeout='3s';
CREATE TABLE "catalog_counts" (
  day date NOT NULL, source text NOT NULL, status integer NOT NULL, hits integer NOT NULL DEFAULT 1,
  PRIMARY KEY(day,source,status)
);
ALTER TABLE orders ADD COLUMN marked_shipped_at timestamp(3), ADD COLUMN promised_lead text;
ALTER TABLE user_reviews ADD COLUMN photo_id text REFERENCES stored_files(id) ON DELETE SET NULL;
COMMIT;
