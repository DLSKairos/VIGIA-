import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { Roles, UsuarioActual } from '../auth/decoradores.js';
import type { Usuario } from '../generated/prisma/client.js';
import { CrearUsuarioDto, EditarUsuarioDto } from './usuarios.dto.js';
import { UsuariosService } from './usuarios.service.js';

@Roles('admin')
@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly usuarios: UsuariosService) {}

  @Get()
  listar() {
    return this.usuarios.listar();
  }

  @Post()
  crear(@Body() dto: CrearUsuarioDto) {
    return this.usuarios.crear(dto);
  }

  @Patch(':id')
  editar(@Param('id') id: string, @Body() dto: EditarUsuarioDto, @UsuarioActual() actual: Usuario) {
    return this.usuarios.editar(id, dto, actual.id);
  }
}
