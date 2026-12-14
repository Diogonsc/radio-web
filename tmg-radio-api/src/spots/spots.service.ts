import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AzuraCastService } from '../azuracast/azuracast.service';
import { CreateSpotDto, UpdateSpotDto } from './dto/spots.dto';
import { assertAudioFile } from '../common/audio-file';
import { removeQuietly } from '../common/upload';
import { SyncService } from '../sync/sync.service';
import { Optional } from '@nestjs/common';
import * as crypto from 'crypto';

const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB (também aplicado no multer)

@Injectable()
export class SpotsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly azuracast: AzuraCastService,
    @Optional() private readonly sync?: SyncService,
  ) {}

  async upload(file: Express.Multer.File, dto: CreateSpotDto) {
    if (!file?.path) throw new BadRequestException('Arquivo de áudio obrigatório');
    try {
      if (file.size > MAX_FILE_SIZE) {
        throw new BadRequestException('Arquivo muito grande. Máximo 20MB para spots.');
      }
      const type = await assertAudioFile(file.path, ['mp3', 'aac', 'm4a', 'wav']);
      const filename = `SPOT_${Date.now()}_${crypto.randomUUID()}${type.ext}`;
      const azFile = await this.azuracast.uploadFileFromPath(file.path, filename, type.mime);
      await this.azuracast.updateFileMeta(azFile.id, { title: dto.name, artist: dto.advertiser }).catch(() => null);
      const spot = await this.prisma.spot.create({
        data: {
          name: dto.name,
          advertiser: dto.advertiser,
          audioUrl: `/api/station/1/file/${azFile.id}/download`,
          azuracastFileId: azFile.id,
          intervalMinutes: dto.intervalMinutes ?? 30,
          startsAt: dto.startsAt ? new Date(dto.startsAt) : null,
          endsAt: dto.endsAt ? new Date(dto.endsAt) : null,
          isActive: true,
        },
      });
      this.sync?.triggerAsync();
      return spot;
    } finally {
      await removeQuietly(file.path);
    }
  }

  async findAll() {
    return this.prisma.spot.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async findActive() {
    const now = new Date();
    return this.prisma.spot.findMany({
      where: {
        isActive: true,
        OR: [
          { startsAt: null },
          { startsAt: { lte: now } },
        ],
        AND: [
          {
            OR: [
              { endsAt: null },
              { endsAt: { gte: now } },
            ],
          },
        ],
      },
      orderBy: { intervalMinutes: 'asc' },
    });
  }

  async findOne(id: string) {
    const spot = await this.prisma.spot.findUnique({ where: { id } });
    if (!spot) throw new NotFoundException('Spot não encontrado');
    return spot;
  }

  async update(id: string, dto: UpdateSpotDto) {
    await this.findOne(id);
    const updated = await this.prisma.spot.update({
      where: { id },
      data: {
        ...dto,
        startsAt: dto.startsAt ? new Date(dto.startsAt) : undefined,
        endsAt: dto.endsAt ? new Date(dto.endsAt) : undefined,
      },
    });
    this.sync?.triggerAsync();
    return updated;
  }

  async remove(id: string) {
    const spot = await this.findOne(id);

    await this.azuracast.deleteFile(spot.azuracastFileId).catch(() => null);
    await this.prisma.spot.delete({ where: { id } });

    this.sync?.triggerAsync();
    return { message: 'Spot removido com sucesso' };
  }

}
