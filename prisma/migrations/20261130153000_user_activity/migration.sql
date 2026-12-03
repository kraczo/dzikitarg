CREATE TABLE "daily_user_activity" (
    "day" DATE NOT NULL,
    "user_id" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "last_seen_at" TIMESTAMPTZ(3) NOT NULL,
    PRIMARY KEY ("day", "user_id")
);

CREATE INDEX "daily_user_activity_last_seen_at_idx" ON "daily_user_activity" ("last_seen_at");
