# Status da implementação pós-auditoria (2026-12-13/14)

Premissas adotadas (aguardando confirmação do Diogo): rádio única, painel como
fonte da verdade sincronizando para o AzuraCast, assinatura fora do lançamento.

## Feito

1. **Segredos/portas** — seed exige `ADMIN_EMAIL`/`ADMIN_PASSWORD` (≥12), `.env.example`
   sem senhas, compose sem senhas padrão (env obrigatória), Postgres sem porta
   publicada, API/web/AzuraCast só loopback/rede interna, nginx 80/443 único público,
   validação de envs na subida (segredos ≥32, diferentes; produção exige AzuraCast,
   chave de criptografia e CORS).
2. **Deploy/CI/HTTPS** — Dockerfile da web (standalone, não-root, healthcheck),
   CI na raiz para API+web, deploy manual via `workflow_dispatch`, vhost 443 do
   domínio principal + API + stream com headers de segurança e serviço certbot.
3. **Podcast** — `GET /api/podcasts/audio/:filename` e `/:id/audio` só para episódio
   publicado, com Range; RSS com enclosure apontando para a rota real.
4. **Sync grade/spots → AzuraCast** — spots ativos viram playlist jingle com o menor
   intervalo; programas recorrentes viram playlists agendadas (na playlist vinculada,
   se houver); cron 5 min + pós-mutação + manual, retry com backoff, status persistido
   e visível ao admin; grade calculada em America/Sao_Paulo.
5. **Player global** — persistente entre páginas, sem corrida no play, reconexão com
   backoff + watchdog de stall + retry visível, voltar ao ao vivo após pausa,
   Media Session, acessibilidade.
6. **Segurança upload/auth** — upload em disco com limites no multer, nome gerado,
   validação por magic bytes, streaming para o AzuraCast; login com rate limit e
   timing constante; refresh rotacionado/revogável com reuso revogando tudo, logout
   real, troca de senha/desativação revogam sessões; senha de stream com CSPRNG e
   AES-256-GCM no banco; helmet e limite de body.
7. **Backup/monitoramento** — `scripts/backup.sh`/`restore.sh` (banco, podcasts,
   AzuraCast, retenção 14 dias), `/api/health`, healthchecks no compose.
8. **Testes/qualidade** — API: 28 testes Jest (auth, upload/magic bytes, podcast
   rascunho, sync com mock, fuso, env, cripto), lint/typecheck/build verdes
   (build corrigido: gerava `dist/src/main.js`). Web: 4 testes do player,
   lint/typecheck/build verdes (27 rotas), Next atualizado para 14.2.35.
9. **Legal/mocks** — `/privacidade` e `/termos` com placeholders `[PREENCHER: ...]`;
   mocks de analytics/assinatura/identidade/configurações removidos ou marcados
   "em breve"; `/criar` honesto (rádio única).

## Pendente (depende de ambiente/decisão)

- **Validação com AzuraCast real**: formato de `schedule_items`/`play_per_minutes`
  e comportamento das playlists agendadas/jingle precisam de teste contra uma
  estação real (aqui só mocks). Programa sem playlist vinculada gera playlist
  agendada vazia + aviso no status — vincular conteúdo no painel.
- **Docker não testado nesta VM** (sem Docker): compose validado sintaticamente;
  rodar `docker compose up --build` no servidor/PC e o smoke test completo.
- **Prisma generate** bloqueado nesta VM (download do engine); CI/servidor geram
  normalmente. Migration nova precisa ser aplicada (`prisma migrate deploy`).
- **Jurídico**: preencher placeholders, validar LGPD/termos e processo ECAD.
- **Produto**: confirmar rádio única vs SaaS, assinatura, audiência alvo/bitrate
  (CDN), histórico de audiência (coleta), ícones PWA/OG, cookie httpOnly (API
  ainda não emite; tokens em localStorage com refresh curto/rotacionado).
- **Operação**: primeiro certificado, backup agendado + restore testado,
  monitoramento/alertas externos, teste de estabilidade 72h do stream.
