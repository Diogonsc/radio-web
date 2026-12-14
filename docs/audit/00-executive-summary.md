# 00 — Resumo executivo

> Auditoria realizada em 2026-12-13 sobre o commit `1dc9179` (único commit do repositório). Nenhum código foi alterado; apenas esta documentação foi criada. Segredos encontrados são citados somente por localização/tipo, nunca por valor.

## Parecer: **NO-GO — Não aprovado para produção**

O projeto é um MVP bem estruturado para demonstração interna (NestJS + Prisma + Next.js + AzuraCast), mas **não está pronto para produção pública**. Índice ponderado de prontidão: **39/100** (detalhe em `11-production-readiness.md`). Existem bloqueadores P0 funcionais, de segurança e de infraestrutura que, independentemente da nota, impedem o lançamento.

## O que existe de verdade
- API NestJS modular (8 módulos, 46 rotas) com autenticação JWT, papéis ADMIN/DJ, DTOs validados e Swagger fora de produção.
- Painel admin Next.js com CRUDs reais de músicas, playlists, programação, DJs, podcasts e spots.
- Conceito correto de streaming 24/7: quem transmite é o **AzuraCast** (servidor), não o navegador do ouvinte nem do admin.
- Páginas públicas de programação e podcasts com ISR; player com now-playing via polling de 15s.

## Bloqueadores (P0)
1. **SEC-01/SEC-02** — Senhas padrão/fallback em seed e docker-compose; Postgres, API e painel do AzuraCast (8080) publicados no host fora de nginx/TLS.
2. **BE-01/ST-01** — Spots/vinhetas e grade de programação **não entram no ar**: gravam no banco, mas nunca são sincronizados com o AzuraCast (sem cron, sem playlist de jingles).
3. **BE-02/ST-02** — Áudio de podcast é gravado em disco sem nenhuma rota que o sirva: player e RSS retornam 404.
4. **FE-01** — Cadastro de nova rádio (`/criar`) é simulado: não chama a API, apenas redireciona.
5. **FE-02/FE-03** — Player não é global (navegar para a música), primeiro play tem corrida e não há reconexão após queda do stream.
6. **INF-01** — Frontend sem deploy definido e CI em diretório aninhado (`tmg-radio-api/.github/`) que o GitHub Actions não descobre a partir da raiz do repo.

## Números da auditoria
- 143 arquivos versionados, ~9.000 linhas TS/TSX, 1 commit.
- 46 rotas de API mapeadas; 24 páginas no frontend.
- **Zero testes** (unitários, integração, e2e), zero lint configurado nos dois projetos.
- Problemas catalogados: P0 (8), P1 (~25), P2/P3 (dezenas) — ver documentos 04–10.

## Caminho até o lançamento
A maioria das correções críticas é de complexidade pequena/média: o problema é acabamento operacional, não arquitetura. Ordem recomendada e fases em `12-action-plan.md`; critérios objetivos de lançamento em `13-production-checklist.md`.
