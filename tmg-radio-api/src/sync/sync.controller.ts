import { Controller, Get, Post } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SyncService } from './sync.service';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/types/prisma-enums';

@ApiTags('Sync')
@ApiBearerAuth()
@Controller('sync')
export class SyncController {
  constructor(private readonly sync: SyncService) {}

  @Get('status')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Status da sincronização com o AzuraCast (ADMIN)' })
  status() {
    return this.sync.getStatus();
  }

  @Post('run')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Forçar sincronização grade/spots com o AzuraCast (ADMIN)' })
  run() {
    return this.sync.syncAll();
  }
}
