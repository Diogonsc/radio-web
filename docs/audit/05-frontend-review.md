# 05 — Auditoria do frontend

> Auditoria realizada em 2026-12-13 sobre o commit `1dc9179` (único commit do repositório). Nenhum código foi alterado; apenas esta documentação foi criada. Segredos encontrados são citados somente por localização/tipo, nunca por valor.

Síntese: painel admin com CRUDs reais, mas funil de aquisição, analytics, assinatura e identidade são simulados; player não é global e não se recupera de quedas. Nota: **44/100**. Relatório detalhado abaixo.

---


- **Escopo lido integralmente:** `app/**` (24 `page.tsx` + `layout.tsx`), `components/**` exceto `ui/` (shadcn amostrado: `button.tsx`, `Navbar.tsx` lido integralmente por ser próprio), `hooks/**`, `lib/**`, `types/**`, `package.json`/`package-lock.json`, `next.config.js`, `.env.example`, `public/manifest.json`, `styles/globals.css`, `tailwind.config.js`, `tsconfig.json`. Nenhum código alterado, nenhum commit. Backend não auditado: "integração real" = o frontend chama o endpoint; não garante que o NestJS o implemente.
- **Método:** leitura estática com evidência `arquivo:linha`. Sem build executado (sem `node_modules` no repo).

## 1. Stack, versões e rotas

### Stack
| Item | Declarado (`package.json`) | Resolvido (`package-lock.json`) |
|---|---|---|
| Next.js (App Router) | `^14.2.0` | 14.2.0 |
| React / React DOM | `^18.3.0` | 18.3.1 |
| TypeScript | `^5.0.0` (dev) | 5.9.3 — mas `tsconfig.json:7` `"strict": false`, `target: es5` |
| Tailwind CSS | `^3.4.4` | 3.4.19 + `tailwindcss-animate`, shadcn/ui (Radix) em `components/ui/` |
| Áudio | `howler ^2.2.4` | 2.2.4 |
| HTTP/cache | `axios ^1.6.0`, `swr ^2.2.5` | axios 1.20.0, swr 2.5.1 |
| PWA | `next-pwa ^5.6.0` | 5.6.0 (lib antiga, sem manutenção ativa conhecida) |
| Ícones | `lucide-react ^1.45.0` | 1.45.0 |
| Scripts | só `dev`/`build`/`start` — **sem lint, typecheck ou testes**; nenhum arquivo de teste/ESLint no repo | — |

Renderização: apenas `/`, `/programacao` e `/podcasts` são Server Components; todas as demais páginas são `'use client'`. Não há `middleware.ts`, `loading.tsx`, `error.tsx` nem `not-found.tsx` em nenhum nível.

### Rotas e estado
**Públicas**
| Rota | Estado |
|---|---|
| `/` (`app/page.tsx`) | Landing estática (server). Features/planos/FAQ hardcoded (`:15-35`); card "Agora tocando" é **mock** ("Neon Drive", "1.248 ouvintes", "320 kbps", `:80-97`). Sem player. |
| `/ouvir` (`app/ouvir/page.tsx`) | Player tela cheia real (stream + now-playing), com botões mortos (favoritar/compartilhar). Client. |
| `/programacao` | Server + ISR `revalidate=300` (`:6`); busca `/api/schedule` (`:10-12`); erro vira lista vazia silenciosa (`:13-17`). |
| `/podcasts` | Server + ISR 120s (`:9`); lista/filtro/paginação reais via querystring (`:13-44,62-97`); reprodução por card. |
| `/criar` | **Fake**: formulário completo que não chama API nenhuma (ver FE-01). |

**Auth**
| Rota | Estado |
|---|---|
| `/entrar` (`app/entrar/page.tsx:1-7`) | Apenas reexporta a página de login do admin. |
| `/admin/login` | Login real (`POST /api/auth/login` via `hooks/useAuth.ts:39`), erro e loading tratados (`:57-69,84-88,134-137`); "Esqueci minha senha" sem ação (`:110-112`); checkbox "Lembrar de mim" sem efeito (`:53,130`). Sempre redireciona para `/admin` (`:63`), inclusive DJ. |

**DJ**
| Rota | Estado |
|---|---|
| `/dj` (`app/dj/page.tsx`) | Real: credenciais de stream da API (`:27`), copiar/mostrar senha (`:75-92`), loading/vazio (`:59-61,96-98`). **Órfã**: nenhum link no app aponta para `/dj` (só `AppChrome.tsx:12` a reconhece) e o login nunca leva o DJ para lá. Erro de credenciais é engolido (`.catch(() => null)`, `:29`) e vira "não disponíveis". |

**Admin** (todas client, protegidas só no cliente via `AdminLayout`)
| Rota | Estado |
|---|---|
| `/admin` dashboard | Misto: now-playing, músicas e próximos programas reais (`:25-34`); audiência, uptime, espaço em disco e sparkline **mock** (`:17,23,62,67-71,81,89`); se a grade vier vazia, exibe 3 programas fictícios (`:99-103`). Sem loading/erro (erros viram `[]`, `:27-28`). |
| `/admin/musicas` | Real: busca server-side, excluir com `confirm` (`:25,31,33-39`); loading/vazio/erro ok (`:50-58`). "Armazenamento 4.2/5.0 GB" e badge "Pronto" hardcoded (`:47,82`). Busca a cada tecla, sem debounce/abort (`:31`). |
| `/admin/upload` | Upload real com progresso (`:46-53`), mas metadados editados depois **nunca são salvos** e artista vai hardcoded `'Artista'` (`:44,101-110`). |
| `/admin/playlists` | Real: listar/criar (`:23,36`); criar usa `prompt()` nativo (`:32`); sem excluir/editar/ativar. Loading/vazio/erro ok. |
| `/admin/playlists/[id]` | Adicionar/remover faixa real e imediato (`:37,42`); nome editável **nunca salvo** — "Salvar" e "Descartar" só navegam (`:76,94-95`). Sem loading; id inexistente = tela vazia sem aviso. Carrega todas as playlists e filtra no cliente (`:25-27`). |
| `/admin/programacao` | Real: grade semanal + excluir (`:22,32`); "Editar" abre o formulário de **novo** programa (`:89`); sem loading/vazio; grade `grid-cols-8` sem scroll horizontal (quebra no mobile, `:49-72`). |
| `/admin/programacao/novo` | Real: `POST /api/schedule` (`:44-48`), mas `playlistId` e `startDate` coletados **não são enviados** (`:25-26,83-90,95-97`); sem validação fim>início; um único dia da semana apesar do rótulo plural (`:109-116`); selects de DJ incluem todos os usuários, sem filtro de papel. |
| `/admin/transmissao` | Credenciais reais (`:29`), mas status "online" hardcoded (`:40-44`), botões "Testar conexão"/"Forçar desconexão" mortos (`:47-48`), fallbacks fictícios se a API falhar (`ingest.tmg.radio`, `/live`, `:56-61`) e **senha de stream exibida em texto puro** (`:61`). Sem loading/erro. |
| `/admin/djs` | CRUD real completo (`:33,45,58,66,73`); loading/erro/sucesso ok; sem estado vazio; senha sem `minLength` (só placeholder, `:121`); credenciais de qualquer usuário em texto puro (`:96-107`); sem editar/reativar. |
| `/admin/podcasts` | Real: upload multipart, publicar/despublicar, excluir (`:72,88,95`); diferencia admin/DJ (`:36,40`); loading/vazio/erro ok; sem progresso de upload nem validação de tamanho/tipo além de `accept="audio/*"` (`:124`). |
| `/admin/spots` | Real: upload, ativar/desativar, excluir (`:54,69,77`); idem sem progresso/validação de arquivo; datas sem validação início<fim. |
| `/admin/analytics` | **100% mock**: todos os números e gráficos hardcoded (`:10-12,28-33,49,59,65-70`); seletor de período só muda o visual (`:15,22`). |
| `/admin/assinatura` | **100% mock**: plano, cartão `•••• 4242`, próxima cobrança hardcoded (`:8-11,21-28`); botões mortos (`:32-33`); preços em US$ divergem da landing e de `/criar`. |
| `/admin/identidade` | **Mock**: cores/descrição só em estado local, sem salvar (não há botão de salvar), cards de upload de logo/favicon inertes (`:24-31`), play da prévia morto (`:65`). |
| `/admin/configuracoes` | Salva só em `localStorage` (`:20-28`), nunca na API e nada no site lê esse valor; demais abas "Em breve" (`:64-73`); e-mail sem `type="email"` (`:58`); `JSON.parse` sem try/catch (`:21`). |

## 2. Integração, formulários, estados e auth (transversal)

- **Cliente HTTP:** `lib/api.ts:3-6` axios com `baseURL=NEXT_PUBLIC_API_URL||http://localhost:3001` e `timeout: 30000` — 30s também vale para uploads de até "500 MB" prometidos em `app/admin/upload/page.tsx:75`, que vão estourar timeout em conexões comuns. Páginas públicas server-side usam `fetch` direto (`app/podcasts/page.tsx:17,27`, `app/programacao/page.tsx:10-12`) e o RSS usa caminho relativo `/api/podcasts/rss.xml` (`app/podcasts/page.tsx:56`, `components/podcast/EpisodeCard.tsx:91`, `app/admin/podcasts/page.tsx:106`), que depende do rewrite de `next.config.js:19-24` (default porta **3002**, divergente do 3001 do restante — ver §4).
- **Token:** access + refresh em **`localStorage`** (`lib/api.ts:11,29,37-38,56-64`; leitura em `hooks/useAuth.ts:27`). Qualquer XSS rouba os dois tokens; não há cookie `httpOnly`, nem middleware. Interceptor injeta `Bearer` (`lib/api.ts:9-17`) e faz refresh em 401 com retry único (`:25-46`), mas: sem fila — 401s concorrentes disparam refreshes paralelos; `error.config` pode ser `undefined` e `original._retry` lança; falha de refresh força `window.location.href='/admin/login'` mesmo fora do admin; logout não chama a API (não revoga refresh) (`hooks/useAuth.ts:44-48`).
- **Proteção de rota:** só no cliente. `AdminLayout.tsx:89-101` e `app/dj/page.tsx:20-22,33-39` redirecionam se não houver usuário após restaurar sessão via `GET /api/auth/me` (`hooks/useAuth.ts:32`). **Não há checagem de papel**: um DJ autenticado abre qualquer página admin por URL (a sidebar só esconde o link "DJs" para não-admin, `components/app-sidebar.tsx:109`; `app/admin/podcasts/page.tsx:36` é a única página que diferencia papel). A segurança real depende 100% do backend.
- **Formulários/validação:** validação é quase só HTML nativo (`required`, `type=email`) + mensagens do backend (`err.response.data.message`). Sem schema (zod/RHF ausentes), sem erro por campo, `aria-invalid`/`aria-describedby` inexistentes. Exceções positivas: slug com regex e feedback visual em `app/criar/page.tsx:28,91-95` (mas não é exigido no submit, `:30-34`); senha≠confirmação retorna **silenciosamente** (`:32`). `confirm()`/`prompt()` nativos em 7 lugares (djs, músicas, playlists, podcasts, programação, spots).
- **Loading/erro/vazio:** bons em músicas, playlists, djs, podcasts admin e spots (skeleton + alerta + vazio). Ausentes ou engolidos em dashboard, transmissão, programação admin, editor de playlist, `/dj` (erro) e páginas públicas server (erro = vazio, indistinguível de "sem conteúdo"). Nenhum toast; sucesso só em djs/podcasts/spots/configurações.
- **Busca do admin morta:** o campo "Buscar recursos..." (`AdminLayout.tsx:112-117`) guarda estado e não faz nada. Menu "Compartilhar"/"Remover" da sidebar (`components/nav-projects.tsx:71-79`) e "Nova estação" (`components/team-switcher.tsx:82-86`) sem ação; `TeamSwitcher` é decorativo (uma estação hardcoded, `app-sidebar.tsx:32-39`).

## 3. Player de áudio

Arquitetura: `hooks/usePlayer.ts` (Howler) + `hooks/useNowPlaying.ts` (SWR) + `components/player/{RadioPlayer,NowPlaying,VolumeControl}.tsx`; `/ouvir` reimplementa os controles com o mesmo hook.

- **Reprodução:** Howl com `html5: true` (streaming via `<audio>`), `src` único de `NEXT_PUBLIC_STREAM_URL` (`usePlayer.ts:5-7,26-30`). O `streamUrl` retornado pelo now-playing (`types/index.ts:16`) é ignorado. Sem HLS, sem fonte alternativa, sem qualidade adaptativa.
- **Player não é global:** `AppChrome.tsx:7,11-22` só monta `RadioPlayer` em rotas não-"bare" — na prática só `/podcasts` e `/programacao`. Na home e em `/ouvir` não há barra; `/ouvir` cria **outra instância** de `usePlayer`. Navegar (ex.: `/podcasts` → `/` ou → `/ouvir`) desmonta o componente, o cleanup faz `unload()` (`usePlayer.ts:78-82`) e **o áudio para**. Não há contexto/provider de player.
- **Corrida no primeiro play:** `play()` dispara `import('howler')` assíncrono e agenda `howlRef.current?.play()` com `setTimeout(300)` fixo (`usePlayer.ts:21,39-46`). Se o chunk demorar >300ms (rede móvel), nada toca e o estado fica `loading` para sempre. O `play()` fora da cadeia do gesto também arrisca bloqueio de autoplay no iOS Safari. Pior: `onload` marca `playing` (`:31`) mesmo sem reprodução ter começado, e `play()` em Howl existente marca `playing` otimisticamente (`:48-49`) — a UI pode mostrar "tocando" em silêncio. Sem handlers `onplay/onpause/onstop`, o estado nunca é reconciliado com o áudio real (ex.: interrupção do SO, fone desconectado).
- **Play duplicado:** clicar durante `loading` chama `play()` de novo (`toggle` só pausa se `playing`, `:57-60`); Howler cria uma segunda instância do mesmo stream (eco + banda dobrada). `pause()` sem id pausa todas, mas o estado continua inconsistente.
- **Pausa ≠ ao vivo:** pausar um stream html5 mantém o buffer; ao retomar, ouve-se áudio atrasado em relação ao ao vivo (não há `stop`/reload para voltar à borda ao vivo).
- **Reconexão/erro:** nenhuma. `onloaderror/onplayerror` só setam `error` (`:32-33`); queda de rede no meio do stream (stall) não é detectada (sem listeners de `waiting/stalled/online/offline`). No `RadioPlayer` o botão fica **`disabled` quando `isError`** (`RadioPlayer.tsx:35`) — sem caminho de retry sem recarregar a página; em `/ouvir` o toggle tenta o mesmo Howl quebrado, sem reinicializar.
- **Volume/mudo:** estado local 0–1, inicial 0.8 (`usePlayer.ts:14,62-75`), não persistido. `initHowl` tem deps `[]` e captura o volume inicial (`:29,37`): mudar o volume antes do primeiro play é ignorado pelo Howl criado depois. No mobile o controle some (`VolumeControl.tsx:18` `hidden sm:flex`) — sem mudo na barra. Slider Radix é acessível por teclado (`VolumeControl.tsx:28-35`).
- **Metadados:** SWR com polling de 15s, `revalidateOnFocus`, dedupe 10s (`useNowPlaying.ts:15-21`) — bom; instâncias múltiplas compartilham cache. Porém `fallbackData` "Carregando..." (`:22-30`) mascara erro: `isError` é exposto (`:36`) mas **nenhum consumidor o usa**; `/ouvir` mostra badge "AO VIVO · N ouvintes" sempre, mesmo com API fora ou `isLive=false` (`app/ouvir/page.tsx:31-34`), e progresso fictício de 35% quando `duration=0` (`:22`). `elapsed` não é interpolado entre polls: a barra de progresso pula a cada 15s (`:20-22,55-61`) — e barra de progresso/skip (desabilitados, `:64,68`) não fazem sentido para rádio ao vivo. Capa com `<img>` cru e `alt=""` (`:43`); na barra, `next/image` com `unoptimized` e fallback para `via.placeholder.com` (`NowPlaying.tsx:21-30`, `lib/utils.ts:48-51`).
- **Media Session / background / mobile:** **inexistente** — nenhum `navigator.mediaSession`, `MediaMetadata`, handler de play/pause de lock screen, `visibilitychange` ou Wake Lock no código. Em background o comportamento é o default do `<audio>` html5 (Android tende a manter; iOS/PWA é restritivo), sem metadados na tela de bloqueio nem controles de fone/Bluetooth. Autoplay: nenhum (correto), sempre por gesto — exceto o risco do `setTimeout` acima.
- **Podcast (`EpisodeCard.tsx:22-36`):** cada card cria seu próprio `new Audio()`; vários episódios + rádio tocam **simultaneamente**; sem cleanup no unmount (áudio continua após navegar/paginar), sem seek/progresso/velocidade, `a.play()` sem tratar rejeição, sem estado de erro/buffering. Botão sobre a capa é `opacity-0 group-hover:opacity-100` (`:54`) — invisível para toque e foco de teclado; há um segundo botão visível (`:74-76`).

## 4. Responsividade, acessibilidade, SEO, performance, ambiente

- **Responsividade:** uso consistente de breakpoints Tailwind e grids que colapsam; sidebar shadcn com modo mobile. Problemas: `p-8` fixo em praticamente todo o admin (aperto no mobile); grade de programação admin `grid-cols-8` sem `overflow-x-auto` (`app/admin/programacao/page.tsx:49-72`) — colunas espremidas/ilegíveis; login com `min-h-[720px]` (`app/admin/login/page.tsx:73-74`) estoura telas baixas; analytics sem breakpoint intermediário (`md:grid-cols-4` direto); home esconde a navegação no mobile sem menu hambúrguer (`app/page.tsx:42`, só resta "Entrar"); barra do player esconde volume e mensagem de erro no mobile (`RadioPlayer.tsx:49`, `VolumeControl.tsx:18`).
- **Acessibilidade:** pontos bons — `lang="pt-BR"` (`app/layout.tsx:23`), labels com `htmlFor` em login/criar, `aria-label` nos botões principais do player, foco visível do shadcn/Radix. Falhas: dezenas de botões só-ícone com `title` e sem `aria-label` (djs `:174-184`, podcasts admin `:196-201`, spots `:157-162`, editor de playlist `:64,89`, `/dj` `:75,87-92`); labels sem `htmlFor` em djs/podcasts/spots/identidade e nos selects de programação/novo; cards clicáveis não focáveis (planos em `app/criar/page.tsx:110-114`, dropzone em `app/admin/upload/page.tsx:66-71` sem teclado/`role`); compartilhar em `/ouvir` são botões "C/W/X" que todos copiam o link, sem `aria-label` (`:86-97`) e WhatsApp/X não compartilham de fato; favoritar morto (`:72`); `Navbar` sem `aria-expanded`/`aria-current` (`components/ui/Navbar.tsx:46-54`); gráficos SVG sem `role="img"`/descrição (`components/charts/AreaChart.tsx:17-38`); animações (eq, pulse) sem `prefers-reduced-motion` em `styles/globals.css`; textos de 10–11px recorrentes; sem skip-link.
- **SEO/metadata:** root com título template, descrição, OG e Twitter (`app/layout.tsx:6-19`), mas sem `metadataBase` (OG relativo `/images/og-cover.jpg` — arquivo **inexistente** em `public/`), `themeColor` dentro de `metadata` (Next 14 espera export `viewport`), sem canonical, `robots`/`sitemap` inexistentes. Só `/`, `/podcasts`, `/programacao` têm título próprio; `/ouvir`, `/criar`, `/entrar`, `/dj` e todo o admin (client) herdam o título genérico. Landing promete recursos/planos que o produto não entrega (ver mocks) — risco de propaganda enganosa, não só SEO.
- **PWA:** `next-pwa` gera SW em `public/` (`next.config.js:2-7`, sem `runtimeCaching` explícito — comportamento default opaco, risco de cache indevido de API/now-playing). `manifest.json` referencia 5 ícones e 1 screenshot que **não existem** (`public/` só tem `manifest.json`) → não instalável; `theme_color #e63946` diverge do layout `#5360F1`; `apple-touch-icon` também 404 (`app/layout.tsx:27`). Sem prompt de instalação nem fallback offline.
- **Performance/build:** Howler via import dinâmico (bom); `AuthProvider`+`AppChrome` client na raiz; admin inteiro client com sidebar+Radix (bundle pesado, sem code-splitting manual além das rotas); fontes via `@import` do Google Fonts (`styles/globals.css:1`) — render-blocking, sem `next/font`, quebra offline/PWA e vaza IP para o Google; imagens `unoptimized` + placeholder externo; listas admin sem paginação/virtualização (editor de playlist carrega biblioteca inteira); busca de músicas sem debounce. `images.remotePatterns` libera `https://**` (`next.config.js:11-14`) — otimizador como proxy aberto (mitigado pelo `unoptimized` atual, mas perigoso se removido).
- **Variáveis de ambiente:** `.env.example` documenta 5 variáveis, mas `NEXT_PUBLIC_SITE_NAME`/`NEXT_PUBLIC_SITE_URL` **não são lidas em lugar nenhum**. Defaults inconsistentes sem env: API 3001 (`lib/api.ts:4`, `app/podcasts/page.tsx:11`, `app/programacao/page.tsx:11`, `hooks/useNowPlaying.ts:6`) vs rewrite 3002 (`next.config.js:21`) vs `.env.example` 3002 — sem `.env`, dados e RSS apontam para portas diferentes. Tudo é `NEXT_PUBLIC_*` (embutido no build; trocar exige rebuild, inclusive o rewrite). Stream default `http://localhost:8000/...` (`usePlayer.ts:7`) — em produção HTTPS, esquecer a env = mixed content bloqueado.

## 5. TODOs, placeholders e código morto

- Nenhum `TODO/FIXME` literal; os placeholders são funcionais: analytics, assinatura, identidade, configurações (abas "Em breve", `app/admin/configuracoes/page.tsx:68-69`), dashboard (audiência/uptime/disco), home (card "agora tocando"), transmissão (status/botões), `/criar` inteiro, busca do admin, menus da sidebar, "Esqueci minha senha", favoritar/compartilhar de `/ouvir`.
- Código morto: `getAccessToken` (`lib/api.ts:66-67`), `AuthResponse` (`types/index.ts:78-82`), `DAY_NAMES` (`lib/utils.ts:30`), `Episode.isPublished` ausente do tipo → casts `(ep as any)` (`app/admin/podcasts/page.tsx:95,188,196`); 13 usos de `any` fora de `ui/`; `hooks/use-mobile.tsx` só usado pela sidebar shadcn. `types/index.ts` não cobre `isPublished`, forçando os casts.
- Divergência de planos/preços em três lugares: landing R$29,90/57,90 (`app/page.tsx:25-27`), `/criar` Grátis/R$49/R$129 (`app/criar/page.tsx:16-18`), assinatura US$9/29/99 (`app/admin/assinatura/page.tsx:8-11`).

## 6. Problemas priorizados

### P0 — quebra fluxo principal ou engana o usuário
- **FE-01 — Cadastro de rádio é fake.** `app/criar/page.tsx:30-34` só faz `router.push('/entrar')`; nenhum dado é enviado, senha divergente falha em silêncio, slug inválido passa. Impacto: funil de aquisição inteiro é uma ilusão; usuário "cria" e cai no login sem conta. Recomendação: integrar endpoint de registro/tenant ou retirar a página e os CTAs. Complexidade: **alta** (depende de backend multi-tenant).
- **FE-02 — Player morre na navegação e não é global.** `AppChrome.tsx:7,11-22` + instância separada em `/ouvir` + `unload()` no unmount (`usePlayer.ts:78-82`). Impacto: ouvir rádio enquanto navega — o caso de uso central — é impossível. Recomendação: `PlayerProvider` único na raiz, barra persistente em todas as rotas públicas. Complexidade: **média**.
- **FE-03 — Primeiro play pode nunca acontecer; erro sem retry.** Corrida `import()+setTimeout(300)` (`usePlayer.ts:21,39-46`), `onload` marcando `playing` (`:31`), botão desabilitado em erro (`RadioPlayer.tsx:35`), zero reconexão/stall. Impacto: em rede móvel o play falha silenciosamente e só recarregar resolve. Recomendação: criar Howl no gesto e tocar no `onload`/promise, máquina de estados reconciliada com eventos reais, retry com backoff e reinit em erro. Complexidade: **média**.

### P1 — segurança, dados falsos, fluxos que perdem dados
- **FE-04 — Tokens em `localStorage` + sem guard de papel/middleware.** `lib/api.ts:11,37-38`, `AdminLayout.tsx:89-101`, `app-sidebar.tsx:109`. Impacto: XSS = roubo de sessão completa (access+refresh); DJ acessa telas admin por URL. Recomendação: refresh em cookie `httpOnly` (backend), guard de papel no cliente como UX e autorização no servidor. Complexidade: **alta**.
- **FE-05 — Analytics, assinatura e identidade são mock apresentados como reais.** `app/admin/analytics/page.tsx:10-12,28-33`, `app/admin/assinatura/page.tsx:8-11,21-28`, `app/admin/identidade/page.tsx:24-31,65`, dashboard `app/admin/page.tsx:17,23,67-71,99-103`. Impacto: decisão de negócio sobre números inventados; cobrança/upgrade impossíveis. Recomendação: integrar ou rotular "demonstração"/remover do menu. Complexidade: **alta** (analytics/billing) / baixa (rotular).
- **FE-06 — Edições que o usuário acredita salvar são descartadas.** Nome da playlist (`playlists/[id]/page.tsx:76,94-95`), metadados pós-upload (`upload/page.tsx:44,101-110`), `playlistId`/`startDate` do programa (`programacao/novo/page.tsx:25-26,44-48`), configurações só locais (`configuracoes/page.tsx:20-28`), identidade sem salvar. Impacto: perda silenciosa de trabalho. Recomendação: persistir via API ou remover os campos. Complexidade: **média**.
- **FE-07 — Senha de stream em texto puro e status inventado.** `transmissao/page.tsx:40-48,56-61`, `djs/page.tsx:96-107` (contraste: `/dj` mascara, `:85`). Impacto: vazamento por shoulder-surfing/screenshot; "online" fixo mascara queda. Recomendação: mascarar com revelar/copiar, status vindo do now-playing/health. Complexidade: **baixa**.
- **FE-08 — Sem Media Session/background.** Ausência total no código (player §3). Impacto: sem controles de lock screen/fone, experiência mobile/PWA pobre — justamente onde rádio é ouvida. Recomendação: `MediaMetadata` com capa/título do now-playing + handlers play/pause. Complexidade: **baixa-média**.
- **FE-09 — Áudios simultâneos e vazamento no podcast.** `EpisodeCard.tsx:22-36` sem coordenação nem cleanup; soma-se à rádio da barra. Impacto: cacofonia e áudio fantasma após navegar. Recomendação: player de episódio único/coordenado com o player global, cleanup no unmount. Complexidade: **média**.

### P2 — qualidade, consistência, operação
- **FE-10 — Defaults de ambiente divergentes e envs mortas.** Portas 3001 vs 3002 (§4), `NEXT_PUBLIC_SITE_*` não lidas. Impacto: ambiente novo sobe quebrado de forma confusa (dados ok, RSS 404 ou vice-versa). Recomendação: fonte única de config com validação em build. Complexidade: **baixa**.
- **FE-11 — PWA quebrado.** Ícones/screenshot/OG/apple-touch inexistentes, `theme_color` divergente, SW sem `runtimeCaching` explícito. Impacto: não instalável, 404s, risco de cache de API. Recomendação: gerar assets, alinhar cores, configurar cache (nunca cachear now-playing/stream). Complexidade: **baixa-média**.
- **FE-12 — Uploads frágeis.** Timeout global de 30s (`lib/api.ts:5`) vs promessa de 500 MB (`upload/page.tsx:75`); sem validação de tamanho/tipo, sem progresso em podcasts/spots, sequencial sem cancelamento/retry. Complexidade: **média**.
- **FE-13 — Erros engolidos viram "vazio"/mock.** Dashboard, transmissão, `/dj`, páginas públicas server (§2). Impacto: impossível distinguir "sem dados" de "API fora". Recomendação: estado de erro com retry em todas as listas. Complexidade: **baixa-média**.
- **FE-14 — Refresh sem fila e logout sem revogação.** `lib/api.ts:25-46`, `useAuth.ts:44-48`. Complexidade: **média**.
- **FE-15 — "Editar" programa cria novo; DJ sem destino pós-login; `/dj` órfã.** `programacao/page.tsx:89`, `login/page.tsx:63`. Complexidade: **baixa-média**.

### P3 — polimento e dívida
- **FE-16 — Acessibilidade:** botões só-ícone sem `aria-label`, labels sem `htmlFor`, cards/dropzone não focáveis, `aria-expanded` ausente, gráficos sem descrição, sem `prefers-reduced-motion` (§4). Complexidade: **baixa** (em lote).
- **FE-17 — Responsividade:** grade admin de programação, `p-8` fixo, login 720px, home sem menu mobile (§4). Complexidade: **baixa**.
- **FE-18 — SEO/metadata:** sem `metadataBase`/canonical/robots/sitemap, títulos genéricos nas rotas client, OG 404 (§4). Complexidade: **baixa**.
- **FE-19 — Dívida de código:** `strict:false`, 13 `any`, `confirm/prompt`, código morto (§5), preços divergentes em 3 telas, busca do admin e menus mortos, fontes via `@import`, `remotePatterns https://**`. Complexidade: **baixa-média**.
- **FE-20 — Sem testes/lint/typecheck no pipeline.** `package.json` só tem dev/build/start. Impacto: regressões do player/auth só aparecem em produção. Complexidade: **média** (setup + primeiros testes de hooks).

## 7. Nota sugerida: **44/100**

Justificativa: a base é um CRUD admin majoritariamente real e coerente (músicas, playlists, programação, DJs, podcasts, spots com loading/erro/vazio razoáveis), páginas públicas server-side com ISR e um player que funciona no caminho feliz — isso sustenta a nota. O que derruba: o funil de cadastro é fake (FE-01), o player — coração do produto — não persiste entre páginas, tem corrida no play, não reconecta, não tem retry nem Media Session (FE-02/03/08), três áreas admin inteiras são mock sem aviso (FE-05), edições são descartadas em silêncio (FE-06), auth depende de tokens em `localStorage` sem guard de papel (FE-04) e o PWA anunciado não instala (FE-11). É um MVP demonstrável, não um produto vendável: corrigir FE-01 a FE-09 colocaria o frontend na faixa de 65–75.
