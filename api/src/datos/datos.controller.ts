import { Controller, Get } from '@nestjs/common';
import { DatosService } from './datos.service.js';

@Controller('datos')
export class DatosController {
  constructor(private readonly datos: DatosService) {}

  @Get()
  instantanea() {
    return this.datos.instantanea();
  }
}
