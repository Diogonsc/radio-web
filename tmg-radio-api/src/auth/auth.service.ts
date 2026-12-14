import {
  Injectable,
  UnauthorizedException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma.service';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { LoginDto } from './dto/auth.dto';
import { sha256 } from '../common/crypto';

// Hash descartável para manter o tempo de resposta constante quando o
// e-mail não existe (evita enumeração de usuários por timing).
const DUMMY_HASH = '$2a$12$GNDfppNudaZr7huzothkXOOBpLpFY.4q2RTwY/MBAfre.uZwkJjJ6';

const MAX_FAILURES = 10;
const WINDOW_MS = 15 * 60 * 1000;

@Injectable()
export class AuthService {
  private readonly failures = new Map<string, { count: number; firstAt: number }>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async login(dto: LoginDto, ip = 'unknown') {
    const key = `${ip}:${dto.email.toLowerCase()}`;
    this.assertNotRateLimited(key);

    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    const passwordValid = await bcrypt.compare(dto.password, user?.password || DUMMY_HASH);

    if (!user || !user.isActive || !passwordValid) {
      this.registerFailure(key);
      throw new UnauthorizedException('Credenciais inválidas');
    }

    this.failures.delete(key);
    return this.generateTokens(user);
  }

  async refresh(refreshToken: string) {
    let payload: { sub: string; jti?: string };
    try {
      payload = this.jwt.verify(refreshToken, {
        secret: this.config.get<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Refresh token inválido ou expirado');
    }

    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: sha256(refreshToken) },
    });
    if (!stored || stored.userId !== payload.sub) {
      throw new UnauthorizedException('Refresh token inválido ou expirado');
    }
    if (stored.revokedAt) {
      // Reuso de token já rotacionado/revogado: possível roubo — revoga tudo.
      await this.revokeAllForUser(stored.userId);
      throw new UnauthorizedException('Refresh token inválido ou expirado');
    }
    if (stored.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('Refresh token inválido ou expirado');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, name: true, email: true, role: true, isActive: true },
    });
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Usuário não encontrado ou inativo');
    }

    const tokens = await this.generateTokens(user);
    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date(), replacedById: sha256(tokens.refresh_token) },
    });
    return tokens;
  }

  async logout(refreshToken?: string) {
    if (refreshToken) {
      await this.prisma.refreshToken
        .updateMany({
          where: { tokenHash: sha256(refreshToken), revokedAt: null },
          data: { revokedAt: new Date() },
        })
        .catch(() => undefined);
    }
    return { message: 'Sessão encerrada' };
  }

  async revokeAllForUser(userId: string) {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true, name: true, email: true, role: true,
        avatarUrl: true, bio: true, streamUsername: true, createdAt: true,
      },
    });
    if (!user) throw new UnauthorizedException('Usuário não encontrado');
    return user;
  }

  private assertNotRateLimited(key: string) {
    const entry = this.failures.get(key);
    if (!entry) return;
    if (Date.now() - entry.firstAt > WINDOW_MS) {
      this.failures.delete(key);
      return;
    }
    if (entry.count >= MAX_FAILURES) {
      throw new HttpException(
        'Muitas tentativas de login. Aguarde alguns minutos e tente novamente.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  private registerFailure(key: string) {
    const now = Date.now();
    const entry = this.failures.get(key);
    if (!entry || now - entry.firstAt > WINDOW_MS) {
      this.failures.set(key, { count: 1, firstAt: now });
    } else {
      entry.count += 1;
    }
    // Limpeza oportunista para o mapa não crescer sem limite.
    if (this.failures.size > 10000) {
      for (const [k, v] of this.failures) {
        if (now - v.firstAt > WINDOW_MS) this.failures.delete(k);
      }
    }
  }

  private async generateTokens(user: { id: string; email: string; role: string; name: string }) {
    const payload = { sub: user.id, email: user.email, role: user.role };
    const accessToken = this.jwt.sign(payload, {
      secret: this.config.get<string>('JWT_SECRET'),
      expiresIn: this.config.get<string>('JWT_EXPIRES_IN', '15m'),
    });
    const refreshToken = this.jwt.sign(
      { ...payload, jti: crypto.randomUUID() },
      {
        secret: this.config.get<string>('JWT_REFRESH_SECRET'),
        expiresIn: this.config.get<string>('JWT_REFRESH_EXPIRES_IN', '7d'),
      },
    );
    const decoded: any = this.jwt.decode(refreshToken);
    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: sha256(refreshToken),
        expiresAt: new Date((decoded?.exp || 0) * 1000),
      },
    });
    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    };
  }
}
