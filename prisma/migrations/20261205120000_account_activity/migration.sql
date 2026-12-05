ALTER TABLE daily_user_activity ADD COLUMN login_count integer, ADD COLUMN last_login_at timestamptz(3);
-- Historical presence alone does not establish how many logins occurred.
ALTER TABLE daily_user_activity ALTER COLUMN login_count SET DEFAULT 0;

CREATE TABLE account_click_streams (
    day date NOT NULL,
    user_id text NOT NULL,
    stream_id uuid NOT NULL,
    clicks integer NOT NULL CHECK (clicks > 0),
    PRIMARY KEY (day, user_id, stream_id),
    FOREIGN KEY (day, user_id) REFERENCES daily_user_activity(day, user_id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE FUNCTION record_account_login() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO daily_user_activity (day, user_id, last_seen_at, login_count, last_login_at)
    VALUES ((now() AT TIME ZONE 'Europe/Warsaw')::date, NEW.user_id, now(), 1, now())
    ON CONFLICT (day, user_id) DO UPDATE SET
        last_seen_at = greatest(daily_user_activity.last_seen_at, EXCLUDED.last_seen_at),
        login_count = coalesce(daily_user_activity.login_count, 0) + 1,
        last_login_at = greatest(daily_user_activity.last_login_at, EXCLUDED.last_login_at);
    RETURN NULL;
END;
$$;
CREATE TRIGGER record_account_login AFTER INSERT ON sessions
FOR EACH ROW EXECUTE FUNCTION record_account_login();
