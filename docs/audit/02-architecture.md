# 02 — Arquitetura

> Auditoria realizada em 2026-12-13 sobre o commit `1dc9179` (único commit do repositório). Nenhum código foi alterado; apenas esta documentação foi criada. Segredos encontrados são citados somente por localização/tipo, nunca por valor.

## Stack
| Camada | Tecnologia | Versão (lockfile/package.json) |
|---|---|---|
| Frontend | Next.js (App Router) + React + Tailwind + shadcn/Radix + Howler + SWR + axios | Next 14.2.0, React 18.3, TS 5.x (`strict:false`) |
| Backend | NestJS + Express + passport-jwt + class-validator + Swagger | Nest 10.4, TS 5.x |
| Banco | PostgreSQL via Prisma | Prisma 5.22, Postgres 15 (compose) |
| Streaming | AzuraCast (Icecast/Liquidsoap por baixo) | imagem `:latest` no compose |
| Infra | Docker Compose + nginx (reverse proxy) | sem CI funcional, sem TLS completo |

## Diagrama de componentes (atual)
```mermaid
flowchart LR
  O[Ouvinte - navegador] -->|HTTPS?| WEB[tmg-radio-web<br/>Next.js 14]
  A[Admin/DJ] --> WEB
  WEB -->|REST /api JWT| API[tmg-radio-api<br/>NestJS 10]
  WEB -->|stream HTTP + polling nowplaying| AZ[AzuraCast<br/>automação + Icecast]
  API --> DB[(PostgreSQL 15<br/>Prisma)]
  API -->|REST + API key| AZ
  API -->|upload podcast| DISK[(Disco local<br/>sem rota de leitura)]
  NG[nginx] -.->|proxy api./stream.| API
  NG -.-> AZ
```

## Fluxo principal (ouvir rádio)
```mermaid
sequenceDiagram
  participant O as Ouvinte
  participant W as Web (Howler)
  participant API as API NestJS
  participant AZ as AzuraCast
  O->>W: abre página e clica play
  W->>AZ: GET stream (URL de env)
  AZ-->>W: áudio contínuo
  loop a cada 15s
    W->>API: GET /nowplaying
    API->>AZ: GET nowplaying da estação
    AZ-->>API: faixa atual/ouvintes
    API-->>W: metadados
  end
```

## Avaliação arquitetural
**Pontos fortes:** separação web/api/streaming correta; AzuraCast como motor 24/7 (transmissão não depende de navegador); guards globais default-deny na API; módulos por domínio; DTOs com whitelist.

**Problemas estruturais:**
- **Fonte da verdade duplicada:** grade, spots e playlists existem no Prisma, mas a automação real vive no AzuraCast — e a sincronização é parcial/silenciosa (ST-01, ST-06). O banco vira "espelho decorativo" do que deveria tocar.
- **PrismaService instanciado por módulo** (até 7 PrismaClients/pools) em vez de módulo global único.
- **Sem camada de fila/jobs:** `@nestjs/schedule` instalado sem nenhum `@Cron`; nada dispara spots, sincroniza grade ou limpa órfãos.
- **Sem cache, sem healthcheck, sem observabilidade** (logs apenas do framework).
- **Enums duplicados à mão** (`common/types/prisma-enums.ts`) — risco de divergência com o schema.
- **Dependências mortas:** `passport-local`, `uuid`, `@nestjs/schedule` (sem uso); `form-data` usado via `require` sem ser dependência direta (`azuracast.service.ts:72`).
- **Acoplamento front↔env:** URL do stream vem de variável de ambiente do front, ignorando o `streamUrl` retornado pelo now-playing.
- **Multi-tenancy apenas no discurso:** telas de "criar sua rádio"/assinatura sugerem SaaS, mas o modelo de dados é de uma única rádio (sem tenant, sem billing). Decisão de produto pendente.
