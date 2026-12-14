import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AzuraCastService } from '../azuracast/azuracast.service';
import {
  CreatePlaylistDto,
  UpdatePlaylistDto,
  AddTrackToPlaylistDto,
} from './dto/playlists.dto';
import { PlaylistType } from '../common/types/prisma-enums';

// Enum oficial do AzuraCast: não existe type "jingle". Vinheta/spot é
// is_jingle=true + type de cadência (x músicas / x minutos).
const AZ_TYPE_MAP: Record<PlaylistType, { type: any; options: Record<string, any> }> = {
  GENERAL: { type: 'default', options: {} },
  JINGLES: {
    type: 'once_per_x_songs',
    options: { is_jingle: true, play_per_songs: 3, include_in_requests: false, include_in_on_demand: false, avoid_duplicates: false },
  },
  SPOTS: {
    type: 'once_per_x_minutes',
    options: { is_jingle: true, play_per_minutes: 30, include_in_requests: false, include_in_on_demand: false, avoid_duplicates: false },
  },
  SPECIAL: { type: 'default', options: {} },
};

@Injectable()
export class PlaylistsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly azuracast: AzuraCastService,
  ) {}

  async create(dto: CreatePlaylistDto) {
    const type = dto.type || PlaylistType.GENERAL;
    const mapped = AZ_TYPE_MAP[type];

    const azPlaylist = await this.azuracast.createPlaylist(
      dto.name,
      mapped.type,
      dto.weight || 1,
      mapped.options,
    );

    return this.prisma.playlist.create({
      data: {
        name: dto.name,
        type,
        weight: dto.weight || 1,
        azuracastId: azPlaylist.id,
      },
    });
  }

  async findAll() {
    return this.prisma.playlist.findMany({
      include: {
        playlistTracks: {
          include: { track: true },
          orderBy: { order: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const playlist = await this.prisma.playlist.findUnique({
      where: { id },
      include: {
        playlistTracks: {
          include: { track: true },
          orderBy: { order: 'asc' },
        },
      },
    });
    if (!playlist) throw new NotFoundException('Playlist não encontrada');
    return playlist;
  }

  async update(id: string, dto: UpdatePlaylistDto) {
    const playlist = await this.findOne(id);

    const mapped = dto.type ? AZ_TYPE_MAP[dto.type] : null;
    await this.azuracast.updatePlaylist(playlist.azuracastId, {
      name: dto.name ?? playlist.name,
      weight: dto.weight ?? playlist.weight,
      is_enabled: playlist.isActive,
      ...(mapped ? { type: mapped.type, ...mapped.options } : {}),
    }).catch(() => null);

    return this.prisma.playlist.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string) {
    const playlist = await this.findOne(id);

    await this.azuracast.deletePlaylist(playlist.azuracastId).catch(() => null);

    await this.prisma.playlist.delete({ where: { id } });

    return { message: 'Playlist removida com sucesso' };
  }

  async addTrack(playlistId: string, dto: AddTrackToPlaylistDto) {
    const [playlist, track] = await Promise.all([
      this.findOne(playlistId),
      this.prisma.track.findUnique({ where: { id: dto.trackId } }),
    ]);

    if (!track) throw new NotFoundException('Música não encontrada');

    const existing = await this.prisma.playlistTrack.findUnique({
      where: { playlistId_trackId: { playlistId, trackId: dto.trackId } },
    });
    if (existing) throw new ConflictException('Música já está na playlist');

    // Sincroniza com AzuraCast
    await this.azuracast
      .addFileToPlaylist(playlist.azuracastId, track.azuracastFileId)
      .catch(() => null);

    return this.prisma.playlistTrack.create({
      data: {
        playlistId,
        trackId: dto.trackId,
        order: dto.order || 0,
      },
      include: { track: true },
    });
  }

  async removeTrack(playlistId: string, trackId: string) {
    const playlist = await this.findOne(playlistId);
    const track = await this.prisma.track.findUnique({ where: { id: trackId } });

    if (!track) throw new NotFoundException('Música não encontrada');

    await this.azuracast
      .removeFileFromPlaylist(playlist.azuracastId, track.azuracastFileId)
      .catch(() => null);

    await this.prisma.playlistTrack.delete({
      where: { playlistId_trackId: { playlistId, trackId } },
    });

    return { message: 'Música removida da playlist' };
  }
}
