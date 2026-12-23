-- NexoOS Migration V4: DevPilot — Projetos Dev, Diário Dev, Snippets, Erros & Soluções e Trilhas de Estudo

-- 1. Projetos de Desenvolvimento de Software
CREATE TABLE IF NOT EXISTS dev_projects (
    id BIGSERIAL PRIMARY KEY,
    project_id BIGINT REFERENCES projects(id) ON DELETE SET NULL,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    languages VARCHAR(200),
    stack VARCHAR(255),
    github_repo VARCHAR(255),
    local_path VARCHAR(255),
    status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_dev_projects_status ON dev_projects(status);
CREATE INDEX IF NOT EXISTS idx_dev_projects_project_id ON dev_projects(project_id);

-- 2. Diário de Bordo / Sessões de Desenvolvimento (Dev Diary)
CREATE TABLE IF NOT EXISTS dev_sessions (
    id BIGSERIAL PRIMARY KEY,
    dev_project_id BIGINT NOT NULL REFERENCES dev_projects(id) ON DELETE CASCADE,
    session_date DATE NOT NULL,
    duration_minutes INT NOT NULL DEFAULT 0,
    activity_summary TEXT NOT NULL,
    challenges TEXT,
    next_steps TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_dev_sessions_project_id ON dev_sessions(dev_project_id);
CREATE INDEX IF NOT EXISTS idx_dev_sessions_date ON dev_sessions(session_date DESC);

-- 3. Biblioteca de Snippets de Código
CREATE TABLE IF NOT EXISTS snippets (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    description TEXT,
    language VARCHAR(50) NOT NULL DEFAULT 'plaintext',
    code_content TEXT NOT NULL,
    tags VARCHAR(200),
    dev_project_id BIGINT REFERENCES dev_projects(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_snippets_language ON snippets(language);
CREATE INDEX IF NOT EXISTS idx_snippets_dev_project_id ON snippets(dev_project_id);

-- 4. Base de Conhecimento de Erros e Soluções (Error Solutions)
CREATE TABLE IF NOT EXISTS error_solutions (
    id BIGSERIAL PRIMARY KEY,
    error_title VARCHAR(200) NOT NULL,
    error_message TEXT,
    stack_trace TEXT,
    language VARCHAR(50),
    technology VARCHAR(100),
    root_cause TEXT NOT NULL,
    solution TEXT NOT NULL,
    is_verified BOOLEAN NOT NULL DEFAULT TRUE,
    dev_project_id BIGINT REFERENCES dev_projects(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_error_solutions_tech ON error_solutions(technology);
CREATE INDEX IF NOT EXISTS idx_error_solutions_language ON error_solutions(language);
CREATE INDEX IF NOT EXISTS idx_error_solutions_verified ON error_solutions(is_verified);

-- 5. Trilhas de Estudo Técnico
CREATE TABLE IF NOT EXISTS study_tracks (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    description TEXT,
    category VARCHAR(50) DEFAULT 'GERAL',
    target_completion_date DATE,
    status VARCHAR(30) NOT NULL DEFAULT 'IN_PROGRESS',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_study_tracks_status ON study_tracks(status);
CREATE INDEX IF NOT EXISTS idx_study_tracks_category ON study_tracks(category);

-- 6. Passos / Etapas das Trilhas de Estudo
CREATE TABLE IF NOT EXISTS study_track_steps (
    id BIGSERIAL PRIMARY KEY,
    study_track_id BIGINT NOT NULL REFERENCES study_tracks(id) ON DELETE CASCADE,
    step_order INT NOT NULL DEFAULT 1,
    title VARCHAR(150) NOT NULL,
    description TEXT,
    resource_url VARCHAR(255),
    note_id BIGINT REFERENCES notes(id) ON DELETE SET NULL,
    completed BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_study_track_steps_track_id ON study_track_steps(study_track_id);
CREATE INDEX IF NOT EXISTS idx_study_track_steps_order ON study_track_steps(study_track_id, step_order);
