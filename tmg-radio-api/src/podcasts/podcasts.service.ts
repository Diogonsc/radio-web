import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma.service';
import {
  CreateEpisodeDto,
  UpdateEpisodeDto,
  EpisodeQueryDto,
} from './dto/podcasts.dto';
import { Role } from '../common/types/prisma-enums';
import * as path from 'path';
import * as fs from 'fs';

const ALLOWED_MIME = ['audio/mpeg', 'audio/mp3', 'audio/aac', 'audio/x-aac', 'audio/mp4'];
const MAX_FILE_SIZE = 500 * 1024 * 1024; // 500MB para episódios longos

@Injectable()
export class PodcastsService {
  private readonly uploadDir: string;
  private readonly siteUrl: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {
    this.uploadDir = config.get<string>('UPLOAD_DIR', './uploads/podcasts');
    this.siteUrl = config.get<string>('SITE_URL', 'https://tmgradio.com.br');

    // Garante que o diretório existe
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  async upload(
    file: Express.Multer.File,
    dto: CreateEpisodeDto,
    requesterId: string,
    requesterRole: string,
  ) {
    if (!file) throw new BadRequestException('Arquivo de áudio obrigatório');
    if (!ALLOWED_MIME.includes(file.mimetype)) {
      throw new BadRequestException('Formato inválido. Use MP3 ou AAC.');
    }
    if (file.size > MAX_FILE_SIZE) {
      throw new BadRequestException('Arquivo muito grande. Máximo 500MB.');
    }

    // DJ só pode publicar para si mesmo
    if (requesterRole === Role.DJ && dto.djId && dto.djId !== requesterId) {
      throw new ForbiddenException('DJ só pode publicar episódios próprios');
    }

    const djId = dto.djId || (requesterRole === Role.DJ ? requesterId : null);

    if (djId) {
      const dj = await this.prisma.user.findUnique({ where: { id: djId } });
      if (!dj) throw new NotFoundException('DJ não encontrado');
    }

    // Salva o arquivo no disco
    const filename = `episode_${Date.now()}_${file.originalname.replace(/\s+/g, '_')}`;
    const filePath = path.join(this.uploadDir, filename);
    fs.writeFileSync(filePath, file.buffer);

    const audioUrl = `${this.siteUrl}/podcasts/audio/${filename}`;

    // Calcula duração aproximada (bytes / bitrate estimado)
    const durationSeconds = Math.round(file.size / (128 * 1024 / 8));

    return this.prisma.episode.create({
      data: {
        title: dto.title,
        description: dto.description,
        showName: dto.showName,
        djId,
        audioUrl,
        durationSeconds,
        fileSizeBytes: file.size,
        season: dto.season,
        episodeNumber: dto.episodeNumber,
        coverImageUrl: dto.coverImageUrl,
        isPublished: dto.isPublished ?? true,
        publishedAt: new Date(),
      },
      include: { dj: { select: { id: true, name: true } } },
    });
  }

  async findAll(query: EpisodeQueryDto) {
    const page = query.page || 1;
    const limit = Math.min(query.limit || 20, 50);
    const skip = (page - 1) * limit;

    const where: any = { isPublished: true };
    if (query.showName) {
      where.showName = { contains: query.showName, mode: 'insensitive' };
    }
    if (query.djId) {
      where.djId = query.djId;
    }

    const [total, episodes] = await Promise.all([
      this.prisma.episode.count({ where }),
      this.prisma.episode.findMany({
        where,
        include: { dj: { select: { id: true, name: true, avatarUrl: true } } },
        orderBy: { publishedAt: 'desc' },
        skip,
        take: limit,
      }),
    ]);

    return {
      data: episodes,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findAllAdmin() {
    return this.prisma.episode.findMany({
      include: { dj: { select: { id: true, name: true } } },
      orderBy: { publishedAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const episode = await this.prisma.episode.findUnique({
      where: { id },
      include: { dj: { select: { id: true, name: true, avatarUrl: true } } },
    });
    if (!episode) throw new NotFoundException('Episódio não encontrado');
    return episode;
  }

  async update(
    id: string,
    dto: UpdateEpisodeDto,
    requesterId: string,
    requesterRole: string,
  ) {
    const episode = await this.findOne(id);

    if (requesterRole === Role.DJ && episode.djId !== requesterId) {
      throw new ForbiddenException('Você só pode editar seus próprios episódios');
    }

    return this.prisma.episode.update({
      where: { id },
      data: dto,
      include: { dj: { select: { id: true, name: true } } },
    });
  }

  async remove(id: string, requesterId: string, requesterRole: string) {
    const episode = await this.findOne(id);

    if (requesterRole === Role.DJ && episode.djId !== requesterId) {
      throw new ForbiddenException('Você só pode remover seus próprios episódios');
    }

    // Remove arquivo de áudio do disco
    try {
      const filename = episode.audioUrl.split('/').pop();
      const filePath = path.join(this.uploadDir, filename);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    } catch (e) {
      // não bloqueia se não encontrar
    }

    await this.prisma.episode.delete({ where: { id } });
    return { message: 'Episódio removido com sucesso' };
  }

  // ─── Feed RSS ──────────────────────────────────────────────────
  async generateRssFeed(showName?: string): Promise<string> {
    const where: any = { isPublished: true };
    if (showName) where.showName = showName;

    const episodes = await this.prisma.episode.findMany({
      where,
      include: { dj: { select: { name: true } } },
      orderBy: { publishedAt: 'desc' },
      take: 100,
    });

    const siteUrl = this.siteUrl;
    const podcastTitle = showName ? `TMG Rádio — ${showName}` : 'TMG Rádio Web — Podcast';
    const podcastDescription = 'Todos os programas e episódios da TMG Rádio Web';
    const logoUrl = `${siteUrl}/images/podcast-cover.jpg`;

    const items = episodes
      .map((ep) => {
        const pubDate = new Date(ep.publishedAt).toUTCString();
        const durationFormatted = this.formatDuration(ep.durationSeconds);
        const djName = ep.dj?.name || 'TMG Rádio';
        const epCover = ep.coverImageUrl || logoUrl;
        const description = ep.description
          ? `<![CDATA[${ep.description}]]>`
          : `<![CDATA[${ep.title} — ${ep.showName}]]>`;

        return `
    <item>
      <title><![CDATA[${ep.title}]]></title>
      <description>${description}</description>
      <enclosure url="${ep.audioUrl}" length="${ep.fileSizeBytes}" type="audio/mpeg"/>
      <guid isPermaLink="false">${ep.id}</guid>
      <pubDate>${pubDate}</pubDate>
      <itunes:author>${djName}</itunes:author>
      <itunes:duration>${durationFormatted}</itunes:duration>
      <itunes:image href="${epCover}"/>
      <itunes:explicit>no</itunes:explicit>
      ${ep.season ? `<itunes:season>${ep.season}</itunes:season>` : ''}
      ${ep.episodeNumber ? `<itunes:episode>${ep.episodeNumber}</itunes:episode>` : ''}
    </item>`;
      })
      .join('');

    return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
  xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd"
  xmlns:content="http://purl.org/rss/1.0/modules/content/"
  xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${podcastTitle}</title>
    <link>${siteUrl}</link>
    <description>${podcastDescription}</description>
    <language>pt-BR</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${siteUrl}/podcasts/rss.xml" rel="self" type="application/rss+xml"/>
    <itunes:author>TMG Rádio Web</itunes:author>
    <itunes:owner>
      <itunes:name>TMG Rádio Web</itunes:name>
      <itunes:email>contato@tmgradio.com.br</itunes:email>
    </itunes:owner>
    <itunes:image href="${logoUrl}"/>
    <itunes:category text="Music"/>
    <itunes:explicit>no</itunes:explicit>
    ${items}
  </channel>
</rss>`;
  }

  // ─── Shows distintos ───────────────────────────────────────────
  async getShows() {
    const shows = await this.prisma.episode.findMany({
      where: { isPublished: true },
      select: { showName: true },
      distinct: ['showName'],
      orderBy: { showName: 'asc' },
    });
    return shows.map((s) => s.showName);
  }

  private formatDuration(seconds: number): string {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return h > 0
      ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
      : `${m}:${String(s).padStart(2, '0')}`;
  }
}
