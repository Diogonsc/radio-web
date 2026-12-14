# 09 — Infraestrutura e DevOps

> Auditoria realizada em 2026-12-13 sobre o commit `1dc9179` (único commit do repositório). Nenhum código foi alterado; apenas esta documentação foi criada. Segredos encontrados são citados somente por localização/tipo, nunca por valor.

Síntese: compose razoável para desenvolvimento, mas produção não está montada — web sem deploy, CI inoperante, TLS incompleto, sem backup/monitoramento, host único como ponto único de falha (30/100; observabilidade 15/100). Relatório detalhado abaixo.

---

## 2. Infra/DevOps

### O que está certo
- Compose com 4 serviços, volumes nomeados, `restart: unless-stopped`, healthcheck do Postgres e `depends_on: service_healthy` para a API (`docker-compose.yml:33-40,66-69`); API roda como usuário não-root (`Dockerfile:18,27`); Swagger desligado em produção (`main.ts:36`); `.gitignore` cobre `.env`/`uploads` nos dois projetos; HTTPS com redirect 80→443 e proxy de stream bem ajustado (`nginx.conf:10-21,47-69`).

| ID | Sev. | Achado (evidência) | Impacto | Recomendação | Compl. |
|---|---|---|---|---|---|
| INF-01 | **P0** | **Web sem deploy e CI no lugar errado.** `tmg-radio-web` não tem Dockerfile, compose nem workflow; o nginx não tem vhost 443 para `tmgradio.com.br`/`www` (só `api.` e `stream.`, `nginx.conf:24-69`) — o domínio principal cai no primeiro vhost 443 (API). O único workflow está em `tmg-radio-api/.github/workflows/deploy.yml`, mas a raiz git é `radio-web/` → **Actions não descobre workflow aninhado**. Ele ainda pressupõe a API como raiz (`npm ci`, `deploy.yml:22-26`) e faz `git pull` em `/opt/tmg-radio-api` (`:36-42`). | Como está, não há caminho reproduzível para publicar o site nem a API. | `.github/workflows/` na raiz com jobs api+web; Dockerfile do Next (standalone) + serviço no compose (ou Vercel documentado); vhost do domínio principal; decidir monorepo × repos separados e alinhar paths. | M |
| INF-02 | **P0** | **Segredo padrão e portas expostas.** Compose traz senha de banco padrão embutida como fallback (`docker-compose.yml:27,51` — valor omitido aqui) e publica Postgres (`:31-32`), API (`:48-49`) e AzuraCast inteiro — stream 8000, HLS 8005, HTTPS 8006 e **painel 8080** (`:6-10`) — contornando nginx/TLS. `JWT_SECRET`/`AZURACAST_API_KEY` sem default viram vazios sem erro de boot (sem validação de env em `app.module.ts:23-26`). | Banco e painel administrativo acessíveis da internet; JWT assinado com segredo vazio/fraco se o `.env` falhar. | Remover defaults de segredo (`${VAR:?erro}`), não publicar postgres/api/painel (só via nginx/VPN), firewall (ufw/Hetzner) documentado, validação de env na subida (zod/Joi) falhando rápido. | P |
| INF-03 | **P1** | **TLS sem emissão/renovação.** Há volumes `certbot_*` (`docker-compose.yml:83-84,95-96`) mas **nenhum serviço/cron certbot**; monta `./nginx/conf.d` que **não existe** no repo (`:82`). Certificado único de `tmgradio.com.br` usado nos subdomínios (`nginx.conf:28-29,52-53`) sem garantia de SAN. Sem HSTS/headers de segurança, sem pin de `ssl_protocols`. | Certificado vence em 90 dias e a rádio sai do ar (mixed content mata o player); subida pode falhar pelo diretório ausente. | Serviço certbot + renovação com reload do nginx (ou Caddy/Traefik com ACME automático), SANs corretos, HSTS + headers, criar/remover `conf.d`. | M |
| INF-04 | **P1** | **Sem backup/restore/DR.** Só volumes locais (`docker-compose.yml:91-96`); nenhum `pg_dump`, backup do AzuraCast (mídia+config), cópia offsite, retenção ou teste de restore no repo. Tudo num único host Hetzner = SPOF total (web+api+banco+stream). | Perda do disco/host = perda da biblioteca, grade, usuários e podcasts. | Backup diário cifrado offsite (banco + `azuracast_data` + `podcast_uploads`), retenção 7/30d, restore testado e documentado (RPO/RTO), snapshot da VPS como camada extra. | M |
| INF-05 | **P1** | **Sem health/monitoramento/alertas.** Só o Postgres tem healthcheck; API não expõe `/health` (grep: nenhum), AzuraCast/nginx sem healthcheck, `depends_on` do nginx é só ordem de subida (`docker-compose.yml:85-86`). Sem métricas (Prometheus/Grafana), uptime externo, Sentry, rotação de logs (`logging:` ausente) ou alerta de stream fora/silêncio. Logs são `console.log`/Logger padrão (`main.ts:63-70`). | Cair à noite e só descobrir pelo ouvinte; disco enche de log. | `/health` (db+AzuraCast), healthchecks em todos, Uptime Kuma/Better Stack no stream+nowplaying, alerta Telegram/e-mail, `logging: json-file max-size/max-file`, Sentry nas duas pontas. | M |
| INF-06 | **P1** | **Deploy sem rollback nem smoke test.** Push na `main` → SSH → `git pull` + build **no servidor de produção** + migrate (`deploy.yml:3-5,28-48`); sem tag/imagem em registry, sem ambiente de staging/aprovação, sem `concurrency`, actions por tag móvel (`@v4`, `appleboy/ssh-action@v1.0.3`). Migration roda no `CMD` do container **e** de novo no deploy (`Dockerfile:32` × `deploy.yml:45`) — corrida/dupla execução. Downtime durante rebuild; se a migration quebra, não há volta. | Deploy ruim derruba a rádio sem caminho de retorno. | Build de imagem no CI → registry com tag = SHA → deploy da tag; migrate como job único antes do swap; smoke test pós-deploy (`/health`, nowplaying, HEAD no stream); rollback = tag anterior; staging mínimo. | M |
| INF-07 | **P2** | **Dockerfile ineficiente e com vazamento potencial.** `npm ci --only=production && npm ci` instala duas vezes (`Dockerfile:7`); imagem final copia `node_modules` **com devDependencies** (`:21`); sem `.dockerignore`, o `COPY . .` (`:9`) leva `.env`, `uploads/` e `.git` para o builder. `node:20-alpine` flutuante, sem `HEALTHCHECK`. | Imagem maior, superfície maior, segredo pode ir para camada de build. | `.dockerignore`, `npm ci` único + `npm prune --omit=dev` (ou estágio deps), pin por digest, `HEALTHCHECK` no `/health`. | P |
| INF-08 | **P2** | **Escala: um de cada, sem limites nem CDN.** Um container por serviço, sem `deploy.resources`/limites de CPU/memória, sem réplica da API, stream servido direto da origem via nginx (`nginx.conf:55-68`), HLS exposto mas não usado pelo player. Now playing por polling (ST-07) soma carga. | Pico de audiência derruba junto API e stream (mesmo host/banda). | Limites de recursos; CDN/relay para o stream (ou HLS+CDN) quando passar de ~200–500 simultâneos; separar stream de API/banco; cache de now playing. Ver §5. | G |
| INF-09 | **P2** | **Drift de configuração/ambientes.** Porta da API: 3002 no `.env.example` (`tmg-radio-api/.env.example:21`) × 3001 no código/compose/Dockerfile (`main.ts:66`, `docker-compose.yml:49-60`) × fallbacks 3001/3002 misturados no web (`lib/api.ts:4`, `next.config.js:21`, `hooks/useNowPlaying.ts:6`). `CORS_ORIGIN` padrão é localhost mesmo no compose de produção (`docker-compose.yml:59`). `NEXT_PUBLIC_*` é embutido no build do Next, mas não há build do web no pipeline. Sem `.nvmrc`/`engines` (CI usa Node 20, `deploy.yml:19`; ambiente local auditado: Node 24). | “Na minha máquina funciona”, CORS quebrado em produção, URL errada assada no bundle. | Fonte única de portas/URLs, `.env.example` por ambiente, validar env no build/boot, fixar Node (`.nvmrc`+`engines`+Docker+CI iguais). | P |
| INF-10 | **P3** | **Versões flutuantes/envelhecendo.** `azuracast:latest`, `nginx:alpine` (`docker-compose.yml:4,75`), Postgres 15, Nest 10, Next 14.2, Prisma 5.22 (`package.json` dos dois); sem Dependabot/Renovate nem `npm audit` no CI. | Upgrade surpresa do AzuraCast pode quebrar a integração; CVEs sem visibilidade. | Pin de versões testadas, Dependabot + audit no CI, janela mensal de atualização com staging. | P |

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
