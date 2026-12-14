# 07 — Auditoria do banco de dados

> Auditoria realizada em 2026-12-13 sobre o commit `1dc9179` (único commit do repositório). Nenhum código foi alterado; apenas esta documentação foi criada. Segredos encontrados são citados somente por localização/tipo, nunca por valor.

Síntese: schema enxuto com uniques/FKs corretas (58/100); faltam índices de FK, CHECKs, e **não existe backup** de banco nem de uploads. Relatório detalhado abaixo.

---

## 4. Banco de dados

### 4.1 Modelos (prisma/schema.prisma)
7 modelos, PK `cuid()`, `@@map` snake_case, timestamps `createdAt/updatedAt` (exceto PlaylistTrack):

| Modelo | Campos-chave | Relações / exclusão |
|---|---|---|
| User (:15-34) | email `@unique`, password (hash), role enum ADMIN/DJ default DJ, `streamPassword` texto puro, `azuracastStreamerId Int?`, isActive | 1-N Schedule/Episode, `onDelete: SetNull` (:109,:129) |
| Track (:36-53) | `azuracastFileId Int @unique`, durationSeconds Int, fileSizeBytes Int?, isActive | N-N Playlist via PlaylistTrack |
| Playlist (:55-68) | type enum (GENERAL/JINGLES/SPOTS/SPECIAL :70-75), weight default 1, `azuracastId Int @unique`, isActive | N-N Track |
| PlaylistTrack (:77-87) | `order` default 0, `@@unique([playlistId,trackId])` | FKs `onDelete: Cascade` (:79,:81) |
| Spot (:89-103) | advertiser, audioUrl, `azuracastFileId @unique`, intervalMinutes default 30, startsAt/endsAt?, isActive | — |
| Schedule (:105-122) | djId?, dayOfWeek Int, startTime/endTime **String**, isRecurring, overrideDate?, isActive | FK dj SetNull |
| Episode (:124-143) | showName String livre, djId?, audioUrl, duration/fileSize Int, season/episodeNumber?, isPublished default true, publishedAt | FK dj SetNull |

### 4.2 Constraints, índices e lacunas
- Únicos: `users.email`, `tracks.azuracastFileId`, `playlists.azuracastId`, `spots.azuracastFileId`, `playlist_tracks(playlistId,trackId)` (migration.sql:125-138). FKs com cascade/set-null (migration.sql:140-150).
- **Sem índices** além dos únicos/PKs: `schedules(djId)`, `schedules(dayOfWeek,startTime)`, `episodes(djId)`, `episodes(showName,publishedAt)`, `tracks(isActive,genre/artist)`, `playlist_tracks(trackId)` (o composto só cobre prefixo playlistId) — Postgres não cria índice de FK automaticamente; buscas `contains insensitive` (ILIKE `%x%`) em tracks.service.ts:65-77 não usam índice comum.
- **Sem CHECK constraints**: dayOfWeek 0-6, weight, intervalMinutes, durationSeconds ≥0, season ≥1, startsAt<endsAt, formato HH:MM — tudo depende só do DTO (e parte nem isso: schedule.dto.ts:29-35 aceita qualquer string como horário).
- `streamUsername` e `azuracastStreamerId` sem `@unique` — duplicidade de streamer não é barrada no banco.
- E-mail case-sensitive (sem `citext`/normalização): `A@x.com` e `a@x.com` coexistem e o login é exato (auth.service.ts:21-23).
- `fileSizeBytes Int` estoura acima de ~2,1 GB (hoje o teto de 500 MB do podcast cabe, mas o tipo é frágil; usar BigInt). Horários como `String` impedem ordenação/validação no banco e programa overnight.
- Show de podcast é texto livre repetido (`showName`), sem tabela Show — RSS/agrupamento por string exata (podcasts.service.ts:187), sensível a caixa/espaço.

### 4.3 Migrations, seed, exclusão, backup
- **Uma única migration** `20260913025210_init` (150 linhas), fiel ao schema. Data no futuro (2026-09) — cosmético, mas indica relógio/geração fora do padrão. Sem migration de dados, sem `down`.
- **Seed** (prisma/seed.ts:7-35): cria só o admin inicial se não existir; e-mail/nome/senha vêm de env **com fallback hardcoded** (seed.ts:8-10 — valor não reproduzido aqui). Não é idempotente para troca de senha e imprime o e-mail no log.
- **Exclusão**: mista e irreversível onde é hard (user/playlist/spot/episode) e sem lixeira onde é soft (track/schedule/user-deactivate). Apagar usuário zera djId de grade/episódios (SetNull) — histórico perde autoria.
- **Backup: ausente.** Nenhum script/cron/serviço de `pg_dump`, PITR ou snapshot no repo/compose/workflow; volumes nomeados (docker-compose.yml:91-96) sem política de retenção. Uploads de podcast idem (volume `podcast_uploads`, compose:64-65).

---
