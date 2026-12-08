-- migrate:up
CREATE TABLE search_queries (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    website_id bigint NOT NULL REFERENCES websites(id) ON DELETE CASCADE,
    query text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (website_id, query)
);

-- migrate:down
DROP TABLE search_queries;
