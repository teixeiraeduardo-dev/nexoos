-- Código de recuperação (somente o hash) e vínculo opcional com uma conta Google.
ALTER TABLE app_users ADD COLUMN recovery_code_hash VARCHAR(255);
ALTER TABLE app_users ADD COLUMN google_subject VARCHAR(255);
ALTER TABLE app_users ADD COLUMN password_set BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE app_users ADD CONSTRAINT uq_app_users_google_subject UNIQUE (google_subject);
