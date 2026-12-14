# Validação no AzuraCast real — roteiro passo a passo

Contratos conferidos no código-fonte oficial `AzuraCast/AzuraCast` (main,
2026-12-13) e nas docs em azuracast.com. O que já foi validado nesta VM com
mock fiel ao contrato está em `tmg-radio-api/test/azuracast-integration.spec.ts`
(38 testes API verdes). O que **só** o servidor real prova está neste roteiro.

## Pré-requisitos

- [ ] Stack no ar (`docker compose up --build`), AzuraCast acessível, estação
      criada com AutoDJ ligado e pelo menos uma playlist de rotação com músicas.
- [ ] API key do AzuraCast com permissões de estação **Media** e **Reports**
      (My Account → API Keys), configurada em `AZURACAST_API_KEY`;
      `AZURACAST_URL` e `AZURACAST_STATION_ID` corretos.
- [ ] Fuso da estação = `America/Sao_Paulo` (grade usa o fuso da estação).
- [ ] `NEXT_PUBLIC_STREAM_URL` = `listen_url` da estação
      (ex.: `https://stream.seudominio/listen/<shortcode>/radio.mp3`).

## 1. Spots no ar

1. No painel TMG, cadastre um spot curto (5–10s) com intervalo de **5 min**
   (mínimo do formulário) e deixe ativo.
2. Dispare o sync: `POST /api/sync/run` (admin) ou aguarde o cron de 5 min.
3. No AzuraCast → Playlists, confira **"TMG Spots (sincronizado)"**:
   tipo *Once per x Minutes*, 5 minutos, *Hide Metadata (Jingle Mode)* ligado,
   requests/on-demand desligados, spot dentro da playlist.
4. Ouça o stream: o spot deve entrar na **próxima troca de música** após
   ~5 min (não interrompe a música; horários são aproximados pela fila do
   AutoDJ). Durante o spot, o player continua mostrando a música anterior
   (jingle mode) e o spot não aparece no histórico público.
5. Desative o spot no painel, rode o sync: playlist fica **desabilitada** e o
   arquivo sai dela. Reative: volta, sem duplicar playlist.
6. Troque o intervalo para 15 min, sync: `play_per_minutes` atualiza na
   mesma playlist (sem criar outra).

## 2. Grade de programação

1. Crie um programa recorrente hoje, daqui a ~10 min, vinculado a uma
   playlist com músicas; outro programa no mesmo horário/dia vinculado à
   **mesma** playlist (testa agrupamento).
2. Sync → no AzuraCast, a playlist tem **dois** schedule items com dias/horas
   certos (domingo = 7). No horário, ela tem prioridade sobre a rotação geral.
3. Programa sem playlist vinculada: cria "TMG Grade: <título>" vazia + aviso
   no status do sync — vincule conteúdo ou o horário fica com a rotação/DJ.
4. Remova/desative o programa, sync: playlist "TMG Grade:" fica desabilitada
   e sem schedule; playlist vinculada perde o agendamento sincronizado.

## 3. Transmissão e player

1. Abra o site, dê play: áudio do AutoDJ, título/artista do now-playing,
   ouvintes atualizando (~15s).
2. Navegue entre páginas: áudio **não para** (player global).
3. Pause e retome: volta ao **ao vivo** (sem buffer atrasado).
4. DJ ao vivo: conecte um streamer (usuário criado pelo painel) via
   BUTT/Mixxx nas portas de DJ; now-playing mostra `is_live` e o nome;
   desconecte e confirme o retorno automático ao AutoDJ.
5. Celular: play, bloqueie a tela — Media Session mostra título e controles.

## 4. Queda e recuperação

1. **AzuraCast fora**: `docker compose stop azuracast` (ou o serviço dele).
   - Player: entra em reconexão com backoff e retry visível; site não quebra.
   - `POST /api/sync/run` falha após 3 tentativas; `GET /api/sync/status`
     mostra `lastError` preenchido.
2. Suba o AzuraCast de novo:
   - Player reconecta sozinho (até 10 tentativas) ou pelo botão de retry.
   - Próximo sync (cron ≤5 min ou manual) limpa `lastError`, atualiza
     `lastSuccessAt` e **não duplica** playlists.
3. **API fora**: pare a API com o player tocando — o áudio (stream direto do
   AzuraCast) continua; now-playing congela e volta ao religar a API.
4. **Rede do ouvinte**: modo avião 1 min com player tocando → reconecta ao
   voltar (evento `online` + watchdog de stall).

## 5. Upload e biblioteca

1. Upload de música e de spot pelo painel: arquivo aparece no AzuraCast
   (Media → Music Files) com título/artista; música entra na playlist ao
   ser adicionada no painel e sai ao ser removida.
2. Arquivo inválido (renomear .txt para .mp3): rejeitado pela validação de
   conteúdo, nada chega ao AzuraCast.

## Critério de aceite

Spots tocando no intervalo, grade respeitada, DJ ao vivo entrando/saindo,
player sobrevivendo a queda do AzuraCast e da rede, sync sem duplicar e com
status honesto. Registre versão do AzuraCast testada aqui: `__________`
(contratos podem mudar entre versões rolling/estável).
