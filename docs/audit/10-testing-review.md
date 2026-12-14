# 10 — Testes e qualidade

> Auditoria realizada em 2026-12-13 sobre o commit `1dc9179` (único commit do repositório). Nenhum código foi alterado; apenas esta documentação foi criada. Segredos encontrados são citados somente por localização/tipo, nunca por valor.

Síntese: **zero testes, zero lint** nos dois projetos (5/100). Não há scripts `test`/`lint`/`typecheck` nos `package.json`; o único gate concebível seria o `tsc` da API num CI que não roda (workflow aninhado). Build/lint/testes não foram executados nesta auditoria porque `node_modules` está ausente e instalar dependências alteraria o ambiente — limitação registrada em `14-validation-evidence.md`, sem aprovação inventada.

---

## 3. Testes/Qualidade

| ID | Sev. | Achado (evidência) | Impacto | Recomendação | Compl. |
|---|---|---|---|---|---|
| QA-01 | **P1** | **Zero testes.** Nenhum `*.spec.*`, `*.test.*`, e2e, jest/vitest/playwright/cypress no repo (busca integral); nenhum script `test`/`lint`/`typecheck` nos dois `package.json` (`tmg-radio-api/package.json:6-14`, `tmg-radio-web/package.json:5-9`). | Regressão em grade, conflito de horário, upload e player só aparece no ar. | Pirâmide mínima: unitários das regras (conflito de grade, vigência de spot, now playing), integração com AzuraCast mockado (MSW/nock), e2e do fluxo ouvir/upload. Meta inicial: cobrir services críticos. | M |
| QA-02 | **P1** | **CI não protege nada hoje.** Único gate é `npx tsc --noEmit` da API (`deploy.yml:25-26`) num workflow que o GitHub não descobre (INF-01); web não tem build/lint/typecheck em CI; deploy direto da `main` sem PR checks. | Código que não compila (web) ou quebra o player vai para produção. | CI na raiz em PR+main: install com cache, lint, typecheck, testes, build dos dois; branch protection exigindo verde. | M |
| QA-03 | **P2** | **Sem lint/format e TypeScript frouxo.** Sem ESLint/Prettier nos dois projetos; `strict:false` no web (`tmg-radio-web/tsconfig.json:7`), `strictNullChecks/noImplicitAny:false` na API (`tmg-radio-api/tsconfig.json:16-17`); 26 usos de `any` (grep). | Erros de tipo viram erro em runtime justamente nas integrações (AzuraCast). | ESLint+Prettier compartilhados, `strict` gradual, tipar respostas do AzuraCast (remover `Promise<any[]>` etc.). | M |
| QA-04 | **P2** | **Sem testes de contrato/carga/soak de streaming.** Nada valida: reconexão do player, troca AutoDJ↔DJ ao vivo, inserção de jingle, 24h de stream sem vazamento, comportamento com 100/1.000 ouvintes, upload de 500 MB. | Os modos de falha reais de rádio são exatamente os não testados. | Roteiro de QA manual + automatizado: soak 24h, kill do AzuraCast/API, rede instável (throttling), carga com `curl`/k6 no mount e no nowplaying antes de divulgar. | M |
| QA-05 | **P3** | **Documentação operacional ausente.** Sem README nos dois projetos (só `.env.example` comentados e Swagger em dev, `main.ts:36-64`); sem runbook de subida, provisionamento da estação, backup/restore, plantão ou arquitetura. Ícones/screenshots do PWA referenciados não existem (`manifest.json:11-20`, `public/` só tem o manifest). | Só quem escreveu consegue operar; PWA não instalável de verdade. | README raiz (arquitetura, como rodar, deploy, backup/restore, troubleshooting de stream), assets do PWA, ADR das decisões (AzuraCast, bitrate, CDN). | P |

---

## Cobertura por tipo de teste
| Tipo | Existe? |
|---|---|
| Unitário | Não |
| Integração | Não |
| Contrato front↔API | Não |
| E2E | Não |
| Segurança (SAST/DAST/audit no CI) | Não (`npm audit` tentado na auditoria: registry retornou 403) |
| Carga/estabilidade de stream | Não |
| Recuperação de falhas | Não |
| Lint / formatação | Não configurado |
| Type checking | Só via build (`tsc` API; Next build web), sem script dedicado |
