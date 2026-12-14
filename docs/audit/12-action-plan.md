# 12 — Plano de ação (backlog por fases)

> Auditoria realizada em 2026-12-13 sobre o commit `1dc9179` (único commit do repositório). Nenhum código foi alterado; apenas esta documentação foi criada. Segredos encontrados são citados somente por localização/tipo, nunca por valor.

Complexidade: P=pequena, M=média, G=grande. IDs referenciam os problemas detalhados nos documentos 04–10. Nenhuma reescrita é recomendada: a arquitetura atual sustenta o produto; o trabalho é fechar pontas e operar.

## Fase 1 — Bloqueadores críticos (antes de qualquer exposição pública)
| ID | Tarefa | Critério de aceite | Complexidade |
|---|---|---|---|
| SEC-01 | Remover fallback de senha do seed e exemplo do .env.example; seed exige env | Seed sem env falha com erro claro; nenhuma senha no repo | P |
| SEC-02/INF-02 | Fechar portas no host (Postgres/API/AzuraCast só via rede interna/nginx); remover senhas padrão do compose; validar envs na subida | `docker compose ps`/scan mostra só 80/443; subida sem secret falha | P |
| INF-01 | Deploy do web (Dockerfile ou plataforma) + mover workflow p/ `.github/workflows` na raiz + vhosts 443 do domínio | Push na main publica web+api; site responde em HTTPS | M |
| BE-02/ST-02 | Servir áudio de podcast (rota estática autenticada/pública conforme regra, ou object storage) | Player e enclosure RSS retornam 200 com áudio | P/M |
| FE-01 | Implementar cadastro real ou remover/ocultar `/criar` até existir | Nenhum fluxo simulado acessível ao público | M (ou P p/ ocultar) |

## Fase 2 — Funcionalidades essenciais da rádio
| ID | Tarefa | Critério de aceite | Complexidade |
|---|---|---|---|
| BE-01/ST-01 | Sincronizar grade e spots com AzuraCast (playlists agendadas/jingles) ou adotar AzuraCast como fonte da verdade e refletir no painel | Programa agendado entra no ar no horário; spot veicula no intervalo | G |
| FE-02/FE-03/ST-03 | Player global persistente, sem corrida no play, reconexão com backoff, retorno ao ao vivo após pausa, retry em erro | Navegar não para o áudio; queda de 30s do stream se recupera sozinha | M |
| ST-05 | Upload entra em playlist e metadados reais (artista/álbum) persistem | Música enviada toca na automação com metadados corretos | M |
| FE-05/FE-06 | Remover mocks ou ligá-los a dados reais (analytics, assinatura, identidade, configurações, dashboard) | Nenhum número fictício exibido como real | M |
| BE-03 | Grade no fuso America/Sao_Paulo, respeitando recorrência/override | "Agora/próximo" corretos em qualquer TZ do servidor | P |

## Fase 3 — Segurança e estabilidade
| ID | Tarefa | Critério de aceite | Complexidade |
|---|---|---|---|
| SEC-03/SEC-04 | Upload seguro: nome gerado, validação real de tipo, limites no multer, antivírus/varredura se aplicável | Arquivo malicioso/traversal é rejeitado; upload gigante não derruba a API | M |
| SEC-05 | Rate limit + lockout progressivo no login; timing constante | Força bruta é limitada; enumeração inviável | P |
| SEC-06/FE-04 | Refresh com rotação/revogação, logout real, access curto; avaliar cookie httpOnly | Logout e troca de senha invalidam sessões | M |
| SEC-07 | Senha de stream cifrada/hash, gerada com CSPRNG, nunca em texto puro na tela/banco | Inspeção do banco não revela senhas | M |
| SEC-10 | Podcast não publicado não é acessível publicamente | GET público de rascunho retorna 404 | P |
| ST-06 | Sincronização AzuraCast com retry/compensação e erro visível ao admin | Falha de sync aparece no painel, sem órfãos silenciosos | M |

## Fase 4 — Infraestrutura e preparação para produção
| ID | Tarefa | Critério de aceite | Complexidade |
|---|---|---|---|
| INF-03 | HTTPS completo com renovação automática (certbot/ACME) | Certificado válido e renovação testada | P |
| INF-04/DB-01 | Backup automatizado (banco + uploads + config AzuraCast) com restore testado | Restore em ambiente limpo reproduz a rádio | M |
| INF-05 | `/health`, logs estruturados com rotação, métricas e alertas (stream fora do ar, disco, erros) | Alerta chega em <5 min com stream derrubado em teste | M |
| INF-06 | Deploy com rollback e smoke test; migrations uma única vez | Deploy falho volta sozinho à versão anterior | M |
| ST-08 | Métricas reais de audiência (AzuraCast) no painel | Dashboard mostra ouvintes reais | M |

## Fase 5 — Validação e homologação
| ID | Tarefa | Critério de aceite | Complexidade |
|---|---|---|---|
| QA-01/QA-02 | Testes unitários/integração dos fluxos críticos + e2e (login, upload, grade, player) rodando no CI com lint/typecheck | CI verde bloqueia merge quebrado | G |
| — | Teste de estabilidade 72h do stream + teste de carga conforme audiência alvo | Sem silêncio não planejado; banda medida vs. estimativa | M |
| LEG-01/LEG-02 | Termos, privacidade/LGPD, processo ECAD/licenças validados juridicamente | Documentos publicados; execução musical regularizada | M (jurídico) |

## Fase 6 — Pós-lançamento
Media Session/background no player (FE-08), PWA completa (ícones reais), SEO/OG, acessibilidade (aria-labels, foco, mobile), paginação nas listagens, versionamento de API, CDN/relay ou HLS+CDN conforme crescimento (ver estimativa de banda em `06-streaming-review.md`), multi-rádio/SaaS se for decisão de produto.
