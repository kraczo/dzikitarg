ALTER TABLE orders
  ADD COLUMN additional_tracking_numbers TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN tracking_email_due_at TIMESTAMP(3),
  ADD COLUMN payment_confirmed_at TIMESTAMP(3);
CREATE INDEX orders_tracking_email_due_at_idx ON orders (tracking_email_due_at);
