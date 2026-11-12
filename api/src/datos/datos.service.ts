import { Injectable } from '@nestjs/common';
import { aTexto } from '../comun/fechas.js';
import { PrismaService } from '../comun/prisma.service.js';
import { RedisService } from '../comun/redis.service.js';
import type { Cargo, CertTrabajador, Trabajador } from '../generated/prisma/client.js';

const CLAVE = 'vigia:datos';
const TTL_SEGUNDOS = 300;

// `include` que necesitan las funciones forma* de abajo
export const CON_REQUERIDAS = { certificaciones: { select: { id: true }, orderBy: { nombre: 'asc' } } } as const;
export const CON_CERTS = { certificaciones: { orderBy: { cert: { nombre: 'asc' } } } } as const;

// Orden alfabético en español (en la BD "Óscar" quedaría después de la Z)
const porNombre = (a: { nombre: string }, b: { nombre: string }) => a.nombre.localeCompare(b.nombre, 'es');

/** Cargo en la forma del frontend. */
export function formaCargo(cargo: Cargo & { certificaciones: { id: string }[] }) {
  return { id: cargo.id, nombre: cargo.nombre, certificacionesRequeridas: cargo.certificaciones.map((c) => c.id) };
}

/** Trabajador en la forma del frontend (sin nulls: los opcionales se omiten). */
export function formaTrabajador(t: Trabajador & { certificaciones: CertTrabajador[] }) {
  return {
    id: t.id,
    nombre: t.nombre,
    documento: t.documento,
    tipo: t.tipo,
    ...(t.cargoId && { cargoId: t.cargoId }),
    ...(t.taladroId && { taladroId: t.taladroId }),
    certificaciones: t.certificaciones.map((c) => ({
      certId: c.certId,
      fechaInicioVigencia: aTexto(c.fechaInicioVigencia),
      ...(c.archivoNombre && {
        archivo: { nombre: c.archivoNombre, ...(c.archivoUrl && { url: c.archivoUrl }) },
      }),
    })),
  };
}

@Injectable()
export class DatosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  /** Instantánea completa para el frontend, cacheada en Redis. */
  async instantanea() {
    const enCache = await this.redis.get(CLAVE);
    if (enCache) return JSON.parse(enCache);

    const [cargos, certificaciones, taladros, trabajadores] = await Promise.all([
      this.prisma.cargo.findMany({ include: CON_REQUERIDAS }),
      this.prisma.certificacion.findMany(),
      this.prisma.taladro.findMany(),
      this.prisma.trabajador.findMany({ include: CON_CERTS }),
    ]);
    const datos = {
      cargos: cargos.sort(porNombre).map(formaCargo),
      certificaciones: certificaciones.sort(porNombre),
      taladros: taladros.sort(porNombre),
      trabajadores: trabajadores.sort(porNombre).map(formaTrabajador),
    };
    await this.redis.set(CLAVE, JSON.stringify(datos), 'EX', TTL_SEGUNDOS);
    return datos;
  }

  /** Llamar después de CUALQUIER escritura de catálogo o trabajadores. */
  async invalidar() {
    await this.redis.del(CLAVE);
  }
}
