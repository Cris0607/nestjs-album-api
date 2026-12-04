import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';

import { AppModule } from './app.module.js';
import { TypeOrmExceptionFilter } from './common/typeorm-exception.filter.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api');

  // Seguridad
  app.use(helmet());

  app.enableCors({
    origin:
      process.env.CORS_ORIGIN?.split(',') ??
      'http://localhost:4200',
  });

  // Validación global
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Manejo de errores de PostgreSQL
  app.useGlobalFilters(
    new TypeOrmExceptionFilter(),
  );

  await app.listen(process.env.PORT ?? 3000);
}

bootstrap();