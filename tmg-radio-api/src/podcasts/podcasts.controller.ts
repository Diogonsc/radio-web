import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Query, UseInterceptors, UploadedFile,
  Res, Header,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes, ApiBody, ApiQuery,
} from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { Response } from 'express';
import { PodcastsService } from './podcasts.service';
import {
  CreateEpisodeDto,
  UpdateEpisodeDto,
  EpisodeQueryDto,
} from './dto/podcasts.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Role } from '../common/types/prisma-enums';

@ApiTags('Podcasts')
@ApiBearerAuth()
@Controller('podcasts')
export class PodcastsController {
  constructor(private readonly podcastsService: PodcastsService) {}

  @Post('upload')
  @Roles(Role.ADMIN, Role.DJ)
  @ApiOperation({ summary: 'Upload de episódio (ADMIN ou DJ)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
        title: { type: 'string' },
        showName: { type: 'string' },
        description: { type: 'string' },
        djId: { type: 'string' },
        season: { type: 'number' },
        episodeNumber: { type: 'number' },
        coverImageUrl: { type: 'string' },
      },
      required: ['file', 'title', 'showName'],
    },
  })
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage() }))
  upload(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: CreateEpisodeDto,
    @CurrentUser() user: any,
  ) {
    return this.podcastsService.upload(file, dto, user.id, user.role);
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'Listar episódios publicados com paginação (PUBLIC)' })
  findAll(@Query() query: EpisodeQueryDto) {
    return this.podcastsService.findAll(query);
  }

  @Get('admin')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Listar todos os episódios incluindo não publicados (ADMIN)' })
  findAllAdmin() {
    return this.podcastsService.findAllAdmin();
  }

  @Get('shows')
  @Public()
  @ApiOperation({ summary: 'Listar nomes dos shows disponíveis (PUBLIC)' })
  getShows() {
    return this.podcastsService.getShows();
  }

  @Get('rss.xml')
  @Public()
  @Header('Content-Type', 'application/rss+xml; charset=utf-8')
  @Header('Cache-Control', 'public, max-age=3600')
  @ApiOperation({ summary: 'Feed RSS geral ou por show (PUBLIC)' })
  @ApiQuery({ name: 'show', required: false, description: 'Filtrar por nome do show' })
  async getRssFeed(@Query('show') show: string, @Res() res: Response) {
    const xml = await this.podcastsService.generateRssFeed(show);
    res.send(xml);
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Detalhe do episódio (PUBLIC)' })
  findOne(@Param('id') id: string) {
    return this.podcastsService.findOne(id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN, Role.DJ)
  @ApiOperation({ summary: 'Atualizar episódio (ADMIN ou DJ dono)' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateEpisodeDto,
    @CurrentUser() user: any,
  ) {
    return this.podcastsService.update(id, dto, user.id, user.role);
  }

  @Delete(':id')
  @Roles(Role.ADMIN, Role.DJ)
  @ApiOperation({ summary: 'Remover episódio (ADMIN ou DJ dono)' })
  remove(@Param('id') id: string, @CurrentUser() user: any) {
    return this.podcastsService.remove(id, user.id, user.role);
  }
}
