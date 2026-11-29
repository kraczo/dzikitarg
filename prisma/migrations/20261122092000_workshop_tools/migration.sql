-- AlterTable
ALTER TABLE "items" ADD COLUMN     "workshop" JSONB;

-- CreateTable
CREATE TABLE "offer_templates" (
    "id" TEXT NOT NULL,
    "owner_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "values" JSONB NOT NULL,

    CONSTRAINT "offer_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inspiration_lists" (
    "id" TEXT NOT NULL,
    "owner_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "share_token" TEXT,

    CONSTRAINT "inspiration_lists_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inspiration_entries" (
    "list_id" TEXT NOT NULL,
    "item_id" TEXT NOT NULL,
    "added_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inspiration_entries_pkey" PRIMARY KEY ("list_id","item_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "offer_templates_owner_id_name_key" ON "offer_templates"("owner_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "inspiration_lists_share_token_key" ON "inspiration_lists"("share_token");

-- CreateIndex
CREATE INDEX "inspiration_lists_owner_id_idx" ON "inspiration_lists"("owner_id");

-- AddForeignKey
ALTER TABLE "offer_templates" ADD CONSTRAINT "offer_templates_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspiration_lists" ADD CONSTRAINT "inspiration_lists_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspiration_entries" ADD CONSTRAINT "inspiration_entries_list_id_fkey" FOREIGN KEY ("list_id") REFERENCES "inspiration_lists"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspiration_entries" ADD CONSTRAINT "inspiration_entries_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

