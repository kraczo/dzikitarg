ALTER TYPE "PaymentType" ADD VALUE 'LISTING_CREDITS';
ALTER TABLE users ADD stripe_account_id text UNIQUE, ADD stripe_ready boolean NOT NULL DEFAULT false, ADD pro_enabled boolean NOT NULL DEFAULT false, ADD listing_credits integer NOT NULL DEFAULT 0;
ALTER TABLE items ADD promoted_until timestamp(3), ADD commission_bps integer NOT NULL DEFAULT 0;
CREATE INDEX items_seller_publication ON items(seller_id, created_at);
ALTER TABLE orders ADD stripe_session_id text UNIQUE, ADD stripe_url text, ADD platform_fee_grosz integer NOT NULL DEFAULT 0;
ALTER TABLE promote_payments ADD credits integer NOT NULL DEFAULT 0, ADD terms_version text;
