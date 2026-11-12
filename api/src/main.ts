import 'reflect-metadata';
import { BadRequestException, ValidationError, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ErroresFilter } from './comun/errores.filter.js';

for (const variable of ['DATABASE_URL', 'REDIS_URL', 'JWT_SECRET']) {
  if (!process.env[variable]) throw new Error(`Falta la variable de entorno ${variable}`);
}

const mensajes = (errores: ValidationError[]): string[] =>
  errores.flatMap((e) => [...Object.values(e.constraints ?? {}), ...mensajes(e.children ?? [])]);

const app = await NestFactory.create(AppModule);
app.setGlobalPrefix('api');
app.enableCors(); // la sesión va por header Authorization (sin cookies), así que CORS abierto es seguro
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,
    transform: true,
    // Un solo string con todos los mensajes (también los de objetos anidados), sin repetidos
    exceptionFactory: (errores) => new BadRequestException([...new Set(mensajes(errores))].join('. ')),
  }),
);
app.useGlobalFilters(new ErroresFilter());
app.enableShutdownHooks();
await app.listen(process.env.PORT ?? 3000);
