import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { Response } from 'express';

/** Toda respuesta de error sale como { message: string } con el status HTTP adecuado. */
@Catch()
export class ErroresFilter implements ExceptionFilter {
  private readonly logger = new Logger('Errores');

  catch(error: any, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    let status = 500;
    let message = 'Error interno del servidor';

    if (error instanceof HttpException) {
      status = error.getStatus();
      const cuerpo = error.getResponse() as string | { message?: string | string[] };
      const texto = typeof cuerpo === 'string' ? cuerpo : cuerpo.message;
      message = Array.isArray(texto) ? texto.join('. ') : (texto ?? error.message);
      if (status === 413) {
        status = 400;
        message = 'El archivo supera el tamaño máximo de 5 MB';
      } else if (status === 404 && message.startsWith('Cannot ')) {
        message = 'Ruta no encontrada';
      } else if (status === 400 && message.includes(' JSON ')) {
        message = 'El cuerpo de la solicitud no es un JSON válido'; // error del parser de Express
      }
    } else if (error?.status >= 400 && error?.status < 500) {
      // Errores del parser de Express (JSON mal formado, cuerpo demasiado grande, ...)
      status = error.status;
      message = 'Solicitud inválida';
    } else {
      this.logger.error(error?.stack ?? error);
    }

    res.status(status).json({ message });
  }
}
