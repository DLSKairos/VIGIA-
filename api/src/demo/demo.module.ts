import { Module } from '@nestjs/common';
import { ArchivosModule } from '../archivos/archivos.module.js';
import { DatosModule } from '../datos/datos.module.js';
import { DemoController } from './demo.controller.js';
import { SeedService } from './seed.service.js';

@Module({ imports: [DatosModule, ArchivosModule], controllers: [DemoController], providers: [SeedService] })
export class DemoModule {}
