import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';
import { PrismaService } from '../prisma.service';
import { AzuraCastModule } from '../azuracast/azuracast.module';

@Module({
  imports: [AzuraCastModule],
  controllers: [HealthController],
  providers: [PrismaService],
})
export class HealthModule {}
