ALTER TABLE users ADD COLUMN shipping_size TEXT;
ALTER TABLE orders ADD COLUMN shipping_size TEXT, ADD COLUMN checkout_key TEXT;
CREATE UNIQUE INDEX orders_checkout_key_key ON orders(checkout_key);
