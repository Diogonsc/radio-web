import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Query, UseInterceptors, UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes, ApiBody,
} from '@nestjs/swagger';
import { audioUploadOptions } from '../common/upload';
import { TracksService } from './tracks.service';
import { CreateTrackDto, UpdateTrackDto, TrackQueryDto } from './dto/tracks.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/types/prisma-enums';

@ApiTags('Tracks')
@ApiBearerAuth()
@Controller('tracks')
export class TracksController {
  constructor(private readonly tracksService: TracksService) {}

  @Post('upload')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Upload de música (ADMIN)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
        title: { type: 'string' },
        artist: { type: 'string' },
        album: { type: 'string' },
        genre: { type: 'string' },
      },
      required: ['file', 'title', 'artist'],
    },
  })
  @UseInterceptors(FileInterceptor('file', audioUploadOptions(50)))
  upload(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: CreateTrackDto,
  ) {
    return this.tracksService.upload(file, dto);
  }

  @Get()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Listar músicas com filtros (ADMIN)' })
  findAll(@Query() query: TrackQueryDto) {
    return this.tracksService.findAll(query);
  }

  @Get(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Detalhe de uma música (ADMIN)' })
  findOne(@Param('id') id: string) {
    return this.tracksService.findOne(id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Editar metadados da música (ADMIN)' })
  update(@Param('id') id: string, @Body() dto: UpdateTrackDto) {
    return this.tracksService.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Remover música (ADMIN)' })
  remove(@Param('id') id: string) {
    return this.tracksService.remove(id);
  }
}
