/**
 * Integração com mock FIEL à API oficial do AzuraCast (contratos conferidos
 * no código-fonte AzuraCast/AzuraCast main e docs oficiais):
 * - type ∈ {default, once_per_x_songs, once_per_x_minutes, once_per_hour, custom}
 *   (não existe "jingle"; vinheta = is_jingle + cadência)
 * - POST /playlists retorna o objeto; PUT /playlist/{id} retorna só Status
 * - schedule_items: start/end HHMM int, days ISO 1=seg..7=dom, datas null,
 *   substituição total
 * - POST /files é JSON {path, file: base64} (multipart é /files/upload)
 * - PUT /file/{id} {playlists:[ids]} substitui; GET devolve objetos {id,...}
 * - GET /nowplaying/{id} com station.listen_url, live, listeners, song_history
 * O mock REJEITA payload fora do contrato (400), como o servidor real faria
 * com enum inválido — é isso que valida a correção dos spots.
 */
import * as http from 'http';
import { AddressInfo } from 'net';
import { AzuraCastService } from '../src/azuracast/azuracast.service';
import { SyncService, SPOTS_PLAYLIST_NAME } from '../src/sync/sync.service';

const VALID_TYPES = ['default', 'once_per_x_songs', 'once_per_x_minutes', 'once_per_hour', 'custom'];

interface MockState {
  playlists: any[];
  files: Map<number, any>;
  nextPlaylistId: number;
  nextFileId: number;
  failNext: number; // próximas N requisições retornam 500
  hangNext: number; // próximas N requisições travam (timeout do cliente)
  failFilePut: number;
  requests: { method: string; url: string; body: any }[];
}

function makeMockAzuraCast() {
  const state: MockState = {
    playlists: [], files: new Map(), nextPlaylistId: 100, nextFileId: 1000,
    failNext: 0, hangNext: 0, failFilePut: 0, requests: [],
  };
  const server = http.createServer((req, res) => {
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => {
      const url = req.url || '';
      let body: any = null;
      try { body = raw ? JSON.parse(raw) : null; } catch { body = raw; }
      state.requests.push({ method: req.method!, url, body });
      const json = (code: number, obj: any) => {
        res.writeHead(code, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(obj));
      };
      if (req.headers['x-api-key'] !== 'test-key') return json(403, { message: 'API key required' });
      if (state.hangNext > 0) { state.hangNext--; return; } // nunca responde
      if (state.failNext > 0) { state.failNext--; return json(500, { message: 'boom' }); }

      const validatePlaylist = (b: any): string | null => {
        if (!b?.name) return 'name required';
        if (b.type !== undefined && !VALID_TYPES.includes(b.type)) return `invalid type ${b.type}`;
        if (b.type === 'once_per_x_minutes' && !(b.play_per_minutes >= 1)) return 'play_per_minutes >= 1';
        for (const item of b.schedule_items || []) {
          if (!Number.isInteger(item.start_time) || !Number.isInteger(item.end_time)) return 'schedule times must be HHMM int';
          if (!('start_date' in item) || !('end_date' in item)) return 'schedule dates required (null ok)';
          if ((item.days || []).some((d: number) => d < 1 || d > 7)) return 'days ISO 1-7';
        }
        return null;
      };

      if (req.method === 'GET' && url === '/api/station/1/playlists') return json(200, state.playlists);
      if (req.method === 'POST' && url === '/api/station/1/playlists') {
        const err = validatePlaylist(body);
        if (err) return json(400, { message: err });
        const pl = { id: state.nextPlaylistId++, schedule_items: [], ...body };
        state.playlists.push(pl);
        return json(200, pl);
      }
      const plPut = url.match(/^\/api\/station\/1\/playlist\/(\d+)$/);
      if (req.method === 'PUT' && plPut) {
        const pl = state.playlists.find((p) => p.id === Number(plPut[1]));
        if (!pl) return json(404, { message: 'not found' });
        const err = validatePlaylist({ ...pl, ...body });
        if (err) return json(400, { message: err });
        Object.assign(pl, body); // schedule_items: substituição total
        return json(200, { success: true, message: 'Record updated successfully', formatted_message: 'ok' });
      }
      if (req.method === 'POST' && url === '/api/station/1/files') {
        if (!body?.path || typeof body?.file !== 'string') {
          return json(400, { message: 'path and base64 file required (JSON, not multipart)' });
        }
        const id = state.nextFileId++;
        const file = { id, unique_id: `u${id}`, path: body.path, playlists: [], title: '', artist: '' };
        state.files.set(id, file);
        return json(200, file);
      }
      const fileMatch = url.match(/^\/api\/station\/1\/file\/(\d+)$/);
      if (fileMatch && req.method === 'GET') {
        const f = state.files.get(Number(fileMatch[1]));
        if (!f) return json(404, { message: 'not found' });
        // leitura: playlists como objetos
        return json(200, { ...f, playlists: f.playlists.map((id: number) => ({ id, name: `pl${id}` })) });
      }
      if (fileMatch && req.method === 'PUT') {
        if (state.failFilePut > 0) { state.failFilePut--; return json(500, { message: 'file put boom' }); }
        const f = state.files.get(Number(fileMatch[1]));
        if (!f) return json(404, { message: 'not found' });
        if (Array.isArray(body?.playlists)) {
          if (body.playlists.some((x: any) => typeof x !== 'number')) return json(400, { message: 'playlists must be ids' });
          f.playlists = [...body.playlists];
        }
        if (body?.title !== undefined) f.title = body.title;
        if (body?.artist !== undefined) f.artist = body.artist;
        return json(200, { success: true, message: 'ok', formatted_message: 'ok' });
      }
      if (req.method === 'GET' && url === '/api/nowplaying/1') {
        return json(200, {
          station: { id: 1, name: 'TMG', shortcode: 'tmg', listen_url: 'http://stream.test/listen/tmg/radio.mp3', timezone: 'America/Sao_Paulo' },
          listeners: { total: 7, unique: 5, current: 7 },
          live: { is_live: true, streamer_name: 'DJ Teste' },
          now_playing: { elapsed: 30, duration: 200, playlist: 'Geral', song: { title: 'Música', artist: 'Artista', album: 'Álbum', art: 'http://x/art.jpg' } },
          song_history: [{ song: { title: 'Anterior', artist: 'A' } }, { song: { title: 'Mais antiga', artist: 'B' } }],
          is_online: true,
        });
      }
      return json(404, { message: `unmocked ${req.method} ${url}` });
    });
  });
  return { server, state };
}

describe('Integração AzuraCast (mock fiel ao contrato oficial)', () => {
  let server: http.Server;
  let state: MockState;
  let az: AzuraCastService;
  let base: string;

  const prismaState: any = {
    spots: [] as any[], programs: [] as any[], panelPlaylists: [] as any[],
    sync: null as any,
  };
  const prisma: any = {
    spot: {
      findMany: jest.fn(async (args?: any) => {
        if (args?.select) return prismaState.spots.map((s) => ({ azuracastFileId: s.azuracastFileId }));
        return prismaState.spots.filter((s) => s.isActive);
      }),
    },
    schedule: { findMany: jest.fn(async () => prismaState.programs) },
    playlist: { findMany: jest.fn(async () => prismaState.panelPlaylists) },
    syncState: {
      upsert: jest.fn(async ({ create, update }: any) => {
        prismaState.sync = { ...(prismaState.sync || create), ...update };
        return prismaState.sync;
      }),
      findUnique: jest.fn(async () => prismaState.sync),
    },
  };

  function makeSync() {
    const sync = new SyncService(prisma, az);
    sync.retryBaseMs = 1;
    return sync;
  }

  beforeAll(async () => {
    const mock = makeMockAzuraCast();
    server = mock.server; state = mock.state;
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const config: any = {
      get: (k: string, d?: any) =>
        ({ AZURACAST_URL: base, AZURACAST_API_KEY: 'test-key', AZURACAST_STATION_ID: '1' } as any)[k] ?? d,
    };
    az = new AzuraCastService(config);
  });
  afterAll(async () => { await new Promise((r) => server.close(r)); });
  beforeEach(() => {
    state.playlists = []; state.files.clear(); state.requests = [];
    state.failNext = 0; state.hangNext = 0; state.failFilePut = 0;
    prismaState.spots = []; prismaState.programs = []; prismaState.panelPlaylists = []; prismaState.sync = null;
  });

  it('upload usa JSON base64 e devolve id; metadados e associação funcionam', async () => {
    const file = await az.uploadFile(Buffer.from('fake-mp3'), 'spot-loja.mp3');
    expect(file.id).toBeGreaterThan(0);
    const uploadReq = state.requests.find((r) => r.url === '/api/station/1/files');
    expect(uploadReq!.body.path).toBe('spot-loja.mp3');
    expect(Buffer.from(uploadReq!.body.file, 'base64').toString()).toBe('fake-mp3');
    await az.updateFileMeta(file.id, { title: 'Spot Loja', artist: 'Loja' });
    const pl = await az.createPlaylist('Geral', 'default', 3);
    await az.addFileToPlaylist(pl.id, file.id);
    await az.addFileToPlaylist(pl.id, file.id); // idempotente, sem duplicar
    expect(state.files.get(file.id).playlists).toEqual([pl.id]);
    await az.removeFileFromPlaylist(pl.id, file.id);
    expect(state.files.get(file.id).playlists).toEqual([]);
  });

  it('sync de spots cria playlist once_per_x_minutes + is_jingle e associa só ativos', async () => {
    const f1 = await az.uploadFile(Buffer.from('a'), 'spot1.mp3');
    const f2 = await az.uploadFile(Buffer.from('b'), 'spot2.mp3');
    prismaState.spots = [
      { azuracastFileId: f1.id, intervalMinutes: 20, isActive: true },
      { azuracastFileId: f2.id, intervalMinutes: 10, isActive: false },
    ];
    const result = await makeSync().syncSpots();
    const pl = state.playlists.find((p) => p.name === SPOTS_PLAYLIST_NAME);
    expect(pl).toMatchObject({
      type: 'once_per_x_minutes', is_jingle: true, is_enabled: true,
      play_per_minutes: 20, include_in_requests: false, source: 'songs',
    });
    expect(result.playlistId).toBe(pl.id);
    expect(state.files.get(f1.id).playlists).toContain(pl.id);
    expect(state.files.get(f2.id).playlists).not.toContain(pl.id);
  });

  it('re-sync é idempotente: atualiza intervalo, não duplica playlist, desativa sem spots', async () => {
    const f1 = await az.uploadFile(Buffer.from('a'), 'spot1.mp3');
    prismaState.spots = [{ azuracastFileId: f1.id, intervalMinutes: 30, isActive: true }];
    const sync = makeSync();
    await sync.syncSpots();
    prismaState.spots[0].intervalMinutes = 15;
    await sync.syncSpots();
    const matches = state.playlists.filter((p) => p.name === SPOTS_PLAYLIST_NAME);
    expect(matches).toHaveLength(1);
    expect(matches[0].play_per_minutes).toBe(15);
    prismaState.spots[0].isActive = false;
    await sync.syncSpots();
    expect(matches[0].is_enabled).toBe(false);
    expect(state.files.get(f1.id).playlists).not.toContain(matches[0].id);
  });

  it('grade: agrupa programas da mesma playlist e limpa grade obsoleta', async () => {
    const linked = await az.createPlaylist('Tarde Mix', 'default', 3);
    prismaState.panelPlaylists = [{ name: 'Tarde Mix', azuracastId: linked.id }];
    prismaState.programs = [
      { title: 'A', dayOfWeek: 1, startTime: '08:00', endTime: '10:00', playlist: { name: 'Tarde Mix', azuracastId: linked.id } },
      { title: 'B', dayOfWeek: 0, startTime: '14:00', endTime: '16:00', playlist: { name: 'Tarde Mix', azuracastId: linked.id } },
      { title: 'Madrugada', dayOfWeek: 6, startTime: '23:00', endTime: '01:00', playlist: null },
    ];
    const sync = makeSync();
    const result = await sync.syncSchedule();
    expect(result.programs).toBe(3);
    const remote = state.playlists.find((p) => p.id === linked.id);
    expect(remote.schedule_items).toEqual([
      { start_time: 800, end_time: 1000, start_date: null, end_date: null, days: [1], loop_once: false },
      { start_time: 1400, end_time: 1600, start_date: null, end_date: null, days: [7], loop_once: false },
    ]);
    const grade = state.playlists.find((p) => p.name === 'TMG Grade: Madrugada');
    expect(grade.schedule_items[0]).toMatchObject({ start_time: 2300, end_time: 100, days: [6] });
    // programa removido -> playlist de grade desativada e sem schedule
    prismaState.programs = prismaState.programs.slice(0, 2);
    await sync.syncSchedule();
    expect(grade.is_enabled).toBe(false);
    expect(grade.schedule_items).toEqual([]);
  });

  it('nowplaying e histórico público no formato oficial', async () => {
    const np = await az.getNowPlaying();
    expect(np).toMatchObject({ isLive: true, streamerName: 'DJ Teste', listeners: 7 });
    expect(np.song.title).toBe('Música');
    expect(np.streamUrl).toContain('/listen/tmg/radio.mp3');
    const history = await az.getSongHistory(1);
    expect(history).toHaveLength(1);
    expect(history[0].song.title).toBe('Anterior');
  });

  it('falha 500 transitória: retry recupera e status registra sucesso', async () => {
    const f1 = await az.uploadFile(Buffer.from('a'), 'spot1.mp3');
    prismaState.spots = [{ azuracastFileId: f1.id, intervalMinutes: 30, isActive: true }];
    state.failNext = 2; // duas tentativas falham, terceira passa
    const result = await makeSync().syncAll();
    expect(result.spots.activeSpots).toBe(1);
    expect(prismaState.sync.lastError).toBeNull();
    expect(prismaState.sync.lastSuccessAt).toBeTruthy();
    expect(state.playlists.filter((p) => p.name === SPOTS_PLAYLIST_NAME)).toHaveLength(1);
  });

  it('falha parcial (PUT de arquivo) não duplica playlist ao recuperar', async () => {
    const f1 = await az.uploadFile(Buffer.from('a'), 'spot1.mp3');
    prismaState.spots = [{ azuracastFileId: f1.id, intervalMinutes: 30, isActive: true }];
    state.failFilePut = 1; // playlist criada, associação falha -> retry
    await makeSync().syncAll();
    expect(state.playlists.filter((p) => p.name === SPOTS_PLAYLIST_NAME)).toHaveLength(1);
    const pl = state.playlists[0];
    expect(state.files.get(f1.id).playlists).toContain(pl.id);
  });

  it('AzuraCast fora do ar: sync falha, status guarda erro, depois recupera', async () => {
    const f1 = await az.uploadFile(Buffer.from('a'), 'spot1.mp3');
    prismaState.spots = [{ azuracastFileId: f1.id, intervalMinutes: 30, isActive: true }];
    state.failNext = 99;
    await expect(makeSync().syncAll()).rejects.toThrow();
    expect(prismaState.sync.lastError).toBeTruthy();
    state.failNext = 0;
    await makeSync().syncAll();
    expect(prismaState.sync.lastError).toBeNull();
    expect(state.playlists.filter((p) => p.name === SPOTS_PLAYLIST_NAME)).toHaveLength(1);
  });

  it('timeout do AzuraCast vira erro tratável (não trava o sync)', async () => {
    const config: any = {
      get: (k: string, d?: any) =>
        ({ AZURACAST_URL: base, AZURACAST_API_KEY: 'test-key', AZURACAST_STATION_ID: '1', AZURACAST_TIMEOUT_MS: '200' } as any)[k] ?? d,
    };
    const fastAz = new AzuraCastService(config);
    state.hangNext = 1;
    await expect(fastAz.listPlaylists()).rejects.toThrow();
    // próxima chamada normal funciona (recuperação)
    await expect(fastAz.listPlaylists()).resolves.toEqual([]);
  });

  it('stream local chunked: queda no meio e reconexão entregam áudio de novo', async () => {
    let connections = 0;
    const stream = http.createServer((req, res) => {
      connections++;
      res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'Transfer-Encoding': 'chunked' });
      res.write(Buffer.alloc(4096, 1));
      if (connections === 1) { res.destroy(); return; } // queda abrupta
      res.write(Buffer.alloc(4096, 2));
      res.end();
    });
    await new Promise<void>((r) => stream.listen(0, '127.0.0.1', r));
    const port = (stream.address() as AddressInfo).port;
    const fetchBytes = () => new Promise<number>((resolve) => {
      http.get(`http://127.0.0.1:${port}/listen/tmg/radio.mp3`, (res) => {
        let n = 0;
        res.on('data', (c) => (n += c.length));
        res.on('end', () => resolve(n));
        res.on('error', () => resolve(n));
      }).on('error', () => resolve(0));
    });
    const first = await fetchBytes();
    const second = await fetchBytes(); // reconexão (player faz isso com backoff)
    expect(second).toBe(8192);
    expect(connections).toBe(2);
    expect(first).toBeLessThanOrEqual(4096);
    await new Promise((r) => stream.close(r));
  });
});
