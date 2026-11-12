import { Module } from '@nestjs/common';
import { DatosController } from './datos.controller.js';
import { DatosService } from './datos.service.js';

@Module({ controllers: [DatosController], providers: [DatosService], exports: [DatosService] })
export class DatosModule {}
