-- Execute APENAS no banco turco_rafa_emre, como usuário turco_app.
BEGIN;
CREATE TABLE IF NOT EXISTS users (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 username TEXT NOT NULL UNIQUE,
 password_hash TEXT NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 active BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE IF NOT EXISTS user_progress (
 user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 state JSONB NOT NULL DEFAULT '{}'::jsonb,
 revision BIGINT NOT NULL DEFAULT 0,
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS login_attempts (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 username TEXT NOT NULL,
 ip_hash CHAR(64) NOT NULL,
 attempted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS login_attempts_window ON login_attempts (username,ip_hash,attempted_at DESC);
CREATE TABLE IF NOT EXISTS user_audio (
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  card_id VARCHAR(120) NOT NULL,
  payload BYTEA NOT NULL,
  size_bytes INTEGER NOT NULL CHECK(size_bytes BETWEEN 128 AND 8388608),
  original_name VARCHAR(180) NOT NULL DEFAULT 'audio.mp3',
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id,card_id)
);
CREATE INDEX IF NOT EXISTS idx_user_audio_uploaded ON user_audio(user_id,uploaded_at DESC);
COMMIT;
