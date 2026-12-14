# 03 — Matriz de funcionalidades

> Auditoria realizada em 2026-12-13 sobre o commit `1dc9179` (único commit do repositório). Nenhum código foi alterado; apenas esta documentação foi criada. Segredos encontrados são citados somente por localização/tipo, nunca por valor.

Status conforme legenda do escopo da auditoria. "Validado" exigiria execução — como build/testes não puderam rodar sem `npm install` (ver `14-validation-evidence.md`), **nenhuma** funcionalidade é classificada como IMPLEMENTADO E VALIDADO; o teto é IMPLEMENTADO, MAS NÃO VALIDADO.

| Módulo | Funcionalidade | Frontend | Backend | API | Banco | Testes | Status | Evidência |
|---|---|---|---|---|---|---|---|---|
| Auth | Login JWT | Sim | Sim | POST /auth/login | Sim | Não | IMPLEMENTADO, MAS NÃO VALIDADO | auth.service.ts; app/admin/login |
| Auth | Refresh token | Sim | Sim | POST /auth/refresh | Não (stateless) | Não | PARCIALMENTE IMPLEMENTADO | sem rotação/revogação (SEC-06) |
| Auth | Logout / revogação | Só limpa local | Não | — | — | Não | NÃO IMPLEMENTADO | nenhuma rota |
| Auth | Recuperação de senha | Não | Não | — | — | Não | NÃO IMPLEMENTADO | — |
| Cadastro | Criar nova rádio (SaaS) | Tela | Não | — | — | Não | SIMULADO/MOCK | app/criar/page.tsx:30-34 |
| Usuários | CRUD de DJs/usuários | Sim | Sim | /users | Sim | Não | IMPLEMENTADO, MAS NÃO VALIDADO | users.controller.ts |
| Músicas | Upload p/ AzuraCast | Sim | Sim | POST /tracks/upload | Sim | Não | PARCIALMENTE IMPLEMENTADO | artista fixo 'Artista' (upload/page.tsx:44) |
| Músicas | Biblioteca/listagem | Sim | Sim | GET /tracks | Sim | Não | IMPLEMENTADO, MAS NÃO VALIDADO | sem paginação |
| Playlists | CRUD + faixas | Sim | Sim | /playlists | Sim | Não | PARCIALMENTE IMPLEMENTADO | nome editado é descartado (playlists/[id]:94-95) |
| Grade | CRUD de programas | Sim | Sim | /schedule | Sim | Não | PARCIALMENTE IMPLEMENTADO | não sincroniza c/ AzuraCast (ST-01) |
| Grade | Agora/próximo | Parcial | Sim | /schedule/now,next | Sim | Não | IMPLEMENTADO COM FALHAS | fuso do servidor (BE-03) |
| Spots | CRUD + upload | Sim | Sim | /spots | Sim | Não | PARCIALMENTE IMPLEMENTADO | nunca entra no ar (BE-01) |
| Spots | Veiculação automática | — | Não | — | — | Não | NÃO IMPLEMENTADO | sem cron/playlist jingle |
| Podcasts | CRUD episódios | Sim | Sim | /podcasts | Sim | Não | PARCIALMENTE IMPLEMENTADO | áudio não servido (BE-02) |
| Podcasts | RSS | Link | Sim | GET /podcasts/rss | Sim | Não | IMPLEMENTADO COM FALHAS | enclosure 404; XML sem escape |
| Player | Play/pause/volume | Sim | — | stream AzuraCast | — | Não | IMPLEMENTADO COM FALHAS | corrida no 1º play; sem reconexão (FE-03) |
| Player | Player global persistente | Parcial | — | — | — | Não | PARCIALMENTE IMPLEMENTADO | só em 2 rotas (FE-02) |
| Player | Now playing | Sim | Sim | GET /nowplaying | — | Não | IMPLEMENTADO, MAS NÃO VALIDADO | polling 15s; erro mascarado |
| Player | Media Session/background | Não | — | — | — | Não | NÃO IMPLEMENTADO | FE-08 |
| Transmissão | Status/controle ao vivo | Tela | Parcial | stream-credentials | Sim | Não | SIMULADO/MOCK | botões/status fictícios |
| DJ | Painel do DJ | Sim | Sim | /auth/me etc. | Sim | Não | PARCIALMENTE IMPLEMENTADO | rota órfã; login manda p/ /admin |
| Analytics | Audiência/métricas | Tela | Não | — | — | Não | SIMULADO/MOCK | números hardcoded |
| Assinatura | Planos/pagamento | Tela | Não | — | — | Não | SIMULADO/MOCK | cartão •••• 4242 fixo |
| Identidade | Branding da rádio | Tela | Não | — | localStorage | Não | SIMULADO/MOCK | não persiste no servidor |
| Configurações | Preferências | Tela | Não | — | localStorage | Não | SIMULADO/MOCK | idem |
| Público | Home/programação/podcasts | Sim | Sim | /schedule,/podcasts | Sim | Não | IMPLEMENTADO, MAS NÃO VALIDADO | ISR; card now-playing fake na home |
| Infra | Deploy API | — | Docker | — | — | — | PARCIALMENTE IMPLEMENTADO | CI aninhado inoperante (INF-01) |
| Infra | Deploy Web | — | Não | — | — | — | NÃO IMPLEMENTADO | sem Dockerfile/CI |
| Infra | Backup/restore | — | Não | — | — | Não | NÃO IMPLEMENTADO | DB-01/INF-04 |
| Legal | Termos/privacidade/LGPD | Menção | Não | — | — | — | NÃO IMPLEMENTADO | LEG-01 |
| Legal | ECAD/licenciamento | Não | Não | — | — | — | NÃO IMPLEMENTADO | LEG-02 |
| Produto | Multi-rádio/SaaS | Telas sugerem | Não | — | Sem tenant | — | DEPENDE DE DECISÃO DE PRODUTO | modelo é single-rádio |
