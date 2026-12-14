import {
  Controller, Get, Post, Patch, Delete,
  Body, Param,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PlaylistsService } from './playlists.service';
import {
  CreatePlaylistDto,
  UpdatePlaylistDto,
  AddTrackToPlaylistDto,
} from './dto/playlists.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/types/prisma-enums';

@ApiTags('Playlists')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@Controller('playlists')
export class PlaylistsController {
  constructor(private readonly playlistsService: PlaylistsService) {}

  @Post()
  @ApiOperation({ summary: 'Criar playlist (ADMIN)' })
  create(@Body() dto: CreatePlaylistDto) {
    return this.playlistsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar playlists com músicas (ADMIN)' })
  findAll() {
    return this.playlistsService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalhe da playlist (ADMIN)' })
  findOne(@Param('id') id: string) {
    return this.playlistsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Atualizar playlist (ADMIN)' })
  update(@Param('id') id: string, @Body() dto: UpdatePlaylistDto) {
    return this.playlistsService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Remover playlist (ADMIN)' })
  remove(@Param('id') id: string) {
    return this.playlistsService.remove(id);
  }

  @Post(':id/tracks')
  @ApiOperation({ summary: 'Adicionar música à playlist (ADMIN)' })
  addTrack(
    @Param('id') id: string,
    @Body() dto: AddTrackToPlaylistDto,
  ) {
    return this.playlistsService.addTrack(id, dto);
  }

  @Delete(':id/tracks/:trackId')
  @ApiOperation({ summary: 'Remover música da playlist (ADMIN)' })
  removeTrack(
    @Param('id') id: string,
    @Param('trackId') trackId: string,
  ) {
    return this.playlistsService.removeTrack(id, trackId);
  }
}
