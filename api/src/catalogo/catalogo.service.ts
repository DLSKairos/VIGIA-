import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../comun/prisma.service.js';
import { CON_REQUERIDAS, DatosService, formaCargo } from '../datos/datos.service.js';
import {
  CrearCargoDto,
  CrearCertificacionDto,
  EditarCargoDto,
  EditarCertificacionDto,
  TaladroDto,
} from './catalogo.dto.js';

/** Parametrización: cargos, certificaciones y taladros. Toda escritura invalida el caché de /datos. */
@Injectable()
export class CatalogoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly datos: DatosService,
  ) {}

  // ---- Cargos ----

  private async validarCertificaciones(ids: string[]) {
    const existentes = await this.prisma.certificacion.count({ where: { id: { in: ids } } });
    if (existentes !== ids.length) throw new BadRequestException('Alguna de las certificaciones requeridas no existe');
  }

  async crearCargo(dto: CrearCargoDto) {
    await this.validarCertificaciones(dto.certificacionesRequeridas);
    const cargo = await this.prisma.cargo.create({
      data: {
        nombre: dto.nombre.trim(),
        certificaciones: { connect: dto.certificacionesRequeridas.map((id) => ({ id })) },
      },
      include: CON_REQUERIDAS,
    });
    await this.datos.invalidar();
    return formaCargo(cargo);
  }

  async editarCargo(id: string, dto: EditarCargoDto) {
    if (!(await this.prisma.cargo.findUnique({ where: { id } }))) throw new NotFoundException('Cargo no encontrado');
    if (dto.certificacionesRequeridas) await this.validarCertificaciones(dto.certificacionesRequeridas);
    const cargo = await this.prisma.cargo.update({
      where: { id },
      data: {
        nombre: dto.nombre?.trim(),
        certificaciones: dto.certificacionesRequeridas && {
          set: dto.certificacionesRequeridas.map((certId) => ({ id: certId })),
        },
      },
      include: CON_REQUERIDAS,
    });
    await this.datos.invalidar();
    return formaCargo(cargo);
  }

  async eliminarCargo(id: string) {
    if (!(await this.prisma.cargo.findUnique({ where: { id } }))) throw new NotFoundException('Cargo no encontrado');
    const enUso = await this.prisma.trabajador.count({ where: { cargoId: id } });
    if (enUso) throw new ConflictException(`No se puede eliminar: hay ${enUso} trabajador(es) con este cargo`);
    await this.prisma.cargo.delete({ where: { id } });
    await this.datos.invalidar();
    return { ok: true };
  }

  // ---- Certificaciones ----

  async crearCertificacion(dto: CrearCertificacionDto) {
    const cert = await this.prisma.certificacion.create({ data: { ...dto, nombre: dto.nombre.trim() } });
    await this.datos.invalidar();
    return cert;
  }

  async editarCertificacion(id: string, dto: EditarCertificacionDto) {
    if (!(await this.prisma.certificacion.findUnique({ where: { id } }))) {
      throw new NotFoundException('Certificación no encontrada');
    }
    const cert = await this.prisma.certificacion.update({
      where: { id },
      data: { ...dto, nombre: dto.nombre?.trim() },
    });
    await this.datos.invalidar();
    return cert;
  }

  async eliminarCertificacion(id: string) {
    const cert = await this.prisma.certificacion.findUnique({
      where: { id },
      include: { _count: { select: { registros: true, cargos: true } } },
    });
    if (!cert) throw new NotFoundException('Certificación no encontrada');
    if (cert._count.registros) {
      throw new ConflictException(
        `No se puede eliminar: ${cert._count.registros} trabajador(es) tienen registrada esta certificación`,
      );
    }
    if (cert._count.cargos) {
      throw new ConflictException(`No se puede eliminar: ${cert._count.cargos} cargo(s) requieren esta certificación`);
    }
    await this.prisma.certificacion.delete({ where: { id } });
    await this.datos.invalidar();
    return { ok: true };
  }

  // ---- Taladros ----

  async crearTaladro(dto: TaladroDto) {
    const taladro = await this.prisma.taladro.create({ data: { nombre: dto.nombre.trim() } });
    await this.datos.invalidar();
    return taladro;
  }

  async editarTaladro(id: string, dto: TaladroDto) {
    if (!(await this.prisma.taladro.findUnique({ where: { id } }))) throw new NotFoundException('Taladro no encontrado');
    const taladro = await this.prisma.taladro.update({ where: { id }, data: { nombre: dto.nombre.trim() } });
    await this.datos.invalidar();
    return taladro;
  }

  async eliminarTaladro(id: string) {
    if (!(await this.prisma.taladro.findUnique({ where: { id } }))) throw new NotFoundException('Taladro no encontrado');
    const enUso = await this.prisma.trabajador.count({ where: { taladroId: id } });
    if (enUso) throw new ConflictException(`No se puede eliminar: hay ${enUso} trabajador(es) asignados a este taladro`);
    await this.prisma.taladro.delete({ where: { id } });
    await this.datos.invalidar();
    return { ok: true };
  }
}
