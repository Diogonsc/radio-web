import { PodcastsService } from '../src/podcasts/podcasts.service';
import { SyncService, SPOTS_PLAYLIST_NAME } from '../src/sync/sync.service';

describe('PodcastsService — episódio não publicado', () => {
  const prisma: any = {
    episode: {
      findFirst: jest.fn(async ({ where }: any) => (where.isPublished ? null : { id: 'e1' })),
      findMany: jest.fn(async () => []),
    },
  };
  const config: any = { get: (k: string, d?: any) => d };
  const service = new PodcastsService(prisma, config);

  it('findOne público retorna 404 para rascunho', async () => {
    await expect(service.findOne('rascunho')).rejects.toThrow('não encontrado');
  });
  it('áudio por filename com traversal é rejeitado', async () => {
    await expect(service.streamAudioByFilename('../../etc/passwd', {}, {})).rejects.toThrow('não encontrado');
  });
  it('áudio de episódio não publicado é 404', async () => {
    await expect(service.streamAudioByFilename('episode_x.mp3', {}, {})).rejects.toThrow('não encontrado');
  });
});

describe('SyncService — spots e grade (mock AzuraCast)', () => {
  function makeSync() {
    const prisma: any = {
      spot: {
        findMany: jest.fn(async (args?: any) => {
          if (args?.select) return [{ azuracastFileId: 10 }, { azuracastFileId: 11 }];
          return [{ azuracastFileId: 10, intervalMinutes: 15, isActive: true }];
        }),
      },
      schedule: {
        findMany: jest.fn(async () => [
          { title: 'Morning', dayOfWeek: 1, startTime: '08:00', endTime: '10:00', playlist: null },
          { title: 'Tarde', dayOfWeek: 0, startTime: '14:00', endTime: '16:00', playlist: { name: 'Tarde Mix', azuracastId: 99 } },
        ]),
      },
      playlist: { findMany: jest.fn(async () => []) },
      syncState: { upsert: jest.fn(async () => ({})), findUnique: jest.fn(async () => null) },
    };
    const azuracast: any = {
      listPlaylists: jest.fn(async () => []),
      upsertPlaylist: jest.fn(async (payload: any, id?: number) => ({ id: id || 555, ...payload })),
      getFile: jest.fn(async (id: number) => ({ id, playlists: [] })),
      setFilePlaylists: jest.fn(async () => undefined),
    };
    return { sync: new SyncService(prisma, azuracast), azuracast, prisma };
  }

  it('cria playlist jingle com menor intervalo e associa só spots ativos', async () => {
    const { sync, azuracast } = makeSync();
    const result = await sync.syncSpots();
    expect(result).toEqual({ activeSpots: 1, intervalMinutes: 15, playlistId: 555 });
    expect(azuracast.upsertPlaylist).toHaveBeenCalledWith(
      expect.objectContaining({ name: SPOTS_PLAYLIST_NAME, type: 'once_per_x_minutes', is_jingle: true, play_per_minutes: 15, is_enabled: true, include_in_requests: false }),
      undefined,
    );
    expect(azuracast.setFilePlaylists).toHaveBeenCalledWith(10, [555]);
    expect(azuracast.setFilePlaylists).not.toHaveBeenCalledWith(11, expect.anything());
  });

  it('agenda grade com dias/horários convertidos e avisa programa sem playlist', async () => {
    const { sync, azuracast } = makeSync();
    const result = await sync.syncSchedule();
    expect(result.programs).toBe(2);
    expect(result.warnings).toHaveLength(1);
    expect(azuracast.upsertPlaylist).toHaveBeenCalledWith(
      expect.objectContaining({ schedule_items: [{ start_time: 800, end_time: 1000, start_date: null, end_date: null, days: [1], loop_once: false }] }),
      undefined,
    );
    expect(azuracast.upsertPlaylist).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Tarde Mix', schedule_items: [{ start_time: 1400, end_time: 1600, start_date: null, end_date: null, days: [7], loop_once: false }] }),
      99,
    );
  });

  it('syncAll registra sucesso no SyncState', async () => {
    const { sync, prisma } = makeSync();
    await sync.syncAll();
    expect(prisma.syncState.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ update: expect.objectContaining({ lastError: null }) }),
    );
  });
});
