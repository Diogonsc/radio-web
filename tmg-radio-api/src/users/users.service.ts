import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AzuraCastService } from '../azuracast/azuracast.service';
import { CreateUserDto, UpdateUserDto } from './dto/users.dto';
import { Role } from '../common/types/prisma-enums';
import * as bcrypt from 'bcryptjs';
import { encryptSecret, decryptSecret } from '../common/crypto';

const USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  avatarUrl: true,
  bio: true,
  streamUsername: true,
  azuracastStreamerId: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
};

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly azuracast: AzuraCastService,
  ) {}

  async create(dto: CreateUserDto) {
    const exists = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (exists) {
      throw new ConflictException('E-mail já cadastrado');
    }

    const hashed = await bcrypt.hash(dto.password, 12);

    // Se for DJ, provisiona streamer no AzuraCast
    let azuracastStreamerId: number | null = null;
    let streamPassword: string | null = null;
    let streamUsername: string | null = null;

    if (dto.role === Role.DJ || !dto.role) {
      const username = dto.email.split('@')[0].replace(/[^a-z0-9]/gi, '_');
      try {
        const streamer = await this.azuracast.createStreamer(
          dto.name,
          username,
        );
        azuracastStreamerId = streamer.id;
        streamPassword = streamer.generatedPassword ? encryptSecret(streamer.generatedPassword) : null;
        streamUsername = streamer.streamer_username;
      } catch (err) {
        // Provisiona o usuário mesmo se AzuraCast falhar (configurar depois)
        console.warn('Aviso: falha ao provisionar streamer no AzuraCast', err.message);
      }
    }

    const user = await this.prisma.user.create({
      data: {
        name: dto.name,
        email: dto.email,
        password: hashed,
        role: dto.role || Role.DJ,
        bio: dto.bio,
        azuracastStreamerId,
        streamPassword,
        streamUsername,
      },
      select: USER_SELECT,
    });

    return user;
  }

  async findAll() {
    return this.prisma.user.findMany({
      select: USER_SELECT,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: USER_SELECT,
    });
    if (!user) throw new NotFoundException('Usuário não encontrado');
    return user;
  }

  async update(id: string, dto: UpdateUserDto) {
    await this.findOne(id);

    const data: any = { ...dto };

    if (dto.password) {
      data.password = await bcrypt.hash(dto.password, 12);
    }

    if (dto.email) {
      const exists = await this.prisma.user.findFirst({
        where: { email: dto.email, NOT: { id } },
      });
      if (exists) throw new ConflictException('E-mail já em uso por outro usuário');
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data,
      select: USER_SELECT,
    });
    if (dto.password) {
      // Troca de senha invalida todas as sessões (refresh tokens).
      await this.prisma.refreshToken.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      }).catch(() => undefined);
    }
    return updated;
  }

  async deactivate(id: string) {
    const user = await this.findOne(id);

    // Desativa streamer no AzuraCast
    if (user.azuracastStreamerId) {
      try {
        await this.azuracast.updateStreamer(user.azuracastStreamerId, {
          is_active: false,
        });
      } catch (e) {
        console.warn('Aviso: não foi possível desativar streamer no AzuraCast');
      }
    }

    await this.prisma.refreshToken.updateMany({
      where: { userId: id, revokedAt: null },
      data: { revokedAt: new Date() },
    }).catch(() => undefined);
    return this.prisma.user.update({
      where: { id },
      data: { isActive: false },
      select: USER_SELECT,
    });
  }

  async remove(id: string) {
    const user = await this.findOne(id);

    // Remove streamer do AzuraCast
    if (user.azuracastStreamerId) {
      try {
        await this.azuracast.deleteStreamer(user.azuracastStreamerId);
      } catch (e) {
        console.warn('Aviso: não foi possível deletar streamer no AzuraCast');
      }
    }

    await this.prisma.user.delete({ where: { id } });
    return { message: 'Usuário removido com sucesso' };
  }

  async getStreamCredentials(id: string, requesterId: string, requesterRole: string) {
    // DJ só pode ver as próprias credenciais
    if (requesterRole !== Role.ADMIN && requesterId !== id) {
      throw new ForbiddenException('Acesso negado');
    }

    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        streamUsername: true,
        streamPassword: true,
        azuracastStreamerId: true,
      },
    });

    if (!user) throw new NotFoundException('Usuário não encontrado');

    const config = await this.azuracast.getStationInfo().catch(() => ({})) as any;

    return {
      server: process.env.AZURACAST_URL || '',
      mountPoint: '/live',
      streamUsername: user.streamUsername,
      streamPassword: decryptSecret(user.streamPassword),
      port: 8000,
      stationName: config?.name || 'TMG Rádio Web',
    };
  }
}
