# 11 — Índice de prontidão para produção

> Auditoria realizada em 2026-12-13 sobre o commit `1dc9179` (único commit do repositório). Nenhum código foi alterado; apenas esta documentação foi criada. Segredos encontrados são citados somente por localização/tipo, nunca por valor.

## Metodologia
Notas 0–100 por domínio, atribuídas a partir das evidências dos documentos 04–10 (código lido integralmente; execução não validada — confiança média). Pesos conforme escopo da auditoria. Bloqueadores P0 impedem o lançamento independentemente da nota.

| Domínio | Peso | Nota | Contribuição | Justificativa resumida |
|---|---:|---:|---:|---|
| Arquitetura | 8% | 50 | 4,00 | Separação correta; fonte da verdade duplicada Prisma×AzuraCast |
| Backend | 10% | 52 | 5,20 | Modular; furos funcionais em spots/grade/podcast |
| APIs | 8% | 55 | 4,40 | 46 rotas coerentes; sem paginação/rate limit/health |
| Frontend | 10% | 44 | 4,40 | CRUDs reais; mocks em aquisição/analytics/assinatura |
| Streaming de áudio | 18% | 35 | 6,30 | AzuraCast 24/7 ok; painel não comanda; player frágil |
| Banco de dados | 8% | 58 | 4,64 | Schema correto; sem índices de FK nem backup |
| Segurança | 15% | 38 | 5,70 | Base boa; senhas padrão, portas expostas, upload perigoso |
| Infraestrutura e DevOps | 10% | 30 | 3,00 | Web sem deploy; CI inoperante; TLS/backup ausentes |
| Testes e qualidade | 8% | 5 | 0,40 | Zero testes/lint |
| Observabilidade | 3% | 15 | 0,45 | Só logs do framework |
| Documentação | 2% | 20 | 0,40 | Sem README; só .env.example |
| **Total ponderado** | **100%** | — | **38,9 ≈ 39/100** | |

## Bloqueadores que impõem NO-GO (independente da nota)
SEC-01, SEC-02, BE-01/ST-01, BE-02/ST-02, FE-01, FE-02/FE-03, INF-01 (detalhes nos documentos de domínio).

## Conformidade e aspectos legais (síntese)
LGPD/termos/privacidade ausentes apesar de citados no cadastro (LEG-01); direitos autorais/ECAD sem processo, declaração de licença ou relatório de execução (LEG-02). São itens de validação jurídica/comercial, mas precisam de decisão antes de divulgar a rádio ou vender spots. Detalhe:

## 4. Conformidade (LGPD, termos, cookies, direitos autorais/ECAD)

> Avaliação do que **existe/ausente no repo**; não é parecer jurídico.

| ID | Sev. | Achado (evidência) | Impacto | Recomendação | Compl. |
|---|---|---|---|---|---|
| LEG-01 | **P1** | **Termos/Privacidade citados, mas inexistentes.** A tela de criação diz “você concorda com nossos Termos de Serviço e Política de Privacidade” (`app/criar/page.tsx:139`) coletando nome/e-mail/senha/nome da rádio (`:55-82`), porém não há rotas `/termos`/`/privacidade` nem links (busca integral: nenhum), nem texto de base legal, finalidade, retenção, direitos do titular, encarregado/DPO, canal de solicitação, exclusão/exportação de conta. | Consentimento inválido na prática; exposição LGPD desde o cadastro. | Publicar Termos + Política de Privacidade versionados e linkados, registro de aceite (data/versão), fluxo de direitos (acesso/exclusão/exportação), contato do encarregado, política de retenção de logs/contas. | M |
| LEG-02 | **P1** | **Direitos autorais/ECAD sem processo.** Upload de música/spot/podcast não pede declaração de licença nem registra compositor/editora/ISRC (`tracks.dto.ts:4-22`, `schema.prisma:36-53`); o histórico de execução existe na API (`azuracast.service.ts:59-64`) mas não há exportação/relatório de execução para ECAD nem takedown. RSS redistribui episódios publicamente (`podcasts.service.ts:185-251`). | Rádio web que toca repertório de terceiros precisa de licença/ECAD e de comprovar o que tocou; sem relatório, não há como regularizar nem defender autuação. | Definir modelo (repertório próprio/licenciado × ECAD), campos de obra/ISRC, declaração do uploader, relatório mensal de execução a partir do histórico, canal de takedown. **Validar com advogado/ECAD antes de divulgar.** | M |
| LEG-03 | **P2** | **Cookies/armazenamento sem aviso.** Tokens de acesso **e refresh** em `localStorage` (`lib/api.ts:11,29-38,56-64`) — legíveis por qualquer XSS; cookie funcional de sidebar por 7 dias (`components/ui/sidebar.tsx:28-29,92-93`); PWA/service worker via `next-pwa` (`next.config.js:2-7`). Sem banner/aviso de cookies nem página explicando. | Privacidade/transparência e segurança de sessão abaixo do esperado. | Aviso de cookies (funcionais × analíticos, se houver), migrar refresh para cookie `httpOnly`+rotação, CSP/headers (INF-03) para reduzir XSS. | M |
| LEG-04 | **P2** | **Dados de ouvintes e anunciantes sem governança.** AzuraCast/Icecast geram logs com IP e user-agent e contagem de ouvintes (exposta publicamente em `nowplaying`), sem aviso nem retenção definidos; spots guardam anunciante/vigência (`schema.prisma:89-103`) mas, como não entram no ar (ST-01) e não há comprovante de veiculação, vender anúncio hoje é vender promessa não comprovável. | LGPD (IP é dado pessoal) + risco comercial/consumerista com anunciante. | Mapear logs do AzuraCast (retenção/anonimização), mencionar na política; só vender spot com inserção real + relatório de veiculação por período. | M |
| LEG-05 | **P3** | **Conteúdo e acessibilidade.** Sem classificação indicativa/explicit real no RSS (fixo `no`), sem moderação de upload de DJ, player com `aria-label` básico mas sem atalhos/legenda de metadados; página `/ouvir` anuncia “AO VIVO” mesmo em AutoDJ (`app/ouvir/page.tsx:33`). | Rejeição em diretórios de podcast; informação enganosa ao ouvinte. | Campo explicit por episódio, moderação/aprovação, selo correto (Ao vivo × AutoDJ) em todas as telas. | P |

---
