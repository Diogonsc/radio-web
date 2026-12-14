# 06 — Auditoria da rádio e do streaming

> Auditoria realizada em 2026-12-13 sobre o commit `1dc9179` (único commit do repositório). Nenhum código foi alterado; apenas esta documentação foi criada. Segredos encontrados são citados somente por localização/tipo, nunca por valor.

## Veredito de streaming: 35/100
O conceito está certo — o AzuraCast transmite 24/7 no servidor, sem depender de navegador aberto. O que falta é a **ponte** entre o painel e o AzuraCast: grade, spots/vinhetas e playlists gerenciados no sistema não comandam a automação, e o player do ouvinte não se recupera de interrupções.

## Matriz rápida (escopo identificado)
| Recurso | Estado |
|---|---|
| Transmissão automatizada 24/7 | Depende só do AzuraCast configurado manualmente; painel não comanda |
| Player web | Funciona no caminho feliz; sem reconexão, sem fallback, sem Media Session |
| Metadados now-playing | Polling 15s via API; erro mascarado por fallbackData |
| Grade de programação | CRUD no banco; **não** vira agendamento no AzuraCast |
| Vinhetas/spots/comerciais | Upload existe; **nunca veiculam** |
| Podcasts | CRUD + RSS; **áudio não é servido (404)** |
| Ao vivo (DJ) | Credenciais de stream existem; controle/status na tela são fictícios |
| Audiência/métricas | Números hardcoded; sem coleta real |
| Prevenção de silêncio/contingência | Não versionada (configuração manual do AzuraCast fora do repo) |

Relatório detalhado:

---

## 1. Streaming/Rádio

### O que está certo
- Transmissão **não depende do navegador do admin**: o stream vem do AzuraCast (`docker-compose.yml:3-18`, restart `unless-stopped`), e o player só consome a URL (`tmg-radio-web/hooks/usePlayer.ts:5-7,26-35`, Howler `html5:true`, correto para stream longo).
- Proxy de stream no nginx com `proxy_buffering off`, `proxy_cache off` e timeouts de 3600s (`nginx/nginx.conf:63-67`) — configuração adequada para Icecast atrás de TLS.
- Now Playing normalizado na API (título/artista/álbum/capa/elapsed/duration/isLive/streamer/listeners) em `azuracast.service.ts:40-56`, com timeout de 15s e interceptor de erro (`:16-36`).
- Playlists mapeiam tipos para o AzuraCast (`default`/`jingle`) com peso de rotação (`playlists.service.ts:11-16,25-43`); DJs viram streamers no AzuraCast (`users.service.ts:49-63`); RSS de podcast com iTunes tags existe (`podcasts.service.ts:185-251`).

### Achados

| ID | Sev. | Achado (evidência) | Impacto | Recomendação | Compl. |
|---|---|---|---|---|---|
| ST-01 | **P0** | **Grade e spots não automatizam nada.** `ScheduleService` só injeta Prisma (`schedule.service.ts:8-9`) e grava/lê a grade (`:11-102`); nunca chama o AzuraCast (sem schedule de playlist/streamer). `SpotsService.upload` sobe o arquivo e grava `intervalMinutes/startsAt/endsAt` (`spots.service.ts:29-50`), mas **não adiciona o spot a nenhuma playlist jingle** e não há cron que o insira — `intervalMinutes` só ordena a listagem de ativos (`:59-79`). No front, o campo “Playlist base” é coletado e **descartado** no submit (`app/admin/programacao/novo/page.tsx:24-27,44-48`). `@nestjs/schedule` é registrado mas nenhum `@Cron` existe (`app.module.ts:28-29`). | A rádio toca só a rotação geral do AzuraCast; programa das 08h, vinheta e anúncio vendido **não entram no ar**. É a promessa central do produto quebrada silenciosamente. | Ligar grade→AzuraCast: playlist por programa com `schedule_items` (dia/hora) via API do AzuraCast, ou job que ativa/desativa playlists; spots numa playlist `jingle` com regra de inserção (a cada N músicas/minutos) + vigência; persistir `playlistId` no `Schedule`. Testar com relógio fake. | G |
| ST-02 | **P0** | **Áudio de podcast não é servido.** Upload grava em disco e monta `audioUrl = SITE_URL/podcasts/audio/<arquivo>` (`podcasts.service.ts:65-70`), mas não há `useStaticAssets`/`ServeStaticModule` na API, nem `location /podcasts/audio/` no nginx, nem rota no Next (grep sem resultados). `UPLOAD_DIR` ainda diverge: `.env.example:17` `./uploads` × compose `/app/uploads/podcasts` (`docker-compose.yml:62`) × default do código `./uploads/podcasts` (`podcasts.service.ts:30`). | Player de episódio e enclosure do RSS apontam para 404; podcast (e submissão a Spotify/Apple via RSS) não funciona. | Servir via nginx (`location /podcasts/audio/` → volume, com `Accept-Ranges`/range para seek) ou storage S3-compatível + CDN; alinhar `UPLOAD_DIR`; validar enclosure com HEAD. | M |
| ST-03 | **P1** | **Player sem reconexão/fallback e erro trava a UI.** Uma única `STREAM_URL` (`usePlayer.ts:5-7,27`); `onloaderror/onplayerror` só setam `error` (`:32-33`), sem retry/backoff, sem mount alternativo (HLS na 8005 do compose não é usado), sem cache-busting. No erro, o botão fica `disabled={isError}` (`RadioPlayer.tsx:35`) — **não há como tentar de novo sem recarregar a página**. `pause()` mantém o Howl carregado (`usePlayer.ts:52-55`): ao retomar, risco de tocar buffer velho/atrasado em vez do “ao vivo”. Race no primeiro play: `import('howler')` assíncrono + `setTimeout(300ms)` (`:21,39-46`) pode chamar `play()` antes do Howl existir. | Queda de rede/servidor = ouvinte perdido; em rádio, reconexão automática é requisito básico. | Retry exponencial com jitter (ex.: 1/2/4/8/15s, teto), recriar Howl com `?t=` a cada reconexão, fallback MP3→AAC/HLS, botão “tentar novamente”, `stop()+unload()` no pause de live (retomar sempre no ponto ao vivo), remover o `setTimeout` aguardando a Promise do import. | M |
| ST-04 | **P1** | **Estado do player não é global e não usa Media Session.** `usePlayer` é instanciado por componente (`RadioPlayer.tsx:12`, `app/ouvir/page.tsx:17`); o player fixo desmonta em rotas “bare”/admin (`components/layout/AppChrome.tsx:7,14-22`) e o cleanup faz `unload()` (`usePlayer.ts:78-82`) → navegar para `/ouvir`, `/entrar` ou admin **para a música**. Sem `navigator.mediaSession`, sem listener `online/visibilitychange` (grep: nenhum). | Experiência de rádio quebrada na navegação; sem controles na tela de bloqueio/notificação do celular (essencial p/ PWA). | `PlayerProvider` único no layout raiz (contexto + um Howl), persistir volume/mudo, Media Session API com metadados do now playing, tratar `online` para reconectar. | M |
| ST-05 | **P1** | **24/7 depende de configuração manual não versionada.** Nada no repo cria estação, mounts, bitrate/codec, crossfade, normalização ou playlist de fallback no AzuraCast; seed só cria admin (`prisma/seed.ts`, 39 linhas). Upload de música não entra em playlist nenhuma (`tracks.service.ts:20-60`) e o front envia artista fixo `'Artista'` (`app/admin/upload/page.tsx:44`). Playlist vazia/desativada = silêncio, sem detecção de silêncio nem fallback. | “Subiu a música e não toca”; reinstalar o servidor exige refazer tudo à mão; silêncio no ar sem alerta. | Script/runbook idempotente de provisionamento da estação (mounts 64/128k, AutoDJ, crossfade, playlist fallback “emergência”), upload com playlist de destino obrigatória e metadados reais (ler ID3), alerta de silêncio/queda de ouvintes. | M |
| ST-06 | **P1** | **Divergência Prisma↔AzuraCast silenciosa.** Sincronizações usam `.catch(() => null)` em tracks (`tracks.service.ts:43,100,112`), playlists (`playlists.service.ts:78,89,112,132`) e spots (`spots.service.ts:37,102`): a API responde sucesso mesmo se o AzuraCast recusou. Bugs correlatos: `update` de playlist envia `is_enabled: playlist.isActive` (valor antigo) e o DTO nem tem `isActive` (`playlists.service.ts:71-84`, `dto/playlists.dto.ts:23`); `addFileToPlaylist` pode duplicar IDs (`azuracast.service.ts:147`). Sem reconciliação/outbox/retry. | Banco diz uma coisa, o ar toca outra; impossível auditar. | Falhar a operação ou marcar `syncStatus=PENDENTE` + job de reconciliação periódica (comparar IDs), logs estruturados do erro, corrigir `isActive` no DTO/update, deduplicar playlists do arquivo. | M |
| ST-07 | **P2** | **Now Playing por polling sem cache.** Cada ouvinte bate a cada 15s na API, que bate no AzuraCast (`useNowPlaying.ts:19-21`; `nowplaying.controller.ts:11-16`; sem cache/ETag). `history?rows=` aceita qualquer número/`NaN` (`nowplaying.controller.ts:22-23`). `elapsed` não é interpolado no cliente → barra de progresso salta a cada poll (`app/ouvir/page.tsx:20-22`, e usa 35% fixo sem duração). | 1.000 ouvintes = ~67 req/s só de polling na API+AzuraCast; metadado atrasado até 15s. | Cache de 5–10s na API (memória/Redis) ou SSE/WebSocket; validar `rows` (1–50); interpolar elapsed localmente; considerar endpoint público do AzuraCast via CDN. | M |
| ST-08 | **P1** | **Audiência/métricas fictícias.** Analytics é 100% hardcoded (124.592 ouvintes, pico 8.402, 55% mobile…) em `app/admin/analytics/page.tsx:11-12,28-32,65-70`; dashboard idem: uptime fixo `14h 32m 05s`, audiência e “4.2/5.0 GB” fixos (`app/admin/page.tsx:17,23,62,67-71`); transmissão sempre “online” com botões inertes (`app/admin/transmissao/page.tsx:40-49`). Único dado real: `listeners.current`. Histórico existe (`azuracast.service.ts:59-64`) mas não vira relatório. | Decisão comercial/anunciante baseada em número inventado; risco de credibilidade e até jurídico se vendido como métrica. | Coletar snapshots (ouvintes, música, isLive) a cada 1 min p/ série temporal; relatórios por período/programa; remover ou rotular dados de demonstração; status real via health do AzuraCast. | M |
| ST-09 | **P2** | **Upload inteiro em RAM, validação fraca.** `memoryStorage()` sem `limits` nos três controllers (ex.: `tracks.controller.ts:38`, `podcasts.controller.ts:49`); o teto (50/20/500 MB) só é checado **depois** de carregar tudo na memória (`podcasts.service.ts:18-19,49-51`), e o nginx aceita 512M (`nginx.conf:31`). Confia no `mimetype` declarado; sem ffprobe (codec/bitrate/duração reais) — duração de podcast é estimada a 128 kbps (`podcasts.service.ts:72-73`). `form-data` é `require`d mas não é dependência direta (`azuracast.service.ts:72`; ausente do `package.json`, só transitivo no lock). Nome de episódio usa `originalname` quase cru (`podcasts.service.ts:66`) — risco de path traversal/colisão. | OOM/DoS com uploads simultâneos; arquivo inválido só falha no ar; quebra futura se o transitivo sumir. | `limits:{fileSize}` no interceptor + upload em disco/streaming (ou direto p/ AzuraCast/S3 presigned), validar com ffprobe, sanitizar nome (UUID), declarar `form-data` ou usar `FormData` nativo/undici. | M |
| ST-10 | **P2** | **DJ ao vivo frágil.** Senha de streamer gerada com `Math.random` (`azuracast.service.ts:213-219`), gravada **em texto puro** (`schema.prisma:24`, `users.service.ts:57,73`) e devolvida na API (`users.service.ts:179-186`) junto de `server = AZURACAST_URL` — que no compose é o host **interno** `http://azuracast:80` (`docker-compose.yml:52`), inútil p/ o DJ. Porta/mount hardcoded (`users.service.ts:181,184`); tela ensina OBS Studio (`transmissao/page.tsx:69-73`), que não é encoder Icecast de áudio (o fluxo usual é BUTT/Mixxx/altacast). Sem janela de horário do streamer nem endpoints de testar/desconectar (botões mortos). | DJ não consegue conectar com os dados exibidos; credencial vazável e não rotacionável. | `crypto.randomBytes`, guardar hash/criptografado, expor host público de ingestão configurável, guia BUTT/Mixxx, agendar streamer por programa, rotação de senha e kick via API. | M |
| ST-11 | **P2** | **Fuso e regras da grade.** `findNow/findNext` usam hora local do servidor (`schedule.service.ts:54-57,72-75`) e o compose não define `TZ` → container em UTC, grade “08:00” vira 05:00 em Brasília. `overrideDate/isRecurring` são ignorados nas consultas; programa que cruza meia-noite é impossível (`startTime >= endTime` rejeitado, `:145-147`); update parcial pula a validação de conflito (`:116-118`); `startTime/endTime` sem formato validado no DTO (`dto/schedule.dto.ts:29-35`). | Programa “no ar agora” errado por 3h; exceções de feriado não funcionam. | `TZ=America/Sao_Paulo` (e ideal: guardar timezone por estação), validar `HH:MM`, tratar overnight/override, validar conflito também em update parcial. | P |
| ST-12 | **P3** | **Podcast/RSS: detalhes.** Vários episódios podem tocar ao mesmo tempo, sem seek/velocidade/progresso nem cleanup (`components/podcast/EpisodeCard.tsx:22-36`); RSS injeta título/descrição em CDATA sem escapar `]]>` (`podcasts.service.ts:207-214`), `itunes:explicit` fixo `no` (`:221,247`), capa padrão `/images/podcast-cover.jpg` inexistente em `public/` (só há `manifest.json`). | Feed pode invalidar; rejeição em diretórios. | Player único de episódio, escapar CDATA/XML, campos iTunes completos e capa real 1400–3000px. | P |

---

## 5. Estimativa de banda (hipóteses explícitas — **não** é teste de carga)

Hipóteses: stream MP3/AAC contínuo, 1 conexão por ouvinte simultâneo, sem CDN, overhead de rede/TLS/Icecast **não** incluído (some ~10–15%), mês de 30 dias ouvindo 24/7 no pico constante (teto teórico; audiência real varia por horário). Fórmula: `Mbps = bitrate_kbps × ouvintes / 1000`; `GB/h = Mbps × 0,45`.

### Cenário-base: 128 kbps (qualidade típica de rádio web)

| Ouvintes simultâneos | Banda de saída | Por hora | Por mês (24/7 no pico) |
|---:|---:|---:|---:|
| 10 | 1,28 Mbps | 0,58 GB | 0,41 TB |
| 100 | 12,8 Mbps | 5,76 GB | 4,15 TB |
| 1.000 | 128 Mbps | 57,6 GB | 41,5 TB |
| 10.000 | 1.280 Mbps (1,28 Gbps) | 576 GB | 414,7 TB |

### Sensibilidade por bitrate (banda de saída)

| Bitrate | 10 | 100 | 1.000 | 10.000 |
|---|---:|---:|---:|---:|
| 64 kbps (AAC/HE-AAC, voz/música ok) | 0,64 Mbps | 6,4 Mbps | 64 Mbps | 640 Mbps |
| 128 kbps (base) | 1,28 Mbps | 12,8 Mbps | 128 Mbps | 1,28 Gbps |
| 192 kbps (alta qualidade) | 1,92 Mbps | 19,2 Mbps | 192 Mbps | 1,92 Gbps |

Leitura prática: uma VPS comum (porta de 1 Gbps, franquia de ~20 TB/mês em planos típicos) sustenta com folga **dezenas a poucas centenas** de ouvintes simultâneos a 128 kbps; **1.000 simultâneos já exigem ~128 Mbps sustentados e ~41 TB/mês** (acima da franquia de muita VPS) e **10.000 é inviável numa origem só** — pede CDN/relay ou HLS com CDN, além de mounts em bitrates menores (64k AAC reduz tudo à metade). Podcast sob demanda soma banda separada (download do episódio inteiro por ouvinte/plataforma). Validar franquia e porta do plano Hetzner contratado antes de prometer audiência.

---
