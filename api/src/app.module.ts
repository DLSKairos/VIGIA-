import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller.js';
import { ArchivosModule } from './archivos/archivos.module.js';
import { AuthModule } from './auth/auth.module.js';
import { CatalogoModule } from './catalogo/catalogo.module.js';
import { ComunModule } from './comun/comun.module.js';
import { DatosModule } from './datos/datos.module.js';
import { DemoModule } from './demo/demo.module.js';
import { NotificacionesModule } from './notificaciones/notificaciones.module.js';
import { TrabajadoresModule } from './trabajadores/trabajadores.module.js';
import { UsuariosModule } from './usuarios/usuarios.module.js';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    ComunModule,
    AuthModule,
    UsuariosModule,
    DatosModule,
    CatalogoModule,
    TrabajadoresModule,
    ArchivosModule,
    NotificacionesModule,
    DemoModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
