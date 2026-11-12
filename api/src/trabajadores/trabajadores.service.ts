import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ArchivosService } from '../archivos/archivos.service.js';
import { aFecha } from '../comun/fechas.js';
import { PrismaService } from '../comun/prisma.service.js';
import { CON_CERTS, DatosService, formaTrabajador } from '../datos/datos.service.js';
import { ArchivoDto, CrearTrabajadorDto, EditarTrabajadorDto, RenovarDto } from './trabajadores.dto.js';

const columnasArchivo = (a: ArchivoDto) => ({
  archivoNombre: a.nombre,
  archivoUrl: a.url ?? null,
  archivoPublicId: a.publicId ?? null,
});

@Injectable()
export class TrabajadoresService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly datos: DatosService,
    private readonly archivos: ArchivosService,
  ) {}

  /** Un operativo exige cargo y taladro existentes. */
  private async validarAsignacion(cargoId?: string | null, taladroId?: string | null) {
    if (!cargoId || !(await this.prisma.cargo.findUnique({ where: { id: cargoId } }))) {
      throw new BadRequestException('Un trabajador operativo requiere un cargo válido');
    }
    if (!taladroId || !(await this.prisma.taladro.findUnique({ where: { id: taladroId } }))) {
      throw new BadRequestException('Un trabajador operativo requiere un taladro válido');
    }
  }

  private async validarDocumentoLibre(documento: string) {
    if (await this.prisma.trabajador.findUnique({ where: { documento } })) {
      throw new ConflictException('Ya existe un trabajador con ese documento');
    }
  }

  async crear(dto: CrearTrabajadorDto) {
    const documento = dto.documento.trim();
    await this.validarDocumentoLibre(documento);

    // Un administrativo no lleva cargo, taladro ni certificaciones
    const operativo = dto.tipo === 'operativo';
    const certs = operativo ? (dto.certificaciones ?? []) : [];
    if (operativo) {
      await this.validarAsignacion(dto.cargoId, dto.taladroId);
      const ids = certs.map((c) => c.certId);
      if (new Set(ids).size !== ids.length) throw new BadRequestException('Hay certificaciones repetidas');
      if ((await this.prisma.certificacion.count({ where: { id: { in: ids } } })) !== ids.length) {
        throw new BadRequestException('Alguna de las certificaciones no existe en el catálogo');
      }
    }

    const trabajador = await this.prisma.trabajador.create({
      data: {
        nombre: dto.nombre.trim(),
        documento,
        tipo: dto.tipo,
        cargoId: operativo ? dto.cargoId : null,
        taladroId: operativo ? dto.taladroId : null,
        certificaciones: {
          create: certs.map((c) => ({
            certId: c.certId,
            fechaInicioVigencia: aFecha(c.fechaInicioVigencia),
            ...(c.archivo && columnasArchivo(c.archivo)),
          })),
        },
      },
      include: CON_CERTS,
    });
    await this.datos.invalidar();
    return formaTrabajador(trabajador);
  }

  async editar(id: string, dto: EditarTrabajadorDto) {
    const actual = await this.prisma.trabajador.findUnique({ where: { id } });
    if (!actual) throw new NotFoundException('Trabajador no encontrado');

    const documento = dto.documento?.trim();
    if (documento && documento !== actual.documento) await this.validarDocumentoLibre(documento);

    // Si queda como administrativo pierde cargo y taladro (sus certificaciones registradas se conservan)
    let cargoId: string | null = null;
    let taladroId: string | null = null;
    if ((dto.tipo ?? actual.tipo) === 'operativo') {
      cargoId = dto.cargoId ?? actual.cargoId;
      taladroId = dto.taladroId ?? actual.taladroId;
      await this.validarAsignacion(cargoId, taladroId);
    }

    const trabajador = await this.prisma.trabajador.update({
      where: { id },
      data: { nombre: dto.nombre?.trim(), documento, tipo: dto.tipo, cargoId, taladroId },
      include: CON_CERTS,
    });
    await this.datos.invalidar();
    return formaTrabajador(trabajador);
  }

  async eliminar(id: string) {
    const trabajador = await this.prisma.trabajador.findUnique({ where: { id }, include: CON_CERTS });
    if (!trabajador) throw new NotFoundException('Trabajador no encontrado');
    await this.prisma.trabajador.delete({ where: { id } }); // sus certificaciones se borran en cascada
    await this.datos.invalidar();
    for (const c of trabajador.certificaciones) await this.archivos.borrar(c.archivoPublicId);
    return { ok: true };
  }

  /** Registra o renueva una certificación del trabajador y reinicia su aviso de alertas. */
  async renovar(id: string, certId: string, dto: RenovarDto) {
    if (!(await this.prisma.trabajador.findUnique({ where: { id } }))) {
      throw new NotFoundException('Trabajador no encontrado');
    }
    if (!(await this.prisma.certificacion.findUnique({ where: { id: certId } }))) {
      throw new NotFoundException('Certificación no encontrada');
    }

    const clave = { trabajadorId_certId: { trabajadorId: id, certId } };
    const anterior = await this.prisma.certTrabajador.findUnique({ where: clave });
    const cambios = {
      fechaInicioVigencia: aFecha(dto.fechaInicioVigencia),
      ultimoEstadoNotificado: null,
      ...(dto.archivo && columnasArchivo(dto.archivo)), // sin archivo nuevo se conserva el anterior
    };
    await this.prisma.certTrabajador.upsert({
      where: clave,
      create: { trabajadorId: id, certId, ...cambios },
      update: cambios,
    });
    await this.datos.invalidar();

    if (dto.archivo && anterior?.archivoPublicId && anterior.archivoPublicId !== dto.archivo.publicId) {
      await this.archivos.borrar(anterior.archivoPublicId);
    }
    const trabajador = await this.prisma.trabajador.findUniqueOrThrow({ where: { id }, include: CON_CERTS });
    return formaTrabajador(trabajador);
  }
}
