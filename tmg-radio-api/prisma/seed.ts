import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { Role } from '../src/common/types/prisma-enums';

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME || 'Administrador TMG';

  if (!email || !password) {
    throw new Error('Defina ADMIN_EMAIL e ADMIN_PASSWORD no ambiente para rodar o seed. Nenhuma senha padrão é usada.');
  }
  if (password.length < 12) {
    throw new Error('ADMIN_PASSWORD deve ter pelo menos 12 caracteres.');
  }

  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) {
    console.log(`ℹ️  Admin já existe: ${email}`);
    return;
  }

  const hashed = await bcrypt.hash(password, 12);
  const admin = await prisma.user.create({
    data: { name, email, password: hashed, role: Role.ADMIN as any, isActive: true },
  });
  console.log(`✅ Admin criado: ${admin.name} <${admin.email}>`);
}

main()
  .catch((e) => { console.error('❌ Erro no seed:', e.message || e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
