BEGIN;
LOCK TABLE guest_presence IN SHARE ROW EXCLUSIVE MODE;

CREATE TABLE daily_guest_visits (
    day date NOT NULL,
    visitor_hash bytea NOT NULL,
    PRIMARY KEY (day, visitor_hash)
);

-- Seed recoverable browser-days while writes are paused, including visits followed by login.
INSERT INTO daily_guest_visits (day, visitor_hash)
SELECT g.day, sha256(uuid_send(p.visitor_id))
FROM guest_presence p
JOIN daily_guest_counts g ON g.day = (p.last_guest_at AT TIME ZONE 'Europe/Warsaw')::date;

CREATE OR REPLACE FUNCTION count_daily_guest() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
    visit_day date := (NEW.last_guest_at AT TIME ZONE 'Europe/Warsaw')::date;
BEGIN
    IF TG_OP = 'UPDATE' THEN
        IF (OLD.last_guest_at AT TIME ZONE 'Europe/Warsaw')::date = visit_day THEN
            RETURN NULL;
        END IF;
    END IF;
    INSERT INTO daily_guest_visits (day, visitor_hash)
    VALUES (visit_day, sha256(uuid_send(NEW.visitor_id)))
    ON CONFLICT DO NOTHING;
    IF FOUND THEN
        INSERT INTO daily_guest_counts (day, visitors) VALUES (visit_day, 1)
        ON CONFLICT (day) DO UPDATE SET visitors = daily_guest_counts.visitors + 1;
    END IF;
    RETURN NULL;
END;
$$;
COMMIT;
