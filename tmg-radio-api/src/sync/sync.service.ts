import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma.service';
import { AzuraCastService } from '../azuracast/azuracast.service';

export const SPOTS_PLAYLIST_NAME = 'TMG Spots (sincronizado)';
const STATE_ID = 'azuracast-sync';

/** JS dayOfWeek (0=domingo) -> AzuraCast days (1=segunda ... 7=domingo). */
export function toAzuraCastDay(dayOfWeek: number): number {
  return dayOfWeek === 0 ? 7 : dayOfWeek;
}

/** "HH:MM" -> inteiro HHMM usado pelo AzuraCast (ex.: "09:30" -> 930). */
export function toAzuraCastTime(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 100 + (m || 0);
}

@Injectable()
export class SyncService {
  private readonly logger = new Logger(SyncService.name);
  private running = false;
  /** Base do backoff entre tentativas (testes reduzem para ~0). */
  retryBaseMs = 2000;

  constructor(
    private readonly prisma: PrismaService,
    private readonly azuracast: AzuraCastService,
  ) {}

  @Cron('*/5 * * * *')
  async scheduledSync() {
    await this.syncAll().catch((err) => this.logger.error(`Sync agendado falhou: ${err.message}`));
  }

  /** Dispara sincronização sem bloquear a requisição (após mutações no painel). */
  triggerAsync() {
    setImmediate(() => {
      this.syncAll().catch((err) => this.logger.error(`Sync pós-mutação falhou: ${err.message}`));
    });
  }

  async getStatus() {
    const state = await this.prisma.syncState.findUnique({ where: { id: STATE_ID } });
    return state || { id: STATE_ID, lastRunAt: null, lastSuccessAt: null, lastError: null, details: null };
  }

  async syncAll(): Promise<{ spots: any; schedule: any }> {
    if (this.running) return { spots: 'já em execução', schedule: 'já em execução' };
    this.running = true;
    const startedAt = new Date();
    try {
      const result = await this.withRetry(async () => {
        const spots = await this.syncSpots();
        const schedule = await this.syncSchedule();
        return { spots, schedule };
      });
      await this.prisma.syncState.upsert({
        where: { id: STATE_ID },
        create: { id: STATE_ID, lastRunAt: startedAt, lastSuccessAt: new Date(), lastError: null, details: result as any },
        update: { lastRunAt: startedAt, lastSuccessAt: new Date(), lastError: null, details: result as any },
      });
      this.logger.log(`Sincronização concluída: ${JSON.stringify(result)}`);
      return result;
    } catch (err: any) {
      await this.prisma.syncState.upsert({
        where: { id: STATE_ID },
        create: { id: STATE_ID, lastRunAt: startedAt, lastError: String(err.message || err) },
        update: { lastRunAt: startedAt, lastError: String(err.message || err) },
      }).catch(() => undefined);
      throw err;
    } finally {
      this.running = false;
    }
  }

  private async withRetry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
    let lastError: any;
    for (let attempt = 1; attempt <= attempts; attempt++) {
      try {
        return await fn();
      } catch (err: any) {
        lastError = err;
        this.logger.warn(`Tentativa ${attempt}/${attempts} de sync falhou: ${err.message}`);
        if (attempt < attempts) await new Promise((r) => setTimeout(r, attempt * this.retryBaseMs));
      }
    }
    throw lastError;
  }

  /** Spots ativos viram uma playlist jingle do AzuraCast, tocando no menor intervalo configurado. */
  async syncSpots() {
    const now = new Date();
    const active = await this.prisma.spot.findMany({
      where: {
        isActive: true,
        AND: [
          { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
          { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
        ],
      },
    });
    const all = await this.prisma.spot.findMany({ select: { azuracastFileId: true } });

    const playlists = await this.azuracast.listPlaylists();
    const existing = playlists.find((p: any) => p.name === SPOTS_PLAYLIST_NAME);
    const interval = active.length ? Math.min(...active.map((s: any) => s.intervalMinutes || 30)) : 30;

    const playlist = await this.azuracast.upsertPlaylist(
      {
        // Contrato oficial: não existe type "jingle". Vinheta/spot =
        // type once_per_x_minutes + is_jingle (só oculta metadados).
        name: SPOTS_PLAYLIST_NAME,
        source: 'songs',
        type: 'once_per_x_minutes',
        order: 'shuffle',
        is_enabled: active.length > 0,
        is_jingle: true,
        play_per_minutes: Math.max(1, interval),
        include_in_requests: false,
        include_in_on_demand: false,
        avoid_duplicates: false,
        backend_options: [],
        weight: 1,
      },
      existing?.id,
    );
    const playlistId = playlist.id || existing?.id;

    const activeFileIds = new Set(active.map((s: any) => s.azuracastFileId));
    for (const spot of all) {
      const file = await this.azuracast.getFile(spot.azuracastFileId).catch(() => null);
      if (!file) continue;
      const current: number[] = (file.playlists || []).map((p: any) => (typeof p === 'object' ? p.id : p));
      const shouldBeIn = activeFileIds.has(spot.azuracastFileId);
      const isIn = current.includes(playlistId);
      if (shouldBeIn && !isIn) await this.azuracast.setFilePlaylists(spot.azuracastFileId, [...current, playlistId]);
      if (!shouldBeIn && isIn) await this.azuracast.setFilePlaylists(spot.azuracastFileId, current.filter((id) => id !== playlistId));
    }
    return { activeSpots: active.length, intervalMinutes: interval, playlistId };
  }

  /**
   * Grade: cada programa recorrente ativo vira/atualiza uma playlist agendada
   * no AzuraCast. Se o programa aponta para uma playlist do painel, o
   * agendamento é aplicado nela (conteúdo real). Sem playlist vinculada,
   * cria playlist agendada vazia e sinaliza no status — o admin precisa
   * vincular conteúdo ou o horário fica com a automação geral/DJ ao vivo.
   */
  async syncSchedule() {
    const programs = await this.prisma.schedule.findMany({
      where: { isActive: true, isRecurring: true },
      include: { playlist: true },
    });
    const playlists = await this.azuracast.listPlaylists();
    const warnings: string[] = [];

    // Agrupa por playlist de destino: schedule_items é substituição total,
    // então vários programas na mesma playlist precisam ir numa lista só
    // (antes, cada programa apagava o agendamento do anterior).
    type Target = { name: string; existingId?: number; items: any[]; linked: boolean };
    const targets = new Map<string, Target>();
    for (const program of programs as any[]) {
      const item = {
        start_time: toAzuraCastTime(program.startTime),
        end_time: toAzuraCastTime(program.endTime),
        start_date: null,
        end_date: null,
        days: [toAzuraCastDay(program.dayOfWeek)],
        loop_once: false,
      };
      if (program.playlist) {
        const key = `linked:${program.playlist.azuracastId}`;
        const t = targets.get(key) || { name: program.playlist.name, existingId: program.playlist.azuracastId, items: [], linked: true };
        t.items.push(item);
        targets.set(key, t);
      } else {
        const name = `TMG Grade: ${program.title}`;
        const existing = playlists.find((pl: any) => pl.name === name);
        const t = targets.get(name) || { name, existingId: existing?.id, items: [], linked: false };
        t.items.push(item);
        targets.set(name, t);
        warnings.push(`Programa "${program.title}" sem playlist vinculada: playlist agendada criada vazia, vincule conteúdo no painel.`);
      }
    }

    for (const target of targets.values()) {
      await this.azuracast.upsertPlaylist(
        target.linked
          ? { name: target.name, is_enabled: true, schedule_items: target.items }
          : { name: target.name, source: 'songs', type: 'default', is_enabled: true, schedule_items: target.items },
        target.existingId,
      );
    }

    // Recuperação/limpeza: playlists de grade de programas removidos ou
    // desativados não podem continuar tocando com agendamento velho.
    const activeNames = new Set([...targets.values()].map((t) => t.name));
    let cleaned = 0;
    for (const pl of playlists as any[]) {
      if (typeof pl.name === 'string' && pl.name.startsWith('TMG Grade: ') && !activeNames.has(pl.name) && pl.is_enabled) {
        await this.azuracast.upsertPlaylist(
          { name: pl.name, is_enabled: false, schedule_items: [] },
          pl.id,
        );
        cleaned++;
      }
    }
    // Playlists do painel sem programa ativo: limpa agendamento sincronizado.
    const linkedIds = new Set([...targets.values()].filter((t) => t.linked).map((t) => t.existingId));
    const panelPlaylists = await this.prisma.playlist.findMany({ select: { name: true, azuracastId: true } }).catch(() => []);
    for (const pp of panelPlaylists as any[]) {
      if (linkedIds.has(pp.azuracastId)) continue;
      const remote = (playlists as any[]).find((pl) => pl.id === pp.azuracastId);
      if (remote?.schedule_items?.length) {
        await this.azuracast.upsertPlaylist(
          { name: pp.name, schedule_items: [] },
          pp.azuracastId,
        );
        cleaned++;
      }
    }
    return { programs: programs.length, warnings, cleaned };
  }
}
