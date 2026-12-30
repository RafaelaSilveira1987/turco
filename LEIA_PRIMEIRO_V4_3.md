# Turco Rafa & Emre — V4.3 | MP3 na VPS e avisos integrados

## O que muda
- Áudios MP3 por flashcard ficam armazenados em **tabela exclusiva `user_audio` do PostgreSQL `turco_rafa_emre`** (BYTEA); não dependem do armazenamento do Android nem do filesystem efêmero do Docker.
- Limites: **8 MiB por MP3 e 300 MiB por conta**; upload autenticado e protegido por CSRF; só o proprietário pode listar/ouvir/excluir seu áudio.
- Os botões `Anexar MP3`, `Ouvir`, `Mais devagar`, `Remover MP3` e `Migrar áudios antigos` usam a VPS.
- Mensagens de sucesso/erro aparecem em **toasts do aplicativo**, e confirmações sensíveis aparecem em **modais personalizados**, sem `alert()`/`confirm()` nativos.
- O backup JSON continua cobrindo progresso, cartões e caderno; **MP3s não entram no JSON** e devem ser preservados pelo backup regular do **PostgreSQL turco**. A tela deixa isso explícito.

## Instalação segura — SEM apagar dados
1. Confirme que a V4.2 funciona: login, caderno, conclusão e PostgreSQL. Exporte **Progresso → Backup JSON** e faça backup do banco `postgres-turco` pelo EasyPanel antes de alterar o código.
2. No **terminal do `postgres-turco`**, execute a migração aditiva abaixo (ou copie `migration_004_audio.sql` para o container e rode com `psql -f`):

```sh
psql -v ON_ERROR_STOP=1 -U turco_app -d turco_rafa_emre <<'SQL'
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
SQL
```

3. Confirme a tabela: `psql -U turco_app -d turco_rafa_emre -c "SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename='user_audio';"`
4. Faça upload de **todos os arquivos** deste pacote na **raiz** do GitHub `RafaelaSilveira1987/turco`, mantendo o histórico anterior em um commit/branch. Destaques: `audio.php`, `api.php`, `apache-vhost.conf`, `Dockerfile`, `app.js`, `styles.css`, `app-shell.html`.
5. No EasyPanel, faça deploy **somente de `rs-english → turkish-web`**, mantendo as variáveis já configuradas e a porta 80. **Não** faça deploy do serviço `postgres-turco` nem altere `rs_english`.
6. Faça login, abra Flashcards, selecione um cartão, escolha **Enviar MP3 à VPS**, teste a reprodução, saia/entre novamente e teste no Android.
7. Para migrar MP3s do IndexedDB legado **do mesmo domínio/navegador**, clique **☁ Migrar áudios antigos**. Se o áudio estava em uma PWA desinstalada com outro domínio, talvez não seja recuperável automaticamente: será preciso anexar o arquivo original.

## Verificações
- `GET /api/audio?list=1` **sem login** → `401`. Com sessão → lista JSON.
- `GET /api/audio?card=...` com sessão e MP3 cadastrado → `200 audio/mpeg`; sem MP3 → `404`.
- `POST /api/audio` com multipart + CSRF → `200 JSON`; sem sessão → `401`; sem CSRF → `403`.
- `DELETE /api/audio?card=...` com CSRF → `200`; elimina somente o MP3 do usuário, não o cartão.
- Banco: `SELECT u.username, COUNT(a.card_id) AS mp3s, COALESCE(SUM(a.size_bytes),0) AS bytes FROM users u LEFT JOIN user_audio a ON a.user_id=u.id GROUP BY u.username;`
- Salvar anotação e recarregar, conferir que `user_progress.revision` sobe e não há regressão da V4.2.
- Testar confirmação de exclusão e logout: aparecerá modal verde, sem janela de alerta do navegador.

## Limites/observações
- **Não gera automaticamente MP3 em turco.** Os áudios são anexados pelo usuário; quando inexistentes, o app usa voz `tr` disponível no dispositivo.
- A **PWA continua online** e exige login; áudio não é disponibilizado offline automaticamente.
- O aviso nativo do navegador ao abandonar uma página com alterações *ainda não salvas* continua intencionalmente: serve para proteger os dados. Avisos visuais comuns foram substituídos.
- Não se trata de notificações push do Android (que exigiriam permissão e um serviço de push separado).
- Não coloque credenciais nem áudios privados no GitHub. Configure backup do banco com política de retenção; arquivos BYTEA serão preservados nesses backups.
- Se houver erro HTTP 503 em `/api/audio`, confirme que a migração SQL foi executada no banco correto antes do deploy.
