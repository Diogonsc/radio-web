import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD, APP_FILTER } from '@nestjs/core';
import { ScheduleModule as NestScheduleModule } from '@nestjs/schedule';

import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { TracksModule } from './tracks/tracks.module';
import { PlaylistsModule } from './playlists/playlists.module';
import { SpotsModule } from './spots/spots.module';
import { ScheduleModule } from './schedule/schedule.module';
import { PodcastsModule } from './podcasts/podcasts.module';
import { AzuraCastModule } from './azuracast/azuracast.module';
import { SyncModule } from './sync/sync.module';
import { HealthModule } from './health/health.module';
import { validateEnv } from './common/env';

import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { Reflector } from '@nestjs/core';

@Module({
  imports: [
    // Configuração global das variáveis de ambiente
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
      validate: validateEnv,
    }),

    // Cron jobs (usado internamente pelo NestJS)
    NestScheduleModule.forRoot(),

    // Módulos de domínio
    AuthModule,
    UsersModule,
    TracksModule,
    PlaylistsModule,
    SpotsModule,
    ScheduleModule,
    PodcastsModule,
    AzuraCastModule,
    SyncModule,
    HealthModule,
  ],
  providers: [
    // Guard JWT aplicado globalmente — rotas públicas usam @Public()
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    // Guard de roles aplicado globalmente
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
    // Filtro global de exceções
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    Reflector,
  ],
})
export class AppModule {}
