import { Module } from '@nestjs/common';
import { DatosModule } from '../datos/datos.module.js';
import { CatalogoController } from './catalogo.controller.js';
import { CatalogoService } from './catalogo.service.js';

@Module({ imports: [DatosModule], controllers: [CatalogoController], providers: [CatalogoService] })
export class CatalogoModule {}
