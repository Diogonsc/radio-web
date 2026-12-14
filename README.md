# TMG Rádio Web

Rádio web única: site/painel Next.js (`tmg-radio-web`), API NestJS + Prisma/PostgreSQL
(`tmg-radio-api`) e streaming 24/7 no AzuraCast. O painel é a fonte da verdade:
grade de programação e spots são sincronizados para o AzuraCast pela API
(a cada 5 min, após cada alteração no painel, ou manualmente em `POST /api/sync/run`;
status em `GET /api/sync/status`, ambos ADMIN).

Auditoria de prontidão e plano: `docs/audit/`. Status da implementação: `docs/implementation-status.md`.

## Desenvolvimento local

Pré-requisitos: Node 20+, PostgreSQL, AzuraCast acessível (ou mocks nos testes).

```bash
# API (porta 3002 local)
cd tmg-radio-api && cp .env.example .env   # preencha os segredos: openssl rand -hex 32
npm install && npx prisma migrate dev && npm run seed   # exige ADMIN_EMAIL/ADMIN_PASSWORD
npm run start:dev

# Web (porta 3000)
cd ../tmg-radio-web && cp .env.example .env.local
npm install && npm run dev
```

`NEXT_PUBLIC_API_URL` é a **origem** da API sem sufixo `/api`
(ex.: `https://api.tmgradio.com.br`); `API_PUBLIC_URL` na API termina em `/api`.

## Qualidade

```bash
# em cada projeto
npm run lint && npm run typecheck && npm test && npm run build
```

CI na raiz (`.github/workflows/ci.yml`) roda os dois projetos em push/PR.
Deploy é manual (`workflow_dispatch`), nunca automático.

## Produção (Docker Compose)

Somente o nginx expõe 80/443; Postgres/API/web/AzuraCast ficam na rede interna
ou em loopback. Segredos são obrigatórios no `.env` (sem valor padrão).

```bash
cd tmg-radio-api && cp .env.example .env  # preencher tudo
docker compose up -d --build
# certificado (primeira vez, DNS já apontando): ver comentário do serviço certbot no compose
docker compose --profile certbot run --rm certbot   # renovação
```

Health: `GET /api/health` (banco + AzuraCast). Backup/restore: `scripts/backup.sh`
e `scripts/restore.sh` (agendar o backup no cron do servidor e testar o restore).

## Pendências conhecidas

Ver `docs/implementation-status.md` — inclui validação contra AzuraCast real,
placeholders jurídicos (LGPD/termos/ECAD) e decisões de produto.
