ALTER TABLE "portfolios"
  ADD COLUMN "theme" TEXT NOT NULL DEFAULT 'studio' CHECK ("theme" IN ('studio', 'gallery', 'journal')),
  ADD COLUMN "palette" TEXT NOT NULL DEFAULT 'clay' CHECK ("palette" IN ('clay', 'olive', 'indigo'));
