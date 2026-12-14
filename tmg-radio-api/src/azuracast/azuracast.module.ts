import { Module } from '@nestjs/common';
import { AzuraCastService } from './azuracast.service';
import { NowPlayingController } from './nowplaying.controller';

@Module({
  controllers: [NowPlayingController],
  providers: [AzuraCastService],
  exports: [AzuraCastService],
})
export class AzuraCastModule {}
