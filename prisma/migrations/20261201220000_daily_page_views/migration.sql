CREATE TABLE daily_page_views (
    day date PRIMARY KEY,
    views bigint NOT NULL DEFAULT 0
);

INSERT INTO daily_page_views (day) VALUES ((now() AT TIME ZONE 'Europe/Warsaw')::date);
