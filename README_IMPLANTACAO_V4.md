# V4.2 — Correção definitiva de roteamento da API (Apache 405)

**Falha observada em produção:** `PUT /api/state` respondia `405 Method Not Allowed`, `Allow: OPTIONS, HEAD, GET, POST`, com página HTML gerada pelo Apache. Isso significa que o método PUT não estava chegando à API PHP. O banco e o login estavam corretos, mas a importação não era persistida.

**Correção aplicada:** o Dockerfile copia `apache-vhost.conf` como VirtualHost da aplicação. As regras de `/api/state` e `/api/logout` ficam diretamente no Apache, eliminando dependência de `.htaccess` (arquivo oculto que pode faltar num upload GitHub). O build executa `apache2ctl -t` e falha se houver erro de sintaxe. A API continua exigindo sessão, CSRF e revisão no PostgreSQL.

**Para aplicar:** faça backup JSON da aba atual ANTES de atualizá-la; mantenha o JSON original em segurança. Suba na **raiz** do repositório `turco` todos os arquivos deste pacote, especialmente **`Dockerfile` e `apache-vhost.conf`**, sem subpasta. EasyPanel `rs-english → turkish-web` deve continuar usando Dockerfile e porta 80. Não altere `postgres-turco`, tabelas, usuário, senhas ou os serviços ingleses. Faça deploy **apenas** do `turkish-web`.

**Testes essenciais após deploy:**

- Abra uma aba anônima e acesse `https://turco.rsdigitallab.com/api/state`: deve responder `401` **sem** sessão. Respostas `405`, `404` ou `200` com HTML sinalizam falha no roteamento.
- Sem login, `https://turco.rsdigitallab.com/data.js` deve retornar `401` (conteúdo privado não fica público).
- Entre no aplicativo, importe o backup JSON, aguarde `✓ Salvo na VPS (revisão N)` com `N ≥ 1`. Em DevTools Network, `PUT /api/state` deve responder `200` com JSON. **Só depois** recarregue a página.
- PostgreSQL: `SELECT u.username, COALESCE(p.revision,0) AS revision, p.updated_at FROM users u LEFT JOIN user_progress p ON p.user_id=u.id;` deve mostrar `revision ≥ 1`.
- Faça logout e login, confirme que o progresso continua. Verifique caderno, conclusão de sessões e flashcards.

**Segurança:** como o cabeçalho `Cookie` de uma sessão foi compartilhado durante o diagnóstico, após preservar/exportar dados locais, encerre e reinicie a sessão. Nunca compartilhe senhas, cookies, tokens CSRF ou JSON com dados pessoais em prints. Se o token continuar em uso após logout, invalide sessões no servidor.

**Limitação conhecida:** MP3s anexados localmente via IndexedDB não são transferidos neste backup JSON. Não apague dados locais de um dispositivo com MP3s antes de salvá-los separadamente.

---

# V4.1 — Correção crítica de persistência após importar backup

**Causa identificada no código:** a V4 mostrava o conteúdo importado antes de o servidor confirmar a gravação. Falhas HTTP (por exemplo 422/409/503) podiam deixar o progresso apenas na memória da aba.

**Correção:** a importação agora aguarda a confirmação do PostgreSQL, informa o erro HTTP quando houver falha, identifica revisão gravada e serializa o salvamento. Arquivos MP3 não fazem parte do JSON e continuam apenas no IndexedDB local; NÃO são migrados por este pacote.

**Implantação segura:** faça backup do repositório e do banco `postgres-turco`; atualize os arquivos da V4 do repositório `turco` para esta V4.1; mantenha as variáveis existentes e execute deploy somente no `turkish-web`. Não recrie usuários nem tabelas. Em seguida, efetue login, importe o backup, aguarde mensagem confirmando gravação e recarregue a página para validar. Caso falhe, anote o código HTTP mostrado (sem revelar senhas), mantenha o JSON original e não recarregue antes de exportar o estado na aba.

# Turco Rafa & Emre — V4 (VPS / PostgreSQL / login)

## O que está implementado

- Login com senha armazenada como hash no PostgreSQL; cookie Secure, HttpOnly e SameSite=Lax, token CSRF, bloqueio temporário por tentativas.
- Conteúdo do aplicativo e dados do aluno exigem login (Apache + PHP). A PWA mantém a interface e as 24 aulas/566 cartões.
- Caderno, sessões, cartões personalizados e revisões persistem em JSONB no PostgreSQL com `revision` (evita sobrescrever mudanças concorrentes sem aviso).
- Importação de backup JSON da V3, exportação JSON/CSV e registro da sincronização.
- Esta V4 é **online**. A política de cache privado foi desativada intencionalmente: não há edição offline até construirmos uma fila e resolução de conflitos segura.
- Áudios MP3 anexados na V3 ainda ficam no IndexedDB local (não entram no banco nem no backup JSON). Biblioteca de MP3 na VPS é uma fase separada.

## 0. Antes de mexer

1. Exporte **Progresso → Backup JSON** na V3 de cada dispositivo que tenha notas. Guarde em local seguro.
2. Faça backup do serviço `postgres` atual e verifique restauração. **Não altere `rs_english`, o usuário `rsenglish`, nem os containers `web` e `adminer`.**
3. Faça um backup do repositório/arquivos V3. Implante V4 somente depois de preparar banco e variáveis.
4. Use sempre HTTPS. Não coloque senhas, URL de conexão ou backups de usuário no GitHub.

## 1. Criar banco separado na instância PostgreSQL existente

Em terminal **psql administrativo** do PostgreSQL (no EasyPanel, conforme permissões atuais):

```sql
CREATE ROLE turco_app LOGIN;
```

Ajuste uma senha forte **interativamente** no psql com `\password turco_app`, evitando colar senha no histórico SQL; em seguida:

```sql
CREATE DATABASE turco_rafa_emre OWNER turco_app;
```

`CREATE DATABASE` deve ser executado fora de uma transação. Se o usuário atual não tiver permissão para criar roles/bancos, use a conta administrativa autorizada, sem elevar permissões da conta do app de inglês. Você também pode criar via Adminer, desde que a senha seja definida de modo seguro.

Conecte-se agora **ao banco `turco_rafa_emre` como `turco_app`** e execute `schema.sql` (nunca no banco `rs_english`). Exemplo CLI:

```sh
psql -h rs-english_postgres-turco -U turco_app -d turco_rafa_emre -f schema.sql
```

Confira as tabelas `users`, `user_progress`, `login_attempts` no banco novo. Essas tabelas não são necessárias no inglês.

## 2. Configurar o serviço turkish-web

No GitHub, faça upload **dos arquivos desta pasta na raiz** do repositório de turco, em uma branch de V4 testada. Atualize o serviço `turkish-web` no EasyPanel, método **Dockerfile**, caminho `Dockerfile` na raiz, contexto `/`, porta interna **80**.

Nas variáveis do serviço (EasyPanel → Ambiente), defina separadamente:

```ini
DB_HOST=rs-english_postgres-turco
DB_PORT=5432
DB_NAME=turco_rafa_emre
DB_USER=turco_app
DB_PASSWORD=<DEFINIR_NO_EASYPANEL_SEM_COMPARTILHAR>
```

Defina `DB_PASSWORD` apenas no EasyPanel/gerenciador de segredos — jamais no repositório. A conexão ao banco é **interna**, não publique a porta 5432. Preserve `https://turco.rsdigitallab.com/` → HTTP 80.

**Atenção:** ao atualizar, o container deixa de ser Nginx para rodar Apache/PHP. A porta do serviço continua 80. Não reconfigure os serviços do inglês.

## 3. Criar a primeira conta de acesso

Depois de executar `schema.sql` e confirmar as variáveis, abra o terminal interativo do container `turkish-web` no EasyPanel e execute:

```sh
php bin/create_user.php rafa
```

Digite a senha no terminal quando solicitado (mínimo 12 caracteres, não aparece na tela). **Não envie a senha para o chat.** A criação de usuário não é pública; o aplicativo não oferece cadastro aberto. Para outro nome, use seu usuário desejado como argumento.

## 4. Testes de homologação

- Sem login: abrir `/` → formulário; `/data.js`, `/app.js` e `/apostila.pdf` → HTTP 401.
- Login inválido → não abre; login válido → aulas, flashcards e caderno.
- Caderno: criar anotação, aguardar `✓ Salvo na VPS`, sair e entrar novamente → anotação persiste.
- Importar **uma vez** backup JSON da V3 após entrar e confirmar que a conta está vazia. Aguarde `✓ Salvo na VPS` e reabra.
- Em dois dispositivos: altere dados no A e recarregue B antes de editar. Se ambos editarem versões diferentes, a API deve retornar HTTP 409 e avisar sem sobrescrever.
- Sem internet: **V4 não promete edição offline**. A sincronização exige conexão.
- Exportar backup JSON depois da migração; checar disponibilidade de restaurar.

## 5. Reversão

Não apague o serviço postgres nem o banco novo se um deploy falhar. Refaça o deploy do commit V3 **somente depois de preservar o backup JSON da V4**. O progresso não será automaticamente restaurado na V3; a versão antiga usa localStorage. Mantenha backups e evite atualizar vários aparelhos simultaneamente.

## Limites conhecidos

- Os MP3 anexados individualmente pela V3 continuam locais no dispositivo; **não** foram migrados.
- Login/sessão exigem HTTPS e PostgreSQL ativo.
- Não há recuperação automática de senha nem cadastro público; administração via CLI.
- O banco guarda um documento JSONB por usuário para compatibilidade imediata com V3. Normalização por tabelas e sincronização offline podem ser adicionadas após homologação.
- Nenhuma alteração foi executada diretamente na sua VPS ou no serviço PostgreSQL nesta entrega.
