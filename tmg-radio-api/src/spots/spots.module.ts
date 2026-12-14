import { Module } from '@nestjs/common';
import { SpotsController } from './spots.controller';
import { SpotsService } from './spots.service';
import { PrismaService } from '../prisma.service';
import { AzuraCastModule } from '../azuracast/azuracast.module';
import { SyncModule } from '../sync/sync.module';

@Module({
  imports: [AzuraCastModule, SyncModule],
  controllers: [SpotsController],
  providers: [SpotsService, PrismaService],
  exports: [SpotsService],
})
export class SpotsModule {}
