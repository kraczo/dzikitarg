CREATE TABLE guest_presence (
    visitor_id UUID PRIMARY KEY,
    last_guest_at TIMESTAMPTZ(3) NOT NULL,
    is_guest BOOLEAN NOT NULL DEFAULT true
);

CREATE INDEX guest_presence_last_guest_at_idx ON guest_presence (last_guest_at);
