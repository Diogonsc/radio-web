import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { Role } from '../src/common/types/prisma-enums';

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL || 'admin@tmgradio.com.br';
  const password = process.env.ADMIN_PASSWORD || 'Admin@123';
  const name = process.env.ADMIN_NAME || 'Administrador TMG';

  const exists = await prisma.user.findUnique({ where: { email } });

  if (exists) {
    console.log(`ℹ️  Admin já existe: ${email}`);
    return;
  }

  const hashed = await bcrypt.hash(password, 12);

  const admin = await prisma.user.create({
    data: {
      name,
      email,
      password: hashed,
      role: Role.ADMIN as any,
      isActive: true,
    },
  });

  console.log(`✅ Admin criado com sucesso!`);
  console.log(`   Nome:  ${admin.name}`);
  console.log(`   Email: ${admin.email}`);
  console.log(`\n⚠️  Altere a senha padrão após o primeiro login!`);
}

main()
  .catch((e) => { console.error('❌ Erro no seed:', e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
