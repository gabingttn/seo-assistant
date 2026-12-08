-- migrate:up
CREATE TABLE google_connections(
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    account_id bigint NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    google_email text NOT NULL,
    scopes text NOT NULL,
    refresh_token_encrypted text NOT NULL, 
    created_at timestamptz NOT NULL DEFAULT now()
);

-- migrate:down
DROP TABLE google_connections;
