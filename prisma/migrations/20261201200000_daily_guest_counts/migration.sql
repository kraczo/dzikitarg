BEGIN;
LOCK TABLE guest_presence IN SHARE ROW EXCLUSIVE MODE;

CREATE TABLE daily_guest_counts (
    day DATE PRIMARY KEY,
    visitors INTEGER NOT NULL
);

-- Earlier visits may already have been overwritten. Today's snapshot is complete.
INSERT INTO daily_guest_counts (day, visitors)
SELECT (now() AT TIME ZONE 'Europe/Warsaw')::date, count(*)::int
FROM guest_presence
WHERE last_guest_at >= date_trunc('day', now(), 'Europe/Warsaw');

CREATE FUNCTION count_daily_guest() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
    visit_day date := (NEW.last_guest_at AT TIME ZONE 'Europe/Warsaw')::date;
BEGIN
    IF TG_OP = 'UPDATE' THEN
        IF (OLD.last_guest_at AT TIME ZONE 'Europe/Warsaw')::date = visit_day THEN
            RETURN NULL;
        END IF;
    END IF;
    INSERT INTO daily_guest_counts (day, visitors) VALUES (visit_day, 1)
    ON CONFLICT (day) DO UPDATE SET visitors = daily_guest_counts.visitors + 1;
    RETURN NULL;
END;
$$;

CREATE TRIGGER record_daily_guest
AFTER INSERT OR UPDATE OF last_guest_at ON guest_presence
FOR EACH ROW EXECUTE FUNCTION count_daily_guest();
COMMIT;
