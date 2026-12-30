# Turco Rafa & Emre — V4.4 | Treino de voz e biblioteca

## Mudanças desta versão

1. **Flashcards → Treinar minha pronúncia:** ouça o MP3 de referência (quando existir), toque em Gravar, diga a expressão, pare e ouça sua própria voz. O microfone interrompe automaticamente após 20 segundos.
2. **Áudios:** nova aba que lista os MP3 de referência já armazenados no PostgreSQL; escute ou inicie treino com a frase escolhida.
3. **Verificar palavras faladas (experimental):** o navegador tenta reconhecer uma **nova fala** em turco (`tr-TR`) e mostra o texto reconhecido ao lado da expressão. Há consentimento antes de abrir esse recurso.
4. **Gravação de treino temporária:** fica apenas na memória do navegador; pode ser reproduzida ou baixada. **Não é enviada à VPS, não sincroniza entre dispositivos, nem entra no backup.** Cada gravação nova substitui a anterior; recarregar a página a elimina.
5. O reconhecimento de palavras **não comprova pronúncia correta**. Não há nota de sotaque, análise fonética, nem correção de entonação; isso demandaria uma solução validada separadamente.
6. Login, API, estado do usuário e tabela `user_audio` **não foram alterados**; **nenhuma migração SQL** nesta versão.

## Instalação sem risco

1. Preserve a versão V4.3 em um commit/ZIP antes de modificar arquivos e exporte o backup JSON do app.
2. Faça uma cópia de segurança real do **`postgres-turco`**, que contém progresso, caderno e MP3 de referência.
3. Envie SOMENTE `app.js`, `app-shell.html` e `styles.css` deste pacote para a raiz do repositório `RafaelaSilveira1987/turco`, substituindo os arquivos equivalentes da V4.3. Não altere PHP, Apache, SQL, PostgreSQL, credenciais nem serviços de inglês.
4. EasyPanel `rs-english → turkish-web`: mantenha Dockerfile, variáveis existentes e porta interna 80; implante apenas `turkish-web`.
5. Computador: faça login e abra a aba **Áudios**. No Android: feche/reabra a PWA conectada à internet. Não precisa desinstalar.
6. Se houver regressão, restaure os três arquivos anteriores e faça redeploy apenas do `turkish-web`. Dados no banco permanecem inalterados.

## Testes de homologação

- Login continua funcionando e dados de sessões e caderno não desaparecem após atualizar.
- MP3 previamente enviado continua tocando no Android e no computador.
- Aba Áudios lista o MP3 cadastrado e permite treino da frase correspondente.
- Permitir microfone: gravar 3–5 segundos → parar → reproduzir → baixar → escutar arquivo baixado.
- Negar permissão ao microfone: aviso de erro, sem travar o app.
- `Verificar palavras faladas`: pedir consentimento; se compatível, novo reconhecimento em turco; se incompatível, aviso explicativo. Não interpretar o resultado como avaliação fonética.
- Sai/entra de novo: progresso e MP3 de referência permanecem. **A gravação de treino descartável não permanece** por design.
- Notificações/diálogos personalizados da V4.3 continuam aparecendo.

## Backup automático — etapa operacional, não foi ativada pelo código

1. No EasyPanel, acesse o serviço **`postgres-turco` → Cópias de segurança**.
2. Configure um **provedor de armazenamento externo** (não somente um diretório no mesmo VPS), com credenciais no painel e sem expor segredos no GitHub.
3. Se o plano do EasyPanel permitir backups agendados, crie uma rotina diária (por exemplo, madrugada), retenção de 7 a 14 backups e alertas/inspeção de erros.
4. Faça uma cópia manual imediatamente e verifique **o arquivo gerado**. Teste restauração em banco/ambiente separado, nunca sobre `turco_rafa_emre` em produção.
5. Confirme que as tabelas `users`, `user_progress`, `login_attempts` e `user_audio` constam do backup; o `BYTEA` da tabela `user_audio` contém os MP3 de referência.
6. Se sua licença não oferecer agendamento, use rotina externa de `pg_dump` para armazenamento externo — configure e teste separadamente.

## Privacidade e limites

- O navegador só recebe acesso ao microfone mediante autorização e após clique explícito.
- A biblioteca de MP3 de referência existente continua **privada** por sessão autenticada no backend.
- O `MediaRecorder` gera **WebM/Opus, M4A ou OGG** conforme o dispositivo; não chama isso de MP3. Baixar a tentativa preserva a extensão real.
- A verificação opcional via `SpeechRecognition` pode enviar voz a servidores do fornecedor do navegador. Ela é diferente da gravação local, e sua disponibilidade varia por sistema e browser. O aplicativo pede confirmação antes de iniciar.
- Não há custo novo de API de IA do próprio aplicativo nesta etapa; suporte e eventuais serviços terceirizados dependem do navegador.
- **Próxima fase:** gravações opcionalmente persistidas por usuário (com retenção), corpus de MP3 turcos nativos por aula e avaliação fonética especializada, se desejada.
