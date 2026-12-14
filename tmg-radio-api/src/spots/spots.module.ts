import { Module } from '@nestjs/common';
import { SpotsController } from './spots.controller';
import { SpotsService } from './spots.service';
import { PrismaService } from '../prisma.service';
import { AzuraCastModule } from '../azuracast/azuracast.module';

@Module({
  imports: [AzuraCastModule],
  controllers: [SpotsController],
  providers: [SpotsService, PrismaService],
  exports: [SpotsService],
})
export class SpotsModule {}
