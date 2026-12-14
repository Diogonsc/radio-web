import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreateScheduleDto, UpdateScheduleDto } from './dto/schedule.dto';
import { nowInRadioTimezone } from '../common/timezone';
import { SyncService } from '../sync/sync.service';
import { Optional } from '@nestjs/common';

const DAY_NAMES = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

@Injectable()
export class ScheduleService {
  constructor(private readonly prisma: PrismaService, @Optional() private readonly sync?: SyncService) {}

  async create(dto: CreateScheduleDto) {
    await this.validateNoConflict(dto.dayOfWeek, dto.startTime, dto.endTime);

    if (dto.djId) {
      const dj = await this.prisma.user.findUnique({ where: { id: dto.djId } });
      if (!dj) throw new NotFoundException('DJ não encontrado');
    }

    const created = await this.prisma.schedule.create({
      data: {
        ...dto,
        overrideDate: dto.overrideDate ? new Date(dto.overrideDate) : null,
        isRecurring: dto.isRecurring ?? true,
      },
      include: { dj: { select: { id: true, name: true, avatarUrl: true } } },
    });
    this.sync?.triggerAsync();
    return created;
  }

  async findAll() {
    const schedules = await this.prisma.schedule.findMany({
      where: { isActive: true },
      include: { dj: { select: { id: true, name: true, avatarUrl: true } } },
      orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
    });

    // Agrupa por dia da semana para facilitar o front
    const grouped = Array.from({ length: 7 }, (_, i) => ({
      dayOfWeek: i,
      dayName: DAY_NAMES[i],
      programs: schedules.filter((s) => s.dayOfWeek === i),
    }));

    return grouped;
  }

  async findWeek() {
    return this.prisma.schedule.findMany({
      where: { isActive: true },
      include: { dj: { select: { id: true, name: true, avatarUrl: true } } },
      orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
    });
  }

  async findNow() {
    const { dayOfWeek: day, time } = nowInRadioTimezone();

    const programs = await this.prisma.schedule.findMany({
      where: {
        isActive: true,
        dayOfWeek: day,
        startTime: { lte: time },
        endTime: { gt: time },
      },
      include: { dj: { select: { id: true, name: true, avatarUrl: true } } },
    });

    return programs[0] || null;
  }

  async findNext() {
    const { dayOfWeek: day, time } = nowInRadioTimezone();

    // Tenta encontrar próximo no mesmo dia
    let next = await this.prisma.schedule.findFirst({
      where: {
        isActive: true,
        dayOfWeek: day,
        startTime: { gt: time },
      },
      include: { dj: { select: { id: true, name: true, avatarUrl: true } } },
      orderBy: { startTime: 'asc' },
    });

    // Se não tiver hoje, busca nos próximos dias da semana
    if (!next) {
      for (let i = 1; i <= 7; i++) {
        const nextDay = (day + i) % 7;
        next = await this.prisma.schedule.findFirst({
          where: { isActive: true, dayOfWeek: nextDay },
          include: { dj: { select: { id: true, name: true, avatarUrl: true } } },
          orderBy: { startTime: 'asc' },
        });
        if (next) break;
      }
    }

    return next || null;
  }

  async findOne(id: string) {
    const schedule = await this.prisma.schedule.findUnique({
      where: { id },
      include: { dj: { select: { id: true, name: true, avatarUrl: true } } },
    });
    if (!schedule) throw new NotFoundException('Programa não encontrado');
    return schedule;
  }

  async update(id: string, dto: UpdateScheduleDto) {
    await this.findOne(id);

    if (dto.dayOfWeek !== undefined && dto.startTime && dto.endTime) {
      await this.validateNoConflict(dto.dayOfWeek, dto.startTime, dto.endTime, id);
    }

    const updated = await this.prisma.schedule.update({
      where: { id },
      data: {
        ...dto,
        overrideDate: dto.overrideDate ? new Date(dto.overrideDate) : undefined,
      },
      include: { dj: { select: { id: true, name: true, avatarUrl: true } } },
    });
    this.sync?.triggerAsync();
    return updated;
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.schedule.update({
      where: { id },
      data: { isActive: false },
    });
    this.sync?.triggerAsync();
    return { message: 'Programa removido da grade' };
  }

  private async validateNoConflict(
    dayOfWeek: number,
    startTime: string,
    endTime: string,
    excludeId?: string,
  ) {
    if (startTime >= endTime) {
      throw new BadRequestException('Horário de início deve ser anterior ao fim');
    }

    const conflicts = await this.prisma.schedule.findMany({
      where: {
        isActive: true,
        dayOfWeek,
        id: excludeId ? { not: excludeId } : undefined,
        OR: [
          { startTime: { gte: startTime, lt: endTime } },
          { endTime: { gt: startTime, lte: endTime } },
          { AND: [{ startTime: { lte: startTime } }, { endTime: { gte: endTime } }] },
        ],
      },
    });

    if (conflicts.length > 0) {
      throw new BadRequestException(
        `Conflito de horário com o programa "${conflicts[0].title}" (${conflicts[0].startTime}–${conflicts[0].endTime})`,
      );
    }
  }
}
