-- The local application permits one initial account, including concurrent setup requests.
ALTER TABLE app_users ADD COLUMN singleton_key BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE app_users ADD CONSTRAINT uq_single_local_account UNIQUE (singleton_key);
ALTER TABLE app_users ADD CONSTRAINT ck_single_local_account CHECK (singleton_key = TRUE);
