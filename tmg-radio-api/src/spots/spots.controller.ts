import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, UseInterceptors, UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes, ApiBody,
} from '@nestjs/swagger';
import { audioUploadOptions } from '../common/upload';
import { SpotsService } from './spots.service';
import { CreateSpotDto, UpdateSpotDto } from './dto/spots.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Role } from '../common/types/prisma-enums';

@ApiTags('Spots')
@ApiBearerAuth()
@Controller('spots')
export class SpotsController {
  constructor(private readonly spotsService: SpotsService) {}

  @Post('upload')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Upload de spot/anúncio (ADMIN)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
        name: { type: 'string' },
        advertiser: { type: 'string' },
        intervalMinutes: { type: 'number' },
        startsAt: { type: 'string', format: 'date-time' },
        endsAt: { type: 'string', format: 'date-time' },
      },
      required: ['file', 'name', 'advertiser'],
    },
  })
  @UseInterceptors(FileInterceptor('file', audioUploadOptions(20)))
  upload(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: CreateSpotDto,
  ) {
    return this.spotsService.upload(file, dto);
  }

  @Get()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Listar todos os spots (ADMIN)' })
  findAll() {
    return this.spotsService.findAll();
  }

  @Get('active')
  @Public()
  @ApiOperation({ summary: 'Listar spots ativos no período atual (PUBLIC)' })
  findActive() {
    return this.spotsService.findActive();
  }

  @Get(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Detalhe do spot (ADMIN)' })
  findOne(@Param('id') id: string) {
    return this.spotsService.findOne(id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Atualizar spot (ADMIN)' })
  update(@Param('id') id: string, @Body() dto: UpdateSpotDto) {
    return this.spotsService.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Remover spot (ADMIN)' })
  remove(@Param('id') id: string) {
    return this.spotsService.remove(id);
  }
}
