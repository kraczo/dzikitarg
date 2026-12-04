ALTER TABLE "items" ADD COLUMN "size_variants" JSONB;
ALTER TABLE "orders" ADD COLUMN "variant_size" TEXT, ADD COLUMN "variant_unit_price" DECIMAL(12,2);
