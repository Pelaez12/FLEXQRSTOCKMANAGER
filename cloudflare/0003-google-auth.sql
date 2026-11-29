CREATE TABLE IF NOT EXISTS users(
 id TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE COLLATE NOCASE,google_sub TEXT UNIQUE,name TEXT NOT NULL,
 role TEXT NOT NULL CHECK(role IN('owner','cashier','inventory')),active INTEGER NOT NULL DEFAULT 1 CHECK(active IN(0,1)),
 version INTEGER NOT NULL DEFAULT 0,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS auth_sessions(id_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),csrf TEXT NOT NULL,created_at INTEGER NOT NULL,expires_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS idx_auth_sessions_user ON auth_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_auth_sessions_expiry ON auth_sessions(expires_at);
CREATE TABLE IF NOT EXISTS auth_challenges(id_hash TEXT PRIMARY KEY,nonce TEXT NOT NULL,csrf TEXT NOT NULL,expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS auth_rate_limits(bucket TEXT PRIMARY KEY,count INTEGER NOT NULL,expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS audit_log(id TEXT PRIMARY KEY,actor_id TEXT NOT NULL REFERENCES users(id),actor_email TEXT NOT NULL,action TEXT NOT NULL,target_type TEXT NOT NULL,target_id TEXT NOT NULL,before_json TEXT,after_json TEXT,created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS idx_audit_log_created ON audit_log(created_at);
CREATE INDEX IF NOT EXISTS idx_audit_log_target ON audit_log(target_type,target_id,created_at);
CREATE TABLE IF NOT EXISTS mutation_guards(id TEXT PRIMARY KEY,ok INTEGER NOT NULL CHECK(ok=1));
CREATE TRIGGER IF NOT EXISTS protect_last_owner_update BEFORE UPDATE OF role,active ON users
WHEN OLD.role='owner' AND OLD.active=1 AND (NEW.role<>'owner' OR NEW.active=0) AND (SELECT COUNT(*) FROM users WHERE role='owner' AND active=1)=1
BEGIN SELECT RAISE(ABORT,'No se puede desactivar al último propietario'); END;
CREATE TRIGGER IF NOT EXISTS protect_last_owner_delete BEFORE DELETE ON users
WHEN OLD.role='owner' AND OLD.active=1 AND (SELECT COUNT(*) FROM users WHERE role='owner' AND active=1)=1
BEGIN SELECT RAISE(ABORT,'No se puede eliminar al último propietario'); END;
INSERT OR IGNORE INTO users(id,email,name,role,created_at,updated_at) VALUES('owner-initial','fabrizziopelaez91@gmail.com','Propietario','owner',unixepoch(),unixepoch());
INSERT OR IGNORE INTO schema_migrations(version) VALUES('0003-google-auth');
