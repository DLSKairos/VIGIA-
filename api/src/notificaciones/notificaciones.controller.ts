import { Body, Controller, Delete, HttpCode, Post } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsISO8601, IsNotEmpty, IsOptional, IsString, IsUrl, Matches, ValidateNested } from 'class-validator';
import { Roles, UsuarioActual } from '../auth/decoradores.js';
import { PrismaService } from '../comun/prisma.service.js';
import type { Usuario } from '../generated/prisma/client.js';
import { NotificacionesService } from './notificaciones.service.js';

class EjecutarDto {
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'La fecha debe tener el formato yyyy-MM-dd' })
  @IsISO8601({ strict: true }, { message: 'La fecha debe tener el formato yyyy-MM-dd' })
  fecha?: string;
}

class ClavesDto {
  @IsString({ message: 'Falta la clave p256dh de la suscripción' })
  @IsNotEmpty({ message: 'Falta la clave p256dh de la suscripción' })
  p256dh: string;

  @IsString({ message: 'Falta la clave auth de la suscripción' })
  @IsNotEmpty({ message: 'Falta la clave auth de la suscripción' })
  auth: string;
}

class EndpointDto {
  @IsUrl({ protocols: ['https'], require_protocol: true }, { message: 'El endpoint de la suscripción no es válido' })
  endpoint: string;
}

class SuscripcionDto extends EndpointDto {
  @IsNotEmpty({ message: 'Faltan las claves (keys) de la suscripción' })
  @ValidateNested()
  @Type(() => ClavesDto)
  keys: ClavesDto;
}

@Controller()
export class NotificacionesController {
  constructor(
    private readonly notificaciones: NotificacionesService,
    private readonly prisma: PrismaService,
  ) {}

  @Roles('admin')
  @Post('notificaciones/ejecutar')
  @HttpCode(200)
  ejecutar(@Body() dto: EjecutarDto) {
    // La fecha simulada solo se respeta en modo demo
    return this.notificaciones.ejecutar(process.env.DEMO_MODE === 'true' ? dto.fecha : undefined);
  }

  @Post('push/suscripciones')
  @HttpCode(200)
  async suscribir(@Body() dto: SuscripcionDto, @UsuarioActual() usuario: Usuario) {
    const datos = { usuarioId: usuario.id, p256dh: dto.keys.p256dh, auth: dto.keys.auth };
    await this.prisma.pushSuscripcion.upsert({
      where: { endpoint: dto.endpoint },
      create: { endpoint: dto.endpoint, ...datos },
      update: datos,
    });
    return { ok: true };
  }

  @Delete('push/suscripciones')
  async desuscribir(@Body() dto: EndpointDto, @UsuarioActual() usuario: Usuario) {
    await this.prisma.pushSuscripcion.deleteMany({ where: { endpoint: dto.endpoint, usuarioId: usuario.id } });
    return { ok: true };
  }
}
