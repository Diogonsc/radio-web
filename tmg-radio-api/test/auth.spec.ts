import { AuthService } from '../src/auth/auth.service';
import * as bcrypt from 'bcryptjs';
import { sha256 } from '../src/common/crypto';

function makeService(user: any) {
  const tokens = new Map<string, any>();
  const prisma: any = {
    user: { findUnique: jest.fn(async ({ where }: any) => (where.email === user?.email || where.id === user?.id ? user : null)) },
    refreshToken: {
      create: jest.fn(async ({ data }: any) => { tokens.set(data.tokenHash, { id: data.tokenHash, ...data, revokedAt: null }); }),
      findUnique: jest.fn(async ({ where }: any) => tokens.get(where.tokenHash) || null),
      update: jest.fn(async ({ where, data }: any) => { Object.assign(tokens.get(where.id), data); }),
      updateMany: jest.fn(async ({ where, data }: any) => {
        for (const t of tokens.values()) {
          if ((where.userId ? t.userId === where.userId : t.tokenHash === where.tokenHash) && !t.revokedAt) Object.assign(t, data);
        }
      }),
    },
  };
  const jwt: any = {
    sign: jest.fn((payload: any, opts: any) => `${opts.secret}:${payload.sub}:${payload.jti || 'access'}`),
    verify: jest.fn((token: string) => ({ sub: token.split(':')[1] })),
    decode: jest.fn(() => ({ exp: Math.floor(Date.now() / 1000) + 3600 })),
  };
  const config: any = { get: (k: string, d?: any) => ({ JWT_SECRET: 'a'.repeat(40), JWT_REFRESH_SECRET: 'b'.repeat(40) } as any)[k] || d };
  return { service: new AuthService(prisma, jwt, config), prisma, tokens };
}

describe('AuthService', () => {
  it('login válido emite tokens e persiste hash do refresh', async () => {
    const user = { id: 'u1', name: 'Admin', email: 'a@b.com', role: 'ADMIN', isActive: true, password: await bcrypt.hash('senha-certa-123', 4) };
    const { service, tokens } = makeService(user);
    const result: any = await service.login({ email: 'a@b.com', password: 'senha-certa-123' } as any, '1.2.3.4');
    expect(result.access_token).toBeTruthy();
    expect(tokens.has(sha256(result.refresh_token))).toBe(true);
    expect([...tokens.keys()][0]).not.toContain(result.refresh_token);
  });

  it('e-mail inexistente e senha errada têm a mesma resposta', async () => {
    const user = { id: 'u1', name: 'Admin', email: 'a@b.com', role: 'ADMIN', isActive: true, password: await bcrypt.hash('senha-certa-123', 4) };
    const { service } = makeService(user);
    await expect(service.login({ email: 'x@b.com', password: 'qualquer' } as any)).rejects.toThrow('Credenciais inválidas');
    await expect(service.login({ email: 'a@b.com', password: 'errada' } as any)).rejects.toThrow('Credenciais inválidas');
  });

  it('rate limit bloqueia após 10 falhas', async () => { // bcrypt custo 12 x10
    const { service } = makeService(null);
    for (let i = 0; i < 10; i++) {
      await expect(service.login({ email: 'a@b.com', password: 'x' } as any, '9.9.9.9')).rejects.toThrow('Credenciais inválidas');
    }
    await expect(service.login({ email: 'a@b.com', password: 'x' } as any, '9.9.9.9')).rejects.toThrow(/Muitas tentativas/);
  }, 30000);

  it('refresh rotaciona e reuso revoga todas as sessões', async () => {
    const user = { id: 'u1', name: 'Admin', email: 'a@b.com', role: 'ADMIN', isActive: true, password: await bcrypt.hash('senha-certa-123', 4) };
    const { service, tokens } = makeService(user);
    const first: any = await service.login({ email: 'a@b.com', password: 'senha-certa-123' } as any);
    const second: any = await service.refresh(first.refresh_token);
    expect(second.refresh_token).not.toBe(first.refresh_token);
    await expect(service.refresh(first.refresh_token)).rejects.toThrow(/inválido/);
    // reuso revogou também o token novo
    expect([...tokens.values()].every((t) => t.revokedAt)).toBe(true);
  });

  it('logout revoga o refresh', async () => {
    const user = { id: 'u1', name: 'Admin', email: 'a@b.com', role: 'ADMIN', isActive: true, password: await bcrypt.hash('senha-certa-123', 4) };
    const { service } = makeService(user);
    const first: any = await service.login({ email: 'a@b.com', password: 'senha-certa-123' } as any);
    await service.logout(first.refresh_token);
    await expect(service.refresh(first.refresh_token)).rejects.toThrow(/inválido/);
  });
});
