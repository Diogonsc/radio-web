import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AzuraCastService } from '../azuracast/azuracast.service';
import { CreateTrackDto, UpdateTrackDto, TrackQueryDto } from './dto/tracks.dto';
import { assertAudioFile } from '../common/audio-file';
import { removeQuietly } from '../common/upload';
import * as crypto from 'crypto';

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB (também aplicado no multer)

@Injectable()
export class TracksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly azuracast: AzuraCastService,
  ) {}

  async upload(file: Express.Multer.File, dto: CreateTrackDto) {
    if (!file?.path) throw new BadRequestException('Arquivo de áudio obrigatório');
    try {
      if (file.size > MAX_FILE_SIZE) {
        throw new BadRequestException('Arquivo muito grande. Máximo 50MB.');
      }
      const type = await assertAudioFile(file.path, ['mp3', 'aac', 'm4a']);
      const filename = `track_${Date.now()}_${crypto.randomUUID()}${type.ext}`;
      const azFile = await this.azuracast.uploadFileFromPath(file.path, filename, type.mime);
      await this.azuracast.updateFileMeta(azFile.id, {
        title: dto.title, artist: dto.artist, album: dto.album, genre: dto.genre,
      }).catch(() => null);
      return this.prisma.track.create({
        data: {
          title: dto.title, artist: dto.artist, album: dto.album, genre: dto.genre,
          durationSeconds: azFile.media?.length || 0,
          azuracastFileId: azFile.id,
          artUrl: azFile.media?.art || null,
          fileSizeBytes: file.size,
        },
      });
    } finally {
      await removeQuietly(file.path);
    }
  }

  async findAll(query: TrackQueryDto) {
    const where: any = { isActive: true };

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { artist: { contains: query.search, mode: 'insensitive' } },
        { album: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    if (query.genre) {
      where.genre = { contains: query.genre, mode: 'insensitive' };
    }
    if (query.artist) {
      where.artist = { contains: query.artist, mode: 'insensitive' };
    }

    return this.prisma.track.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const track = await this.prisma.track.findUnique({ where: { id } });
    if (!track) throw new NotFoundException('Música não encontrada');
    return track;
  }

  async update(id: string, dto: UpdateTrackDto) {
    const track = await this.findOne(id);

    // Sincroniza metadados no AzuraCast
    await this.azuracast.updateFileMeta(track.azuracastFileId, {
      title: dto.title,
      artist: dto.artist,
      album: dto.album,
      genre: dto.genre,
    }).catch(() => null);

    return this.prisma.track.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string) {
    const track = await this.findOne(id);

    // Remove do AzuraCast
    await this.azuracast.deleteFile(track.azuracastFileId).catch(() => null);

    // Soft delete
    await this.prisma.track.update({
      where: { id },
      data: { isActive: false },
    });

    return { message: 'Música removida com sucesso' };
  }
}
