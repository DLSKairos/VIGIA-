import { Body, Controller, Delete, Param, Patch, Post, Put } from '@nestjs/common';
import { Roles } from '../auth/decoradores.js';
import { CrearTrabajadorDto, EditarTrabajadorDto, RenovarDto } from './trabajadores.dto.js';
import { TrabajadoresService } from './trabajadores.service.js';

@Roles('admin', 'gestor')
@Controller('trabajadores')
export class TrabajadoresController {
  constructor(private readonly trabajadores: TrabajadoresService) {}

  @Post()
  crear(@Body() dto: CrearTrabajadorDto) {
    return this.trabajadores.crear(dto);
  }

  @Patch(':id')
  editar(@Param('id') id: string, @Body() dto: EditarTrabajadorDto) {
    return this.trabajadores.editar(id, dto);
  }

  @Delete(':id')
  eliminar(@Param('id') id: string) {
    return this.trabajadores.eliminar(id);
  }

  @Put(':id/certificaciones/:certId')
  renovar(@Param('id') id: string, @Param('certId') certId: string, @Body() dto: RenovarDto) {
    return this.trabajadores.renovar(id, certId, dto);
  }
}
