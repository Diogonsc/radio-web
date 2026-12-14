// Stub do @prisma/client para testes unitários (sem banco/engine).
export class PrismaClient {
  [key: string]: any;
  async $connect() {}
  async $disconnect() {}
}
