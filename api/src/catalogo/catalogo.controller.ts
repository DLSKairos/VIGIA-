import { Body, Controller, Delete, Param, Patch, Post } from '@nestjs/common';
import { Roles } from '../auth/decoradores.js';
import {
  CrearCargoDto,
  CrearCertificacionDto,
  EditarCargoDto,
  EditarCertificacionDto,
  TaladroDto,
} from './catalogo.dto.js';
import { CatalogoService } from './catalogo.service.js';

@Roles('admin')
@Controller()
export class CatalogoController {
  constructor(private readonly catalogo: CatalogoService) {}

  @Post('cargos')
  crearCargo(@Body() dto: CrearCargoDto) {
    return this.catalogo.crearCargo(dto);
  }

  @Patch('cargos/:id')
  editarCargo(@Param('id') id: string, @Body() dto: EditarCargoDto) {
    return this.catalogo.editarCargo(id, dto);
  }

  @Delete('cargos/:id')
  eliminarCargo(@Param('id') id: string) {
    return this.catalogo.eliminarCargo(id);
  }

  @Post('certificaciones')
  crearCertificacion(@Body() dto: CrearCertificacionDto) {
    return this.catalogo.crearCertificacion(dto);
  }

  @Patch('certificaciones/:id')
  editarCertificacion(@Param('id') id: string, @Body() dto: EditarCertificacionDto) {
    return this.catalogo.editarCertificacion(id, dto);
  }

  @Delete('certificaciones/:id')
  eliminarCertificacion(@Param('id') id: string) {
    return this.catalogo.eliminarCertificacion(id);
  }

  @Post('taladros')
  crearTaladro(@Body() dto: TaladroDto) {
    return this.catalogo.crearTaladro(dto);
  }

  @Patch('taladros/:id')
  editarTaladro(@Param('id') id: string, @Body() dto: TaladroDto) {
    return this.catalogo.editarTaladro(id, dto);
  }

  @Delete('taladros/:id')
  eliminarTaladro(@Param('id') id: string) {
    return this.catalogo.eliminarTaladro(id);
  }
}
