CREATE TABLE ai_usage_tracking (
  id integer PRIMARY KEY CHECK (id = 1),
  started_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO ai_usage_tracking (id) VALUES (1);
CREATE TABLE ai_usage_events (
  id text PRIMARY KEY,
  occurred_at timestamptz NOT NULL,
  model text NOT NULL,
  tier text NOT NULL,
  status text NOT NULL,
  image_count integer NOT NULL CHECK (image_count BETWEEN 1 AND 3),
  input_tokens integer,
  output_tokens integer,
  cached_tokens integer,
  cache_write_tokens integer,
  cost_usd numeric(20,12),
  price_version text NOT NULL
);
CREATE INDEX ai_usage_events_occurred_at_idx ON ai_usage_events (occurred_at);
