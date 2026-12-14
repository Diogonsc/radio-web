import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import helmet from 'helmet';
import * as express from 'express';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.set('trust proxy', 1); // atrás do nginx: req.ip real p/ rate limit
  expressApp.disable('x-powered-by');

  // ─── Prefixo global da API ────────────────────────────────────
  app.setGlobalPrefix('api');

  // ─── CORS ─────────────────────────────────────────────────────
  app.enableCors({
    origin: process.env.CORS_ORIGIN?.split(',') || [
      'http://localhost:3000',
      'http://localhost:3001',
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  // ─── Validação global (class-validator) ───────────────────────
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,          // remove campos não declarados no DTO
      forbidNonWhitelisted: false,
      transform: true,          // converte tipos automaticamente
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // ─── Swagger ──────────────────────────────────────────────────
  if (process.env.NODE_ENV !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('TMG Rádio Web — API')
      .setDescription(
        'API completa da plataforma TMG Rádio Web. ' +
        'Gerencie músicas, playlists, spots, programação, podcasts e DJs.',
      )
      .setVersion('1.0.0')
      .addBearerAuth()
      .addTag('Auth', 'Autenticação e sessão')
      .addTag('Users', 'Gestão de DJs e administradores')
      .addTag('Tracks', 'Biblioteca de músicas')
      .addTag('Playlists', 'Playlists e rotação musical')
      .addTag('Spots', 'Anúncios e vinhetas')
      .addTag('Schedule', 'Grade de programação')
      .addTag('Podcasts', 'Episódios e feed RSS')
      .addTag('Now Playing', 'Stream ao vivo e histórico')
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document, {
      swaggerOptions: {
        persistAuthorization: true,
        tagsSorter: 'alpha',
      },
    });

    console.log(`📖 Swagger: http://localhost:${process.env.PORT || 3001}/api/docs`);
  }

  const port = process.env.PORT || 3001;
  await app.listen(port);

  console.log(`🎙️  TMG Rádio API rodando em: http://localhost:${port}/api`);
  console.log(`🌍  Ambiente: ${process.env.NODE_ENV || 'development'}`);
}

bootstrap();
