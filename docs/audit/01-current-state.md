# 01 — Estado atual do projeto

> Auditoria realizada em 2026-12-13 sobre o commit `1dc9179` (único commit do repositório). Nenhum código foi alterado; apenas esta documentação foi criada. Segredos encontrados são citados somente por localização/tipo, nunca por valor.

## Inventário
| Item | Evidência |
|---|---|
| Repositório | `radio-web`, branch `main`, 1 commit (`1dc9179 feat: adiciona aplicação de rádio web e API`) |
| Arquivos versionados | 143 (60 em `tmg-radio-api`, 83 em `tmg-radio-web`) |
| Linhas TS/TSX | ~9.000 (api/src + web app/components/hooks/lib) |
| Testes | **Nenhum** arquivo `*.spec.*`/`*.test.*`/e2e |
| Documentação prévia | Nenhum README nos dois projetos; apenas `.env.example` e skills de terceiros em `.agents/.claude/.cursor/.devin` |
| Ambientes | Apenas desenvolvimento/local via docker-compose da API; sem homologação definida |

## Aplicações
1. **`tmg-radio-api`** — NestJS 10 + Prisma 5.22 + PostgreSQL 15. Módulos: Auth, Users, Tracks, Playlists, Spots, Schedule, Podcasts, AzuraCast. Dockerfile, docker-compose (API + Postgres + AzuraCast + nginx), workflow de deploy (aninhado, inoperante — INF-01).
2. **`tmg-radio-web`** — Next.js 14.2 (App Router) + React 18 + Tailwind/shadcn + Howler. Sem Dockerfile nem CI.
3. **AzuraCast** (externo, via compose) — servidor de streaming/automação; a API conversa com ele via REST (axios) e o player consome o stream HTTP.

## Estado funcional resumido
- **Funciona (código real ponta a ponta, não validado em execução):** login/refresh, CRUD de usuários/DJs, músicas (upload p/ AzuraCast), playlists, grade (CRUD), spots (CRUD+upload), podcasts (CRUD+upload), now-playing, páginas públicas de programação/podcasts.
- **Parcial/quebrado:** spots e grade não afetam a transmissão; áudio de podcast não é servido; player sem reconexão e não global; sincronização Prisma↔AzuraCast best-effort com erros engolidos (`.catch(()=>null)`).
- **Simulado/mock:** cadastro de rádio (`/criar`), analytics, assinatura/pagamento, identidade, configurações (localStorage), métricas do dashboard (audiência/uptime/disco fictícios), status da transmissão.
- **Ausente:** testes, backup, monitoramento/alertas, healthcheck, rate limiting, recuperação de senha, logout/revogação, termos/privacidade, processo ECAD, deploy do frontend, HTTPS completo.

Detalhes e evidências: documentos 04–10. Matriz completa: `03-feature-matrix.md`.
