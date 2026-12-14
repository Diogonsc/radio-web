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
import * as crypto from 'crypto';
import { assertAudioFile } from '../common/audio-file';
import { removeQuietly } from '../common/upload';

const MAX_FILE_SIZE = 500 * 1024 * 1024; // 500MB (também aplicado no multer)

@Injectable()
export class PodcastsService {
  private readonly uploadDir: string;
  private readonly siteUrl: string;
  private readonly apiUrl: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {
    this.uploadDir = config.get<string>('UPLOAD_DIR', './uploads/podcasts');
    this.siteUrl = config.get<string>('SITE_URL', 'https://tmgradio.com.br');
    this.apiUrl = (config.get<string>('API_PUBLIC_URL') || `${this.siteUrl}/api`).replace(/\/$/, '');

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
    if (!file?.path) throw new BadRequestException('Arquivo de áudio obrigatório');
    let finalPath: string | null = null;
    try {
      if (file.size > MAX_FILE_SIZE) {
        throw new BadRequestException('Arquivo muito grande. Máximo 500MB.');
      }
      const type = await assertAudioFile(file.path, ['mp3', 'aac', 'm4a']);
      if (requesterRole === Role.DJ && dto.djId && dto.djId !== requesterId) {
        throw new ForbiddenException('DJ só pode publicar episódios próprios');
      }
      const djId = dto.djId || (requesterRole === Role.DJ ? requesterId : null);
      if (djId) {
        const dj = await this.prisma.user.findUnique({ where: { id: djId } });
        if (!dj) throw new NotFoundException('DJ não encontrado');
      }
      // Nome gerado pelo servidor: o nome original nunca toca o disco (anti path traversal).
      const filename = `episode_${Date.now()}_${crypto.randomUUID()}${type.ext}`;
      finalPath = path.join(this.uploadDir, filename);
      await fs.promises.rename(file.path, finalPath).catch(async () => {
        await fs.promises.copyFile(file.path, finalPath as string);
        await removeQuietly(file.path);
      });
      const audioUrl = `${this.apiUrl}/podcasts/audio/${filename}`;
      const durationSeconds = Math.round(file.size / (128 * 1024 / 8));
      return await this.prisma.episode.create({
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
    } catch (err) {
      await removeQuietly(file.path);
      if (finalPath) await removeQuietly(finalPath);
      throw err;
    }
  }

  /** Nome de arquivo seguro a partir da audioUrl gravada (legado ou nova). */
  private filenameOf(audioUrl: string): string {
    return path.basename(new URL(audioUrl, 'http://local').pathname);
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
    const episode = await this.prisma.episode.findFirst({
      where: { id, isPublished: true },
      include: { dj: { select: { id: true, name: true, avatarUrl: true } } },
    });
    if (!episode) throw new NotFoundException('Episódio não encontrado');
    return episode;
  }

  private async findOneInternal(id: string) {
    const episode = await this.prisma.episode.findUnique({
      where: { id },
      include: { dj: { select: { id: true, name: true, avatarUrl: true } } },
    });
    if (!episode) throw new NotFoundException('Episódio não encontrado');
    return episode;
  }

  async streamAudioById(id: string, req: any, res: any) {
    const episode = await this.findOne(id); // só publicado
    return this.sendAudioFile(this.filenameOf(episode.audioUrl), req, res);
  }

  async streamAudioByFilename(filename: string, req: any, res: any) {
    const safe = path.basename(filename);
    if (safe !== filename || !/^[A-Za-z0-9._-]+$/.test(safe)) {
      throw new NotFoundException('Episódio não encontrado');
    }
    const episodes = await this.prisma.episode.findMany({
      where: { isPublished: true, audioUrl: { contains: safe } },
      select: { audioUrl: true },
    });
    const match = episodes.find((e: any) => this.filenameOf(e.audioUrl) === safe);
    if (!match) throw new NotFoundException('Episódio não encontrado');
    return this.sendAudioFile(safe, req, res);
  }

  private async sendAudioFile(filename: string, req: any, res: any) {
    const filePath = path.join(this.uploadDir, path.basename(filename));
    const stat = await fs.promises.stat(filePath).catch(() => null);
    if (!stat) throw new NotFoundException('Arquivo de áudio não encontrado');
    const ext = path.extname(filename).toLowerCase();
    const mime = ext === '.aac' ? 'audio/aac' : ext === '.m4a' ? 'audio/mp4' : 'audio/mpeg';
    const range = req.headers?.range as string | undefined;
    res.setHeader('Content-Type', mime);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    if (range) {
      const match = /bytes=(\d*)-(\d*)/.exec(range);
      const start = match && match[1] ? parseInt(match[1], 10) : 0;
      const end = match && match[2] ? Math.min(parseInt(match[2], 10), stat.size - 1) : stat.size - 1;
      if (start > end || start >= stat.size) {
        res.status(416).setHeader('Content-Range', `bytes */${stat.size}`);
        return res.end();
      }
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${stat.size}`);
      res.setHeader('Content-Length', end - start + 1);
      return fs.createReadStream(filePath, { start, end }).pipe(res);
    }
    res.setHeader('Content-Length', stat.size);
    return fs.createReadStream(filePath).pipe(res);
  }

  async update(
    id: string,
    dto: UpdateEpisodeDto,
    requesterId: string,
    requesterRole: string,
  ) {
    const episode = await this.findOneInternal(id);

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
    const episode = await this.findOneInternal(id);

    if (requesterRole === Role.DJ && episode.djId !== requesterId) {
      throw new ForbiddenException('Você só pode remover seus próprios episódios');
    }

    // Remove arquivo de áudio do disco
    try {
      const filePath = path.join(this.uploadDir, this.filenameOf(episode.audioUrl));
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
      <enclosure url="${this.apiUrl}/podcasts/audio/${this.filenameOf(ep.audioUrl)}" length="${ep.fileSizeBytes}" type="audio/mpeg"/>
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
    <atom:link href="${this.apiUrl}/podcasts/rss.xml" rel="self" type="application/rss+xml"/>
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
