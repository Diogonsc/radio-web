import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';
import * as fs from 'fs';
import { generateSecurePassword } from '../common/crypto';

@Injectable()
export class AzuraCastService {
  private readonly logger = new Logger(AzuraCastService.name);
  private readonly http: AxiosInstance;
  private readonly stationId: string;

  constructor(private readonly config: ConfigService) {
    const baseURL = config.get<string>('AZURACAST_URL');
    const apiKey = config.get<string>('AZURACAST_API_KEY');
    this.stationId = config.get<string>('AZURACAST_STATION_ID', '1');

    this.http = axios.create({
      baseURL,
      headers: {
        'X-API-Key': apiKey,
        'Content-Type': 'application/json',
      },
      timeout: Number(config.get<string>('AZURACAST_TIMEOUT_MS', '15000')) || 15000,
    });

    this.http.interceptors.response.use(
      (res) => res,
      (err) => {
        this.logger.error(
          `AzuraCast API error: ${err.response?.status} — ${JSON.stringify(err.response?.data)}`,
        );
        throw new HttpException(
          err.response?.data?.message || 'Erro na comunicação com AzuraCast',
          err.response?.status || HttpStatus.INTERNAL_SERVER_ERROR,
        );
      },
    );
  }

  // ─── Now Playing ──────────────────────────────────────────────
  async getNowPlaying(): Promise<NowPlayingData> {
    const { data } = await this.http.get(`/api/nowplaying/${this.stationId}`);
    return {
      song: {
        title: data.now_playing?.song?.title || '',
        artist: data.now_playing?.song?.artist || '',
        album: data.now_playing?.song?.album || '',
        art: data.now_playing?.song?.art || '',
      },
      elapsed: data.now_playing?.elapsed || 0,
      duration: data.now_playing?.duration || 0,
      isLive: data.live?.is_live || false,
      streamerName: data.live?.streamer_name || '',
      listeners: data.listeners?.current || 0,
      streamUrl: data.station?.listen_url || '',
    };
  }

  // ─── Histórico de músicas ─────────────────────────────────────
  async getSongHistory(rows = 10): Promise<any[]> {
    // /api/station/{id}/history exige permissão Reports e não aceita `rows`
    // (retorna 2 semanas). O histórico público oficial é o song_history do
    // nowplaying — é ele que alimenta a página pública.
    const { data } = await this.http.get(`/api/nowplaying/${this.stationId}`);
    const history = Array.isArray(data.song_history) ? data.song_history : [];
    return history.slice(0, Math.max(1, Math.min(rows || 10, 50)));
  }

  // ─── Upload de arquivo ────────────────────────────────────────
  // Contrato oficial: POST /files é JSON { path, file: base64 }.
  // (Multipart é /files/upload, protocolo Flow.js, e não devolve o id.)
  async uploadFile(
    buffer: Buffer,
    filename: string,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    mimeType = 'audio/mpeg',
  ): Promise<AzuraCastFile> {
    const { data } = await this.http.post(
      `/api/station/${this.stationId}/files`,
      { path: filename, file: buffer.toString('base64') },
      { maxBodyLength: Infinity, maxContentLength: Infinity, timeout: 120000 },
    );
    return data;
  }

  /** Upload a partir de arquivo em disco (lê e codifica em base64, exigência da API). */
  async uploadFileFromPath(filePath: string, filename: string, mimeType: string): Promise<AzuraCastFile> {
    const buffer = await fs.promises.readFile(filePath);
    return this.uploadFile(buffer, filename, mimeType);
  }

  async listPlaylists(): Promise<any[]> {
    const { data } = await this.http.get(`/api/station/${this.stationId}/playlists`);
    return data;
  }

  /** Cria/atualiza playlist com payload completo (tipo, agendamento, jingle etc.). */
  async upsertPlaylist(payload: Record<string, any>, existingId?: number): Promise<any> {
    if (existingId) {
      const { data } = await this.http.put(`/api/station/${this.stationId}/playlist/${existingId}`, payload);
      return data;
    }
    const { data } = await this.http.post(`/api/station/${this.stationId}/playlists`, payload);
    return data;
  }

  /** Define exatamente em quais playlists um arquivo está (usado pela sincronização). */
  async setFilePlaylists(fileId: number, playlistIds: number[]): Promise<void> {
    await this.http.put(`/api/station/${this.stationId}/file/${fileId}`, { playlists: playlistIds });
  }

  async getFile(fileId: number): Promise<any> {
    const { data } = await this.http.get(`/api/station/${this.stationId}/file/${fileId}`);
    return data;
  }

  // ─── Listar arquivos ──────────────────────────────────────────
  async listFiles(): Promise<AzuraCastFile[]> {
    const { data } = await this.http.get(
      `/api/station/${this.stationId}/files`,
    );
    return data;
  }

  // ─── Deletar arquivo ──────────────────────────────────────────
  async deleteFile(fileId: number): Promise<void> {
    await this.http.delete(
      `/api/station/${this.stationId}/file/${fileId}`,
    );
  }

  // ─── Atualizar metadados do arquivo ───────────────────────────
  async updateFileMeta(
    fileId: number,
    meta: { title?: string; artist?: string; album?: string; genre?: string },
  ): Promise<void> {
    await this.http.put(`/api/station/${this.stationId}/file/${fileId}`, meta);
  }

  // ─── Criar playlist ───────────────────────────────────────────
  async createPlaylist(
    name: string,
    type: AzuraCastPlaylistType = 'default',
    weight = 1,
    options: Partial<AzuraCastPlaylistPayload> = {},
  ): Promise<AzuraCastPlaylist> {
    const { data } = await this.http.post(
      `/api/station/${this.stationId}/playlists`,
      { name, source: 'songs', type, weight, is_enabled: true, ...options },
    );
    return data;
  }

  // ─── Atualizar playlist ───────────────────────────────────────
  async updatePlaylist(
    playlistId: number,
    payload: Record<string, any>,
  ): Promise<void> {
    await this.http.put(
      `/api/station/${this.stationId}/playlist/${playlistId}`,
      payload,
    );
  }

  // ─── Deletar playlist ─────────────────────────────────────────
  async deletePlaylist(playlistId: number): Promise<void> {
    await this.http.delete(
      `/api/station/${this.stationId}/playlist/${playlistId}`,
    );
  }

  // ─── Adicionar música a playlist ──────────────────────────────
  async addFileToPlaylist(
    playlistId: number,
    fileId: number,
  ): Promise<void> {
    // Busca o arquivo, adiciona a playlist nos playlists do arquivo
    const { data: file } = await this.http.get(
      `/api/station/${this.stationId}/file/${fileId}`,
    );
    const current = (file.playlists || []).map((p: any) => (typeof p === 'object' ? p.id : p));
    const playlists = [...new Set([...current, playlistId])];
    await this.http.put(`/api/station/${this.stationId}/file/${fileId}`, {
      playlists,
    });
  }

  // ─── Remover música de playlist ───────────────────────────────
  async removeFileFromPlaylist(
    playlistId: number,
    fileId: number,
  ): Promise<void> {
    const { data: file } = await this.http.get(
      `/api/station/${this.stationId}/file/${fileId}`,
    );
    const playlists = (file.playlists || [])
      .map((p: any) => (typeof p === 'object' ? p.id : p))
      .filter((pid: number) => pid !== playlistId);
    await this.http.put(`/api/station/${this.stationId}/file/${fileId}`, {
      playlists,
    });
  }

  // ─── Criar streamer (DJ) ──────────────────────────────────────
  async createStreamer(
    displayName: string,
    username: string,
  ): Promise<AzuraCastStreamer> {
    const password = this.generatePassword();
    const { data } = await this.http.post(
      `/api/station/${this.stationId}/streamers`,
      {
        streamer_username: username,
        streamer_password: password,
        display_name: displayName,
        comments: `Criado automaticamente pelo TMG Rádio`,
        is_active: true,
      },
    );
    return { ...data, generatedPassword: password };
  }

  // ─── Atualizar streamer ───────────────────────────────────────
  async updateStreamer(
    streamerId: number,
    payload: Partial<{ display_name: string; is_active: boolean }>,
  ): Promise<void> {
    await this.http.put(
      `/api/station/${this.stationId}/streamer/${streamerId}`,
      payload,
    );
  }

  // ─── Deletar streamer ─────────────────────────────────────────
  async deleteStreamer(streamerId: number): Promise<void> {
    await this.http.delete(
      `/api/station/${this.stationId}/streamer/${streamerId}`,
    );
  }

  // ─── Info da estação ──────────────────────────────────────────
  async getStationInfo(): Promise<any> {
    const { data } = await this.http.get(`/api/station/${this.stationId}`);
    return data;
  }

  // ─── Gerador de senha ─────────────────────────────────────────
  private generatePassword(length = 20): string {
    return generateSecurePassword(length);
  }
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface NowPlayingData {
  song: { title: string; artist: string; album: string; art: string };
  elapsed: number;
  duration: number;
  isLive: boolean;
  streamerName: string;
  listeners: number;
  streamUrl: string;
}

export interface AzuraCastFile {
  id: number;
  unique_id: string;
  path: string;
  media: {
    title: string;
    artist: string;
    album: string;
    genre: string;
    length: number;
    length_text: string;
    art: string;
  };
}

export interface AzuraCastPlaylist {
  id: number;
  name: string;
  type: string;
  weight: number;
  is_enabled: boolean;
}

export interface AzuraCastStreamer {
  id: number;
  streamer_username: string;
  display_name: string;
  is_active: boolean;
  generatedPassword?: string;
}

/** Enum oficial PlaylistTypes do AzuraCast (não existe "jingle"/"advanced"). */
export type AzuraCastPlaylistType =
  | 'default'
  | 'once_per_x_songs'
  | 'once_per_x_minutes'
  | 'once_per_hour'
  | 'custom';

export interface AzuraCastScheduleItem {
  id?: number;
  start_time: number; // HHMM inteiro (900 = 09:00), fuso da estação
  end_time: number;
  start_date: string | null;
  end_date: string | null;
  days: number[]; // ISO: 1=segunda ... 7=domingo; [] = todos
  loop_once: boolean;
}

export interface AzuraCastPlaylistPayload {
  name: string;
  source: 'songs' | 'playlists' | 'remote_url' | 'requests';
  type: AzuraCastPlaylistType;
  order: 'shuffle' | 'random' | 'sequential';
  weight: number;
  is_enabled: boolean;
  is_jingle: boolean;
  play_per_songs: number;
  play_per_minutes: number;
  play_per_hour_minute: number;
  include_in_requests: boolean;
  include_in_on_demand: boolean;
  avoid_duplicates: boolean;
  backend_options: string[];
  schedule_items: AzuraCastScheduleItem[];
}
