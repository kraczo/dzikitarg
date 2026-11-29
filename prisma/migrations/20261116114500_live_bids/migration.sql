ALTER TABLE "bids" ALTER COLUMN "auction_id" DROP NOT NULL;
ALTER TABLE "bids" ADD COLUMN "live_auction_id" TEXT;
