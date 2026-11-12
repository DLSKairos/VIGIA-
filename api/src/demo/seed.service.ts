import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { ArchivosService } from '../archivos/archivos.service.js';
import { aFecha, fechaInicioParaDiasRestantes, hoyColombia } from '../comun/fechas.js';
import { PrismaService } from '../comun/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { DatosService } from '../datos/datos.service.js';

// Mismos datos de ejemplo del frontend (src/data/seed)
const CERTIFICACIONES = [
  { id: 'c1', nombre: 'Alturas trabajador autorizado', tipo: 'ingreso', vigenciaMeses: 18 },
  { id: 'c2', nombre: 'Espacios confinados entrante', tipo: 'ingreso', vigenciaMeses: 36 },
  { id: 'c3', nombre: 'Espacios confinados nivel supervisor', tipo: 'ingreso', vigenciaMeses: 36 },
  { id: 'c4', nombre: 'Well control combinado', tipo: 'ingreso', vigenciaMeses: 24 },
  { id: 'c5', nombre: 'Brigadas integrales', tipo: 'permanencia', vigenciaMeses: 12 },
  { id: 'c6', nombre: 'Certificación de winches y manrider', tipo: 'permanencia', vigenciaMeses: 12 },
] as const;

const CARGOS = [
  { id: 'g1', nombre: 'Soldador', certs: ['c1', 'c2', 'c5'] },
  { id: 'g2', nombre: 'Jefe de equipo', certs: ['c1', 'c4', 'c3', 'c5', 'c6'] },
];

const TALADROS = [
  { id: 'rig-2501', nombre: 'Rig 2501' },
  { id: 'rig-3001', nombre: 'Rig 3001' },
  { id: 'rig-3003', nombre: 'Rig 3003' },
];

// certs: [certId, archivo, díasRestantesObjetivo?]. Sin objetivo = emitida hoy (vigente y holgada).
const TRABAJADORES: {
  id: string;
  nombre: string;
  documento: string;
  cargoId?: string;
  taladroId?: string;
  certs: [certId: string, archivo: string, diasRestantes?: number][];
}[] = [
  {
    id: 't1', nombre: 'Carlos Mendoza', documento: '1001234561', cargoId: 'g1', taladroId: 'rig-2501',
    certs: [['c1', 'alturas_carlos.pdf'], ['c2', 'espacios_confinados_carlos.pdf'], ['c5', 'brigadas_carlos.pdf']],
  },
  {
    id: 't2', nombre: 'Andrés Gaviria', documento: '1001234562', cargoId: 'g2', taladroId: 'rig-2501',
    certs: [
      ['c1', 'alturas_andres.pdf'], ['c3', 'espacios_supervisor_andres.pdf'], ['c4', 'well_control_andres.pdf'],
      ['c5', 'brigadas_andres.pdf', 25], // por vencer
      ['c6', 'winches_andres.pdf'],
    ],
  },
  {
    id: 't3', nombre: 'Julián Torres', documento: '1001234563', cargoId: 'g1', taladroId: 'rig-3001',
    certs: [
      ['c1', 'alturas_julian.pdf', 10], // crítico
      ['c2', 'espacios_confinados_julian.pdf'], ['c5', 'brigadas_julian.pdf'],
    ],
  },
  {
    id: 't4', nombre: 'Óscar Ramírez', documento: '1001234564', cargoId: 'g2', taladroId: 'rig-3001',
    certs: [
      ['c1', 'alturas_oscar.pdf'], ['c3', 'espacios_supervisor_oscar.pdf'],
      ['c4', 'well_control_oscar.pdf', -20], // vencida (ingreso) -> No apto
      ['c5', 'brigadas_oscar.pdf'], ['c6', 'winches_oscar.pdf'],
    ],
  },
  {
    // Le falta c2 (ingreso) a propósito -> No apto
    id: 't5', nombre: 'Diego Cárdenas', documento: '1001234565', cargoId: 'g1', taladroId: 'rig-3003',
    certs: [['c1', 'alturas_diego.pdf'], ['c5', 'brigadas_diego.pdf']],
  },
  { id: 't6', nombre: 'Laura Ríos', documento: '1001234566', certs: [] }, // administrativa
];

/** Datos iniciales: se usa al arrancar la app y en "Restablecer demo". */
@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger('Seed');

  constructor(
    private readonly prisma: PrismaService,
    private readonly datos: DatosService,
    private readonly archivos: ArchivosService,
  ) {}

  async onApplicationBootstrap() {
    if ((await this.prisma.usuario.count()) === 0) {
      const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
      if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
        this.logger.warn('No hay usuarios y faltan ADMIN_EMAIL / ADMIN_PASSWORD: no se creó el administrador');
      } else {
        await this.prisma.usuario.create({
          data: {
            email: ADMIN_EMAIL.trim().toLowerCase(),
            nombre: 'Administrador',
            rol: 'admin',
            passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 10),
          },
        });
        this.logger.log(`Administrador inicial creado: ${ADMIN_EMAIL}`);
      }
    }

    if (process.env.DEMO_MODE === 'true' && (await this.prisma.certificacion.count()) === 0) {
      await this.prisma.$transaction((tx) => this.sembrarEjemplo(tx));
      await this.datos.invalidar();
      this.logger.log('Datos de ejemplo sembrados');
    }
  }

  /** Borra trabajadores y catálogo y vuelve a sembrar. No toca usuarios ni suscripciones push. */
  async restablecer() {
    const conArchivo = await this.prisma.certTrabajador.findMany({
      where: { archivoPublicId: { not: null } },
      select: { archivoPublicId: true },
    });
    await this.prisma.$transaction(async (tx) => {
      await tx.trabajador.deleteMany(); // sus certificaciones caen en cascada
      await tx.cargo.deleteMany();
      await tx.certificacion.deleteMany();
      await tx.taladro.deleteMany();
      await this.sembrarEjemplo(tx);
    });
    await this.datos.invalidar();
    for (const c of conArchivo) await this.archivos.borrar(c.archivoPublicId);
  }

  private async sembrarEjemplo(tx: Prisma.TransactionClient) {
    const hoy = hoyColombia();
    await tx.certificacion.createMany({ data: CERTIFICACIONES.map((c) => ({ ...c })) });
    for (const { certs, ...cargo } of CARGOS) {
      await tx.cargo.create({ data: { ...cargo, certificaciones: { connect: certs.map((id) => ({ id })) } } });
    }
    await tx.taladro.createMany({ data: TALADROS });

    for (const { certs, ...t } of TRABAJADORES) {
      await tx.trabajador.create({
        data: {
          ...t,
          tipo: t.cargoId ? 'operativo' : 'administrativo',
          certificaciones: {
            create: certs.map(([certId, archivoNombre, diasRestantes]) => {
              const vigencia = CERTIFICACIONES.find((c) => c.id === certId)!.vigenciaMeses;
              return {
                certId,
                archivoNombre,
                // fechaInicio = (hoy + díasRestantesObjetivo) − vigenciaMeses
                fechaInicioVigencia:
                  diasRestantes === undefined ? aFecha(hoy) : fechaInicioParaDiasRestantes(hoy, vigencia, diasRestantes),
              };
            }),
          },
        },
      });
    }
  }
}
