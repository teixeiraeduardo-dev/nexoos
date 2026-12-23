-- Várias contas no mesmo computador: cada registro passa a ter dono.
ALTER TABLE app_users DROP CONSTRAINT IF EXISTS ck_single_local_account;
ALTER TABLE app_users DROP CONSTRAINT IF EXISTS uq_single_local_account;
ALTER TABLE app_users DROP COLUMN IF EXISTS singleton_key;

ALTER TABLE app_users ADD COLUMN avatar TEXT;
ALTER TABLE app_users ADD COLUMN preferences TEXT;

-- Os dados existentes pertencem à conta mais antiga, a única permitida até a V6.
DO $$
DECLARE
    first_user BIGINT := (SELECT MIN(id) FROM app_users);
    t TEXT;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'projects', 'project_milestones', 'goals', 'goal_milestones', 'tasks', 'habits', 'habit_logs',
        'weekly_reviews', 'notes', 'note_tags', 'note_relations', 'dev_projects', 'dev_sessions',
        'snippets', 'error_solutions', 'study_tracks', 'study_track_steps'
    ] LOOP
        EXECUTE format('ALTER TABLE %I ADD COLUMN owner_id BIGINT', t);
        EXECUTE format('UPDATE %I SET owner_id = %L', t, first_user);
        EXECUTE format('DELETE FROM %I WHERE owner_id IS NULL', t);
        EXECUTE format('ALTER TABLE %I ALTER COLUMN owner_id SET NOT NULL', t);
        EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I FOREIGN KEY (owner_id) REFERENCES app_users(id) ON DELETE CASCADE',
                       t, 'fk_' || t || '_owner');
        EXECUTE format('CREATE INDEX %I ON %I(owner_id)', 'idx_' || t || '_owner', t);
    END LOOP;
END $$;

ALTER TABLE weekly_reviews DROP CONSTRAINT IF EXISTS weekly_reviews_week_start_date_key;
ALTER TABLE weekly_reviews ADD CONSTRAINT uq_weekly_review_owner_week UNIQUE (owner_id, week_start_date);

-- Códigos de 5 dígitos enviados por e-mail (somente o hash).
CREATE TABLE verification_codes (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    purpose VARCHAR(30) NOT NULL,
    code_hash VARCHAR(255) NOT NULL,
    target_email VARCHAR(60),
    attempts INT NOT NULL DEFAULT 0,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_verification_codes_user ON verification_codes(user_id, purpose);

-- Contas salvas neste computador: o token fica num cookie HttpOnly; aqui só o hash.
CREATE TABLE remembered_accounts (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_remembered_accounts_user ON remembered_accounts(user_id);
