-- migrate:up
CREATE TABLE ga4_daily_metrics (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    page_id bigint NOT NULL REFERENCES pages(id) ON DELETE CASCADE,
    date date NOT NULL,
    sessions int NOT NULL CHECK (sessions >= 0),
    page_views int NOT NULL CHECK (page_views >= 0),
    active_users int NOT NULL CHECK (active_users >= 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (page_id, date)
);

-- migrate:down
DROP TABLE ga4_daily_metrics;
