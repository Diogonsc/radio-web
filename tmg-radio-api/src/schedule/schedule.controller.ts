import {
  Controller, Get, Post, Patch, Delete,
  Body, Param,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ScheduleService } from './schedule.service';
import { CreateScheduleDto, UpdateScheduleDto } from './dto/schedule.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Role } from '../common/types/prisma-enums';

@ApiTags('Schedule')
@ApiBearerAuth()
@Controller('schedule')
export class ScheduleController {
  constructor(private readonly scheduleService: ScheduleService) {}

  @Post()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Criar programa na grade (ADMIN)' })
  create(@Body() dto: CreateScheduleDto) {
    return this.scheduleService.create(dto);
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'Grade semanal agrupada por dia (PUBLIC)' })
  findAll() {
    return this.scheduleService.findAll();
  }

  @Get('week')
  @Public()
  @ApiOperation({ summary: 'Lista plana de toda a grade semanal (PUBLIC)' })
  findWeek() {
    return this.scheduleService.findWeek();
  }

  @Get('now')
  @Public()
  @ApiOperation({ summary: 'Programa no ar agora (PUBLIC)' })
  findNow() {
    return this.scheduleService.findNow();
  }

  @Get('next')
  @Public()
  @ApiOperation({ summary: 'Próximo programa (PUBLIC)' })
  findNext() {
    return this.scheduleService.findNext();
  }

  @Get(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Detalhe de um programa (ADMIN)' })
  findOne(@Param('id') id: string) {
    return this.scheduleService.findOne(id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Atualizar programa (ADMIN)' })
  update(@Param('id') id: string, @Body() dto: UpdateScheduleDto) {
    return this.scheduleService.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Remover programa da grade (ADMIN)' })
  remove(@Param('id') id: string) {
    return this.scheduleService.remove(id);
  }
}
