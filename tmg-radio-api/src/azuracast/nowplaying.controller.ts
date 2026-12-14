import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { AzuraCastService } from '../azuracast/azuracast.service';
import { Public } from '../common/decorators/public.decorator';

@ApiTags('Now Playing')
@Controller('nowplaying')
export class NowPlayingController {
  constructor(private readonly azuracast: AzuraCastService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Retorna música/programa atual ao vivo (PUBLIC)' })
  getNowPlaying() {
    return this.azuracast.getNowPlaying();
  }

  @Get('history')
  @Public()
  @ApiOperation({ summary: 'Histórico das últimas músicas tocadas (PUBLIC)' })
  @ApiQuery({ name: 'rows', required: false, description: 'Quantidade de registros (default 10)' })
  getHistory(@Query('rows') rows = '10') {
    return this.azuracast.getSongHistory(parseInt(rows));
  }
}
