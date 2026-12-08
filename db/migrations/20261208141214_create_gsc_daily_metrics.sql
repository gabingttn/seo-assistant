-- migrate:up
CREATE TABLE gsc_daily_metrics (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    page_id bigint NOT NULL REFERENCES pages(id) ON DELETE CASCADE,
    query_id bigint NOT NULL REFERENCES search_queries(id) ON DELETE CASCADE,
    date date NOT NULL,
    clicks int NOT NULL CHECK (clicks >= 0),
    impressions int NOT NULL CHECK (impressions >= 0),
    position numeric NOT NULL CHECK (position >= 1),
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (page_id, query_id, date)
);

-- migrate:down
DROP TABLE gsc_daily_metrics;
