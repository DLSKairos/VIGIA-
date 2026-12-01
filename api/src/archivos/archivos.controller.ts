import { Controller, Get, Header, Param, Post, StreamableFile, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Roles } from '../auth/decoradores.js';
import { ArchivosService, MAX_BYTES } from './archivos.service.js';

@Controller('archivos')
export class ArchivosController {
  constructor(private readonly archivos: ArchivosService) {}

  @Roles('admin', 'gestor')
  @Post()
  // Sin `storage` multer deja el archivo en memoria (buffer); el límite lo corta en 5 MB
  @UseInterceptors(FileInterceptor('archivo', { limits: { fileSize: MAX_BYTES, files: 1 } }))
  subir(@UploadedFile() archivo?: Express.Multer.File) {
    return this.archivos.subir(archivo);
  }

  // Exige sesión (cualquier rol): los certificados llevan datos personales
  @Get(':nombre')
  @Header('X-Content-Type-Options', 'nosniff')
  @Header('Cache-Control', 'private, no-store')
  async descargar(@Param('nombre') nombre: string) {
    const { contenido, tipo } = await this.archivos.leer(nombre);
    return new StreamableFile(contenido, { type: tipo, disposition: 'inline' });
  }
}
