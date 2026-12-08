-- migrate:up
CREATE TABLE pages (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    website_id bigint NOT NULL REFERENCES websites(id) ON DELETE CASCADE,
    url text NOT NULL,
    title text,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (website_id, url)
);

-- migrate:down
DROP TABLE pages;
