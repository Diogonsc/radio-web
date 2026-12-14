import { Module } from '@nestjs/common';
import { SyncService } from './sync.service';
import { SyncController } from './sync.controller';
import { PrismaService } from '../prisma.service';
import { AzuraCastModule } from '../azuracast/azuracast.module';

@Module({
  imports: [AzuraCastModule],
  controllers: [SyncController],
  providers: [SyncService, PrismaService],
  exports: [SyncService],
})
export class SyncModule {}
