CREATE TABLE IF NOT EXISTS user_role_overrides (user_id TEXT PRIMARY KEY REFERENCES users(id), role TEXT NOT NULL CHECK(role='support'));
