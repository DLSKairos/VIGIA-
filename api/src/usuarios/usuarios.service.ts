import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../comun/prisma.service.js';
import { CrearUsuarioDto, EditarUsuarioDto } from './usuarios.dto.js';

// Nunca se devuelve el passwordHash
const CAMPOS = { id: true, nombre: true, email: true, rol: true, activo: true };

@Injectable()
export class UsuariosService {
  constructor(private readonly prisma: PrismaService) {}

  listar() {
    return this.prisma.usuario.findMany({ select: CAMPOS, orderBy: { createdAt: 'asc' } });
  }

  async crear(dto: CrearUsuarioDto) {
    const email = dto.email.trim().toLowerCase();
    if (await this.prisma.usuario.findUnique({ where: { email } })) {
      throw new ConflictException('Ya existe un usuario con ese correo');
    }
    return this.prisma.usuario.create({
      data: { nombre: dto.nombre.trim(), email, rol: dto.rol, passwordHash: await bcrypt.hash(dto.password, 10) },
      select: CAMPOS,
    });
  }

  async editar(id: string, dto: EditarUsuarioDto, actualId: string) {
    if (!(await this.prisma.usuario.findUnique({ where: { id } }))) {
      throw new NotFoundException('Usuario no encontrado');
    }
    if (id === actualId && (dto.activo === false || (dto.rol && dto.rol !== 'admin'))) {
      throw new BadRequestException('No puedes desactivarte ni quitarte el rol de administrador a ti mismo');
    }
    return this.prisma.usuario.update({
      where: { id },
      data: {
        nombre: dto.nombre?.trim(),
        rol: dto.rol,
        activo: dto.activo,
        passwordHash: dto.password ? await bcrypt.hash(dto.password, 10) : undefined,
      },
      select: CAMPOS,
    });
  }
}
