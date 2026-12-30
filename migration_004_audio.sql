-- MIGRACAO 004 - EXECUTAR SOMENTE EM turco_rafa_emre como turco_app.
-- Adiciona midias privadas, sem alterar user_progress nem os dados de ingles.
BEGIN;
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
