-- migrate:up
ALTER TABLE google_connections ADD CONSTRAINT unique_google_connection UNIQUE (account_id, google_email);

-- migrate:down
ALTER TABLE google_connections DROP CONSTRAINT unique_google_connection;
