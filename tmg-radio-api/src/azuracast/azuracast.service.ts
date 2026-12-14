import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';
import * as fs from 'fs';
import FormData from 'form-data';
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
      timeout: 15000,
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
    const { data } = await this.http.get(
      `/api/station/${this.stationId}/history?rows=${rows}`,
    );
    return data;
  }

  // ─── Upload de arquivo ────────────────────────────────────────
  async uploadFile(
    buffer: Buffer,
    filename: string,
    mimeType = 'audio/mpeg',
  ): Promise<AzuraCastFile> {
    const form = new FormData();
    form.append('file', buffer, { filename, contentType: mimeType });

    const { data } = await this.http.post(
      `/api/station/${this.stationId}/files`,
      form,
      { headers: form.getHeaders() },
    );
    return data;
  }

  /** Upload a partir de arquivo em disco (streaming, sem carregar em memória). */
  async uploadFileFromPath(filePath: string, filename: string, mimeType: string): Promise<AzuraCastFile> {
    const form = new FormData();
    form.append('file', fs.createReadStream(filePath), {
      filename,
      contentType: mimeType,
      knownLength: fs.statSync(filePath).size,
    });
    const { data } = await this.http.post(`/api/station/${this.stationId}/files`, form, {
      headers: form.getHeaders(),
      maxBodyLength: Infinity,
      maxContentLength: Infinity,
    });
    return data;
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
    type = 'default',
    weight = 1,
  ): Promise<AzuraCastPlaylist> {
    const { data } = await this.http.post(
      `/api/station/${this.stationId}/playlists`,
      { name, type, weight, is_enabled: true },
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
    const playlists = [...(file.playlists || []), playlistId];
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
    const playlists = (file.playlists || []).filter(
      (pid: number) => pid !== playlistId,
    );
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
