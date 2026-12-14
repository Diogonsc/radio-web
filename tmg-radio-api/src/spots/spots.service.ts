import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AzuraCastService } from '../azuracast/azuracast.service';
import { CreateSpotDto, UpdateSpotDto } from './dto/spots.dto';

const ALLOWED_MIME_TYPES = ['audio/mpeg', 'audio/mp3', 'audio/aac', 'audio/x-aac', 'audio/mp4', 'audio/wav'];
const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB

@Injectable()
export class SpotsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly azuracast: AzuraCastService,
  ) {}

  async upload(file: Express.Multer.File, dto: CreateSpotDto) {
    if (!file) throw new BadRequestException('Arquivo de áudio obrigatório');
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      throw new BadRequestException('Formato inválido. Use MP3, AAC ou WAV.');
    }
    if (file.size > MAX_FILE_SIZE) {
      throw new BadRequestException('Arquivo muito grande. Máximo 20MB para spots.');
    }

    // Faz upload no AzuraCast com nome identificável
    const filename = `SPOT_${dto.advertiser.replace(/\s+/g, '_')}_${Date.now()}${this.ext(file.mimetype)}`;
    const azFile = await this.azuracast.uploadFile(file.buffer, filename, file.mimetype);

    // Atualiza metadados
    await this.azuracast.updateFileMeta(azFile.id, {
      title: dto.name,
      artist: dto.advertiser,
    }).catch(() => null);

    return this.prisma.spot.create({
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
    return this.prisma.spot.update({
      where: { id },
      data: {
        ...dto,
        startsAt: dto.startsAt ? new Date(dto.startsAt) : undefined,
        endsAt: dto.endsAt ? new Date(dto.endsAt) : undefined,
      },
    });
  }

  async remove(id: string) {
    const spot = await this.findOne(id);

    await this.azuracast.deleteFile(spot.azuracastFileId).catch(() => null);
    await this.prisma.spot.delete({ where: { id } });

    return { message: 'Spot removido com sucesso' };
  }

  private ext(mime: string): string {
    const map: Record<string, string> = {
      'audio/mpeg': '.mp3',
      'audio/mp3': '.mp3',
      'audio/aac': '.aac',
      'audio/x-aac': '.aac',
      'audio/mp4': '.m4a',
      'audio/wav': '.wav',
    };
    return map[mime] || '.mp3';
  }
}
