# 04 — Auditoria do backend e das APIs

> Auditoria realizada em 2026-12-13 sobre o commit `1dc9179` (único commit do repositório). Nenhum código foi alterado; apenas esta documentação foi criada. Segredos encontrados são citados somente por localização/tipo, nunca por valor.

Síntese: backend modular e legível (52/100), APIs coerentes com guard global default-deny e 46 rotas (55/100). Os furos são funcionais (spots/grade/podcast) e operacionais (sem testes, sem healthcheck, sem rate limit), não de organização. Abaixo, o relatório detalhado com tabela completa de endpoints e problemas BE/API classificados.

---

## 1. Stack, versões, módulos e arquitetura

### 1.1 Stack (package.json:18-52; versões resolvidas no lockfile)

| Camada | Tecnologia | Declarado | Resolvido (lock) | Observação |
|---|---|---|---|---|
| Runtime | Node.js | `node:20-alpine` (Dockerfile:2,14) | — | Sem `engines` no package.json |
| Framework | NestJS (`@nestjs/common/core/platform-express`) | `^10.0.0` | 10.4.22 | Linha 10 (já existe a 11); Express por baixo |
| Auth | `@nestjs/jwt` + `passport` + `passport-jwt` | `^10/^0.7/^4.0.1` | 10.2.0 / — / 4.0.1 | `passport-local` declarado e **não usado** |
| ORM/Banco | Prisma + PostgreSQL 15-alpine (compose:22) | `^5.22.0` | 5.22.0 | Prisma 5 (já existem 6/7) |
| Validação | `class-validator` + `class-transformer` | `^0.14/^0.5.1` | 0.14.4 | ValidationPipe global (main.ts:24-33) |
| HTTP externo | `axios` | `^1.6.0` | 1.20.0 | Cliente AzuraCast (azuracast.service.ts:16-23) |
| Senhas | `bcryptjs` | `^2.4.3` | 2.4.3 | JS puro, custo 12 (users.service.ts:42) |
| Upload | `multer` | `^2.0.0` | 2.0.0 | `memoryStorage()` em todos os uploads |
| Docs | `@nestjs/swagger` | `^7.0.0` | 7.4.2 | Só fora de produção (main.ts:36) |
| Outros | `@nestjs/config` 3, `@nestjs/schedule` 4, `uuid` 9, `rxjs` 7.8 | — | — | `schedule` e `uuid` **sem nenhum uso** (grep: nenhum `@Cron`) |
| TS | TypeScript | `^5.0.0` | 5.9.3 | `strictNullChecks:false`, `noImplicitAny:false` (tsconfig.json:16-17) |

Dependência fantasma: `azuracast.service.ts:72` faz `require('form-data')`, mas `form-data` **não está** em `dependencies` (só vem transitiva do axios) — quebra se o axios mudar a árvore.

### 1.2 Módulos e arquitetura

Monolito modular NestJS, prefixo global `/api` (main.ts:11), 8 módulos de domínio registrados em `app.module.ts:32-39`:

- **Auth** (`src/auth`): login/refresh/me, `JwtStrategy` que relê o usuário no banco a cada request (jwt.strategy.ts:20-31) — bom: desativação e troca de role têm efeito imediato.
- **Users** (`src/users`): CRUD de ADMIN/DJ + provisionamento de streamer no AzuraCast + credenciais de stream.
- **Tracks / Playlists / Spots** (`src/tracks|playlists|spots`): biblioteca e rotação, espelhadas no AzuraCast via `AzuraCastService`.
- **Schedule** (`src/schedule`): grade semanal (só banco local; não sincroniza com AzuraCast).
- **Podcasts** (`src/podcasts`): episódios em disco local + feed RSS gerado por template string.
- **AzuraCast** (`src/azuracast`): cliente HTTP único (timeout 15s, header `X-API-Key`) + controller público `nowplaying`.
- **Common**: `JwtAuthGuard` e `RolesGuard` globais via `APP_GUARD` (app.module.ts:43-51) — **default deny**: rota sem `@Public()` exige JWT; sem `@Roles()` qualquer autenticado passa. `AllExceptionsFilter` global (app.module.ts:53-56). Decorators `@Public`, `@Roles`, `@CurrentUser`.

Padrões e desvios estruturais:

1. **Sem camada de repositório/DTO de saída**: services retornam entidades Prisma cruas (exceto Users, que usa `USER_SELECT` users.service.ts:13-25). Vazamento de campos internos em respostas públicas (ver SEC-09).
2. **`PrismaService` instanciado por módulo**: cada módulo declara `providers:[..., PrismaService]` (ex.: users.module.ts:10, tracks.module.ts:10, podcasts.module.ts:8) em vez de um `PrismaModule` global — são até 7 `PrismaClient` distintos, cada um com seu pool de conexões.
3. **Enums duplicados à mão** em `src/common/types/prisma-enums.ts:1-11` em vez de importar de `@prisma/client` — risco de divergência silenciosa do schema.
4. **Sem transações** (`$transaction` ausente em todo o `src`), sem filas, sem cache, sem healthcheck de API, sem logs estruturados (só `console.*` e Logger do AzuraCast), sem testes (nenhum `*.spec.ts`/`*.test.ts`, nenhum script de teste no package.json:6-14).
5. **Consistência com o AzuraCast é best-effort**: erros de sync são engolidos com `.catch(() => null)` em tracks.service.ts:43,100,112; playlists.service.ts:78,89,112,132; spots.service.ts:37,102; users.service.ts:59-62,130-132,149-151. O banco local vira fonte de verdade divergente sem reconciliação nem retry.
6. **Config sem validação**: `ConfigModule.forRoot` sem `validationSchema` (app.module.ts:23-26); variáveis obrigatórias ausentes só falham em runtime (ex.: `JWT_SECRET` vazio via passthrough do compose:55).
7. `prisma.config.ts:1-7` usa API `definePrismaConfig` (Prisma ≥6) com Prisma 5.22 instalado — arquivo inócuo/confuso na versão atual.

---

## 2. Tabela de endpoints (46 rotas; prefixo `/api`)

Legenda — Auth: **PUB** = `@Public()`; **ADM** = Bearer + `@Roles(ADMIN)`; **ADM/DJ** = Bearer + roles; **AUTH** = Bearer qualquer role. Consumidor: página do `tmg-radio-web` que chama (grep) ou "—" = nenhum consumidor encontrado no front. Estado: ✅ ok · ⚠️ parcial/risco · ❌ quebrado/incompleto.

| # | Método e rota | Auth | Validação | Consumidor provável | Estado |
|---|---|---|---|---|---|
| 1 | POST `/auth/login` (auth.controller.ts:14) | PUB | LoginDto: e-mail + senha ≥6 (auth.dto.ts:4-13) | `hooks/useAuth.ts:39` | ⚠️ sem rate limit (SEC-05) |
| 2 | POST `/auth/refresh` (auth.controller.ts:21) | PUB | RefreshTokenDto: string (auth.dto.ts:15-19) | `lib/api.ts:32-35` | ⚠️ sem rotação/revogação (SEC-06) |
| 3 | GET `/auth/me` (auth.controller.ts:27) | AUTH | — | `hooks/useAuth.ts:32` | ✅ select enxuto (auth.service.ts:61-70) |
| 4 | POST `/users` (users.controller.ts:18) | ADM | CreateUserDto (users.dto.ts:11-34) | `app/admin/djs/page.tsx:45` | ⚠️ falha AzuraCast engolida (BE-07) |
| 5 | GET `/users` (users.controller.ts:25) | ADM | — | djs:33, podcasts:43, programacao/novo:31 | ⚠️ sem paginação |
| 6 | GET `/users/:id` (users.controller.ts:32) | ADM | id sem pipe | — | ✅ 404 tratado |
| 7 | PATCH `/users/:id` (users.controller.ts:39) | ADM | UpdateUserDto=Partial(Create) (users.dto.ts:36) | — | ⚠️ não edita avatarUrl/isActive (API-07) |
| 8 | PATCH `/users/:id/deactivate` (users.controller.ts:46) | ADM | — | djs:58 | ⚠️ sem reativar; pode desativar a si mesmo |
| 9 | DELETE `/users/:id` (users.controller.ts:53) | ADM | — | djs:66 | ⚠️ hard delete; sem trava último admin |
| 10 | GET `/users/:id/stream-credentials` (users.controller.ts:60) | AUTH (dono ou ADM, users.service.ts:160-162) | — | djs:73, transmissao:29, dj:27 | ⚠️ devolve senha em claro (SEC-07) |
| 11 | POST `/tracks/upload` (tracks.controller.ts:21) | ADM | CreateTrackDto + MIME/tamanho no service | `app/admin/upload/page.tsx:46` | ⚠️ sem arquivo → 500 (API-05); upload sem limite no Multer (SEC-04) |
| 12 | GET `/tracks?search&genre&artist` (tracks.controller.ts:46) | ADM | TrackQueryDto (tracks.dto.ts:26-30) | musicas:25, admin:27, playlists/[id]:25 | ⚠️ sem paginação |
| 13 | GET `/tracks/:id` (tracks.controller.ts:53) | ADM | — | — | ⚠️ retorna também inativa |
| 14 | PATCH `/tracks/:id` (tracks.controller.ts:60) | ADM | UpdateTrackDto=Partial(Create) | — | ⚠️ sync AzuraCast engolido |
| 15 | DELETE `/tracks/:id` (tracks.controller.ts:67) | ADM | — | musicas:36 | ⚠️ soft delete local + delete remoto; vínculos de playlist ficam |
| 16 | POST `/playlists` (playlists.controller.ts:22) | ADM (classe, :17) | CreatePlaylistDto, weight 1-10 (playlists.dto.ts:5-21) | playlists:36 | ✅ cria antes no AzuraCast |
| 17 | GET `/playlists` (playlists.controller.ts:28) | ADM | — | playlists:23, [id]:25, programacao/novo:32 | ⚠️ inclui inativas e tracks removidas; payload sem paginação |
| 18 | GET `/playlists/:id` (playlists.controller.ts:34) | ADM | — | — (front usa a lista) | ✅ |
| 19 | PATCH `/playlists/:id` (playlists.controller.ts:40) | ADM | UpdatePlaylistDto=Partial(Create) | — | ⚠️ troca de `type` não sincroniza; sem toggle isActive |
| 20 | DELETE `/playlists/:id` (playlists.controller.ts:46) | ADM | — | — | ⚠️ hard delete (cascade nos vínculos) |
| 21 | POST `/playlists/:id/tracks` (playlists.controller.ts:52) | ADM | AddTrackToPlaylistDto (playlists.dto.ts:25-34) | playlists/[id]:37 | ⚠️ aceita track/playlist inativa; corrida → 500 |
| 22 | DELETE `/playlists/:id/tracks/:trackId` (playlists.controller.ts:61) | ADM | — | playlists/[id]:42 | ⚠️ vínculo inexistente → P2025/500 (API-06) |
| 23 | POST `/spots/upload` (spots.controller.ts:22) | ADM | CreateSpotDto (spots.dto.ts:7-33) + MIME/tamanho | spots:54 | ❌ spot nunca entra em playlist/rotação (BE-01) |
| 24 | GET `/spots` (spots.controller.ts:48) | ADM | — | spots:31 | ⚠️ sem paginação |
| 25 | GET `/spots/active` (spots.controller.ts:55) | PUB | — | — | ⚠️ expõe entidade inteira (SEC-09) |
| 26 | GET `/spots/:id` (spots.controller.ts:62) | ADM | — | — | ✅ |
| 27 | PATCH `/spots/:id` (spots.controller.ts:69) | ADM | UpdateSpotDto + isActive (spots.dto.ts:35-41) | spots:69 | ⚠️ sem validar startsAt<endsAt |
| 28 | DELETE `/spots/:id` (spots.controller.ts:76) | ADM | — | spots:77 | ⚠️ hard delete |
| 29 | POST `/schedule` (schedule.controller.ts:18) | ADM | CreateScheduleDto (schedule.dto.ts:7-52) | programacao/novo:44 | ⚠️ horário sem formato; DJ pode ser ADMIN/inativo |
| 30 | GET `/schedule` (schedule.controller.ts:25) | PUB | — | `app/programacao/page.tsx:11` | ⚠️ inclui overrides como grade fixa |
| 31 | GET `/schedule/week` (schedule.controller.ts:32) | PUB | — | admin:28, programacao:22 | ⚠️ idem; duplicado do anterior |
| 32 | GET `/schedule/now` (schedule.controller.ts:39) | PUB | — | — | ❌ fuso do servidor; ignora override (BE-03) |
| 33 | GET `/schedule/next` (schedule.controller.ts:46) | PUB | — | — | ❌ idem; até 8 queries em loop |
| 34 | GET `/schedule/:id` (schedule.controller.ts:53) | ADM | — | — | ⚠️ retorna inativo |
| 35 | PATCH `/schedule/:id` (schedule.controller.ts:60) | ADM | UpdateScheduleDto=Partial(Create) | — | ⚠️ conflito só valida se 3 campos vierem (BE-04) |
| 36 | DELETE `/schedule/:id` (schedule.controller.ts:67) | ADM | — | programacao:32 | ⚠️ soft delete sem reativação |
| 37 | POST `/podcasts/upload` (podcasts.controller.ts:29) | ADM/DJ | CreateEpisodeDto (podcasts.dto.ts:7-49) + MIME/tamanho | admin/podcasts:72 | ❌ path traversal + arquivo não servido (SEC-03/BE-02) |
| 38 | GET `/podcasts?page&limit&showName&djId` (podcasts.controller.ts:58) | PUB | EpisodeQueryDto (podcasts.dto.ts:53-60) | podcasts:17, admin/podcasts:40 | ⚠️ page/limit sem mínimo (API-04) |
| 39 | GET `/podcasts/admin` (podcasts.controller.ts:65) | ADM | — | admin/podcasts:40 | ⚠️ sem paginação |
| 40 | GET `/podcasts/shows` (podcasts.controller.ts:72) | PUB | — | podcasts:27 | ✅ distinct showName |
| 41 | GET `/podcasts/rss.xml?show=` (podcasts.controller.ts:79) | PUB | query sem DTO | podcasts:56, EpisodeCard:91 | ❌ XML injection + enclosure quebrado (SEC-08/BE-02) |
| 42 | GET `/podcasts/:id` (podcasts.controller.ts:90) | PUB | — | — | ❌ retorna episódio **não publicado** (SEC-10) |
| 43 | PATCH `/podcasts/:id` (podcasts.controller.ts:97) | ADM/DJ dono | UpdateEpisodeDto=Partial(Create) | admin/podcasts:95 | ⚠️ DJ pode trocar o `djId` (SEC-11) |
| 44 | DELETE `/podcasts/:id` (podcasts.controller.ts:108) | ADM/DJ dono | — | admin/podcasts:88 | ⚠️ apaga arquivo por nome derivado da URL |
| 45 | GET `/nowplaying` (nowplaying.controller.ts:11) | PUB | — | `hooks/useNowPlaying.ts:5-9` | ⚠️ sem cache; 1 hit = 1 chamada AzuraCast |
| 46 | GET `/nowplaying/history?rows=` (nowplaying.controller.ts:18) | PUB | `parseInt` cru (:23) | — | ⚠️ rows sem teto/NaN (API-03) |

Ordem de rotas está correta onde importa (`active`/`week`/`now`/`next`/`admin`/`shows`/`rss.xml` declarados antes de `:id`). Não há versionamento (`/v1`), healthcheck, logout, recuperação de senha, nem endpoint de analytics — apesar de o front ter telas `admin/analytics`, `admin/assinatura`, `admin/identidade`, `admin/configuracoes`, `admin/transmissao` sem API correspondente (mocks prováveis no front, fora do escopo).


---

## 3. Regras de negócio: implementadas, parciais, ausentes, mocks/TODOs

Não há nenhum `TODO/FIXME/mock/placeholder` literal no backend (grep vazio). Os "placeholders" são comportamentais:

### Implementadas (de verdade)
- Auth JWT com access+refresh, usuário relido do banco por request, bloqueio de inativo (auth.service.ts:20-56; jwt.strategy.ts:20-31).
- RBAC ADMIN/DJ com default deny; DJ só vê as próprias credenciais de stream (users.service.ts:158-162) e só edita/remove os próprios episódios (podcasts.service.ts:153-155,167-169) e só publica para si (podcasts.service.ts:54-56).
- Provisionamento de streamer AzuraCast ao criar DJ; desativar/remover propaga (users.service.ts:49-63,121-156).
- Upload de track/spot para o AzuraCast com allowlist de MIME e teto de tamanho **no service** (tracks.service.ts:10-11,21-28; spots.service.ts:10-11,22-27).
- Conflito de horário na grade na criação (schedule.service.ts:139-167), incluindo contenção total.
- Spots "ativos no período" com janela startsAt/endsAt nula-aberta (spots.service.ts:59-79).
- Podcast: listagem pública só de publicados + paginação com teto 50 (podcasts.service.ts:94-127), shows distintos, RSS com iTunes tags (podcasts.service.ts:185-251).
- Unicidade de e-mail com 409 (users.service.ts:35-40,107-112) e de track em playlist com 409 (playlists.service.ts:104-107).

### Parciais / quebradas
- **Spots não tocam**: `intervalMinutes` é só gravado (spots.service.ts:45); o arquivo sobe ao AzuraCast mas nunca é adicionado a playlist alguma, e não existe cron (`@nestjs/schedule` importado em app.module.ts:4,29 sem nenhum `@Cron`). A regra comercial central do spot está ausente.
- **Podcast não é servível**: grava em `UPLOAD_DIR` (podcasts.service.ts:66-70) e monta `audioUrl = SITE_URL/podcasts/audio/<arquivo>`, mas a API não tem `useStaticAssets`/rota de download e o nginx só faz proxy (nginx.conf:33-44). O player e o `<enclosure>` do RSS apontam para URL sem dono. Duração é estimativa por bitrate fixo de 128kbps (podcasts.service.ts:72-73).
- **Grade ignora exceções**: `isRecurring`/`overrideDate` são gravados (schedule.service.ts:22-23) mas `findAll/findWeek/findNow/findNext` nunca os consultam — um programa de data única aparece toda semana e pode ser "o programa no ar" em qualquer semana.
- **"Agora/próximo" no fuso do processo** (schedule.service.ts:55-57,73-75): container sem `TZ` no compose → UTC; grade em horário de Brasília fica deslocada ~3h. Programa que cruza meia-noite é impossível (`startTime >= endTime` rejeitado, schedule.service.ts:145-147).
- **Sync AzuraCast silencioso**: metadados, playlist, delete e streamer falham sem registro acionável (`.catch(() => null)` espalhado; ver §1.2.5). Upload de track que falha no `prisma.track.create` deixa arquivo órfão no AzuraCast (tracks.service.ts:31-57, sem compensação); idem playlist (playlists.service.ts:29-42) e spot.
- **Reativação impossível**: users/schedule/tracks têm soft delete ou deactivate, mas nenhum DTO/rota aceita `isActive:true` de volta (users.dto.ts:11-36; schedule.dto.ts:7-54; tracks.dto.ts:4-24). Playlist/spot/episódio/user são hard delete — inconsistência de política.
- **Troca de role não reprovisiona**: ADMIN→DJ não cria streamer; DJ→ADMIN mantém streamer ativo (users.service.ts:98-119). Username de stream derivado do prefixo do e-mail colide (`a.b@x` × `a_b@y` → mesmo username, users.service.ts:50) e a falha é engolida, deixando DJ sem credenciais e sem rota de retry.
- **`audioUrl` do spot hardcoded** com station `1` (spots.service.ts:43), ignorando `AZURACAST_STATION_ID`; `server`/`port`/`mountPoint` das credenciais são constantes/URL interna do AzuraCast (users.service.ts:179-186) — expõe o endereço interno (`http://azuracast:80` no compose:52) como se fosse o servidor de stream do DJ.
- **NowPlaying sem cache** e `history` repassando o payload cru do AzuraCast (azuracast.service.ts:59-64), incluindo o que vier de lá.

### Ausentes (esperadas pelo domínio/front)
Logout/revogação, recuperação/troca de senha pelo próprio usuário, convite de DJ, analytics/audiência, assinatura/pagamento, identidade/configurações da rádio, agendamento de spots, reconciliação AzuraCast↔banco, auditoria de ações admin, backup, testes, CI de qualidade (workflow só faz `tsc --noEmit` e deploy, deploy.yml:25-48).

---

---

## 6. Problemas classificados (P0 = bloqueia produção; P3 = melhoria)

Complexidade: **P** pequena · **M** média · **G** grande.

### P0
| ID | Título | Evidência | Impacto | Recomendação | Compl. |
|---|---|---|---|---|---|
| SEC-01 | Admin com senha fallback conhecida | prisma/seed.ts:9; .env.example:27 | Takeover se seed rodar sem env | Env obrigatória sem fallback + troca forçada | P |
| SEC-02 | Banco/AzuraCast/API expostos com senha default de banco | docker-compose.yml:6-10,27,31-32,48-51 | Acesso direto fora do TLS; default = invasão | Fechar portas, remover fallbacks | P |
| BE-01 | Spot nunca entra no ar (sem playlist/cron) | spots.service.ts:20-51; app.module.ts:4,29 sem `@Cron` | Funcionalidade comercial inócua | Adicionar à playlist jingle do AzuraCast ou cron de inserção | M |
| BE-02 | Áudio de podcast sem rota de entrega; RSS quebrado | podcasts.service.ts:66-70,215; main.ts sem static; nginx.conf:33-44 | Player/feed não tocam | Servir `/podcasts/audio` (API static ou nginx volume) | P/M |

### P1
| ID | Título | Evidência | Impacto | Recomendação | Compl. |
|---|---|---|---|---|---|
| SEC-03 | Path traversal/extensão livre no upload | podcasts.service.ts:46,66-68 | Escrita fora do diretório por DJ | Nome do servidor + magic bytes | P |
| SEC-04 | Upload em memória sem limite no Multer | tracks.controller.ts:38; spots.controller.ts:40; podcasts.controller.ts:49 | DoS de RAM/event loop | limits + disco/stream | M |
| SEC-05 | Login sem rate limit + timing de enumeração | auth.controller.ts:13-18; auth.service.ts:25-29 | Bruta/stuffing contra admin | Throttler + compare dummy | P |
| SEC-06 | Refresh irrevogável, access 8h, token em localStorage | auth.service.ts:83-93; lib/api.ts:11,29 | Sessão roubada dura dias | Rotação/revogação, cookie httpOnly | M |
| SEC-07 | Senha de stream em claro + `Math.random` | schema.prisma:24; azuracast.service.ts:213-219 | Credencial de transmissão vazável/previsível | randomBytes + cifrar/não persistir | M |
| BE-03 | Grade no fuso do servidor, override ignorado | schedule.service.ts:54-102 | "No ar agora" errado ~3h e em exceções | TZ America/Sao_Paulo explícito; regra de override | M |
| SEC-10 | Episódio não publicado público por ID | podcasts.service.ts:136-143 | Rascunho vazado por link | Filtrar isPublished | P |
| SEC-14 | Env sem validação; secret pode vir vazio/exemplo; sem .dockerignore | app.module.ts:23-26; compose:53-56; Dockerfile:9 | Segurança só aparente | Schema de env + .dockerignore | P |
| DB-01 | Sem backup de banco e uploads | compose:91-96 (só volumes); nenhum script | Perda total em falha do host | pg_dump agendado + retenção + teste de restore | M |

### P2
| ID | Título | Evidência | Impacto | Recomendação | Compl. |
|---|---|---|---|---|---|
| API-01 | Listagens sem paginação (users/tracks/playlists/spots/podcasts-admin) | users.service.ts:82-87; tracks.service.ts:79-82; playlists.service.ts:45-55; spots.service.ts:53-57; podcasts.service.ts:129-134 | Payload/latência crescem sem teto | Paginação padrão {data,meta} | M |
| API-02 | Respostas inconsistentes, sem versionamento | arrays crus × {data,meta} podcasts.service.ts:118-126 × {message} | Cliente acoplado, evolução difícil | Envelope único + /v1 | M |
| API-03 | `history?rows=` sem teto/validação | nowplaying.controller.ts:22-23; azuracast.service.ts:59-64 | rows gigante/NaN repassado ao AzuraCast | DTO com Min/Max | P |
| API-04 | Paginação de podcasts aceita page/limit ≤0 | podcasts.dto.ts:56-59; podcasts.service.ts:95-97 | skip negativo → erro Prisma/500 | @Min(1) e teto no DTO | P |
| API-05 | Upload de track sem arquivo → 500 | tracks.service.ts:20-21 (sem checar `file`) | Erro interno em vez de 400 | Checar como spots/podcasts | P |
| API-06 | Remover vínculo inexistente → 500; corridas de unicidade → 500 | playlists.service.ts:134-136; users.service.ts:35-40; playlists.service.ts:104-107 | 500 onde cabia 404/409 | Mapear P2025/P2002 no filtro | P |
| API-07 | Campos não editáveis (avatarUrl, isActive, type sync) | users.dto.ts:11-36; playlists.service.ts:71-84 | Admin sem como corrigir/reativar | DTOs de update completos | P |
| BE-04 | Conflito de grade só valida com 3 campos; horário sem formato | schedule.service.ts:116-118; schedule.dto.ts:29-35 | PATCH parcial cria sobreposição; "99:99" aceito | Validar estado final mesclado + regex HH:MM | P |
| BE-05 | Consistência AzuraCast best-effort sem reconciliação | `.catch(()=>null)` em tracks/playlists/spots/users (ver §1.2.5) | Banco e rádio divergem em silêncio | Outbox/retry + job de reconciliação | G |
| BE-06 | Múltiplos PrismaClient (um por módulo) | users.module.ts:10 e equivalentes | Pools multiplicados, conexões no Postgres | PrismaModule global único | P |
| BE-07 | Provisionamento DJ frágil (colisão de username, sem retry) | users.service.ts:49-63 | DJ sem streamer e sem conserto pela API | Username único + endpoint reprovisionar | M |
| BE-08 | Admin pode desativar/apagar a si e o último admin | users.controller.ts:46-58; users.service.ts:121-156 | Lockout administrativo | Travas de auto-ação/último admin | P |
| BE-09 | Sem healthcheck/métricas/logs estruturados | grep vazio; compose só health do Postgres (:33-37) | Deploy cego, incidente sem diagnóstico | /health, logs JSON, request-id | M |
| SEC-08 | XML injection no RSS | podcasts.service.ts:197,207-220 | Feed quebrado/XSS em agregador | Escape XML | P |
| SEC-09 | Exposição excessiva em rotas públicas e erros | spots.service.ts:59-79; azuracast.service.ts:28-34,59-64 | Fingerprint/vazamento comercial | DTO público + erro genérico | P |
| SEC-11 | DJ reatribui episódio via PATCH (djId) | podcasts.dto.ts:51; podcasts.service.ts:157-161 | Autoria adulterável | Update DTO sem djId | P |
| SEC-12 | Sem headers de segurança/TLS explícito | main.ts:7-21; nginx.conf:24-45 | Sniffing/clickjacking | Helmet + headers nginx | P |
| SEC-13 | CORS credentials com origem não validada | main.ts:14-21 | Abertura acidental | Allowlist validada no boot | P |
| SEC-15 | Validação rasa (sem MaxLength/IsUrl/normalização) | DTOs em geral; grep vazio | Lixo/URL perigosa/e-mail duplicado | Endurecer DTOs | M |
| DB-02 | Índices ausentes em FKs e consultas quentes | schema.prisma sem @@index; migration.sql:125-138 | Lentidão com crescimento | @@index em djId, dayOfWeek+start, showName+publishedAt, trackId | P |
| DB-03 | Sem CHECK constraints; horário String; Int p/ tamanho | schema.prisma:42,45,111-113,133 | Invariantes só no app | Checks + tipos adequados | M |
| DB-04 | streamUsername/streamerId sem unique; e-mail case-sensitive | schema.prisma:18,23-25 | Duplicidades silenciosas | Unique + citext/lowercase | P |

### P3
| ID | Título | Evidência | Impacto | Recomendação | Compl. |
|---|---|---|---|---|---|
| BE-10 | Deps mortas e fantasma; enums duplicados; `any` (13) e TS não-estrito | package.json:25,35,38; azuracast.service.ts:72; common/types/prisma-enums.ts; tsconfig.json:16-17 | Manutenção/risco de divergência | Podar, declarar form-data, importar enums do Prisma, strict gradual | M |
| BE-11 | Dockerfile redundante e pesado; migrate no boot + no workflow | Dockerfile:7,20-23,32; deploy.yml:42-45 | Imagem com devDeps; corrida de migration | `npm ci` único, prune, migrate só no deploy | P |
| BE-12 | CI sem testes/audit; imagens/actions sem pin | deploy.yml:12-48; compose:4,75 | Regressão/CVE sem detecção | Testes mínimos, audit, pins | M |
| API-08 | NowPlaying sem cache; schedule duplicado (GET / e /week) | azuracast.service.ts:40-56; schedule.controller.ts:25-37 | Amplificação p/ AzuraCast; API redundante | Cache 5-10s; deprecar um | P |
| DB-05 | Seed só admin; migration com data futura; showName texto livre | seed.ts:7-35; migrations/20260913025210_init; schema.prisma:128 | Ambiente pobre; agrupamento frágil | Seed de dev separado; tabela Show | M |
| SEC-16 | Swagger persistAuthorization e exemplos de credencial | main.ts:56-61; auth.dto.ts:5,9 | Token em navegador de dev | Desligar | P |
| SEC-17 | Versões defasadas (Nest 10, Prisma 5, bcryptjs 2) | package.json:19-38 | Correções de segurança atrasadas | Plano de upgrade | M/G |
| SEC-18 | Sem trilha de auditoria de auth/admin | filtro all-exceptions.filter.ts:27-29 | Incidente sem rastro | Log de eventos | M |

---
