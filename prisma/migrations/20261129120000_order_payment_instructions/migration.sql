ALTER TABLE "orders"
  ADD COLUMN "payment_instructions_ciphertext" TEXT,
  ADD COLUMN "payment_email_sent_at" TIMESTAMP(3),
  ADD COLUMN "payment_email_attempt_at" TIMESTAMP(3);
