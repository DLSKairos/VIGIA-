import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { v2 as cloudinary } from 'cloudinary';
import { randomBytes } from 'node:crypto';
import { createReadStream, existsSync } from 'node:fs';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';

export const MAX_BYTES = 5 * 1024 * 1024;

const DIRECTORIO = resolve('uploads');
// Nombre local: 32 hex aleatorios + extensión. También protege contra rutas tipo "../".
const NOMBRE_LOCAL = /^[a-f0-9]{32}\.(pdf|jpg|png|webp)$/;
const MIME: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

/** Extensión según el contenido real del archivo (no se confía en el mimetype que manda el cliente). */
function extensionPorContenido(b: Buffer): string | null {
  if (b.subarray(0, 5).toString('latin1') === '%PDF-') return '.pdf';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return '.jpg';
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return '.png';
  if (b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP') return '.webp';
  return null;
}

@Injectable()
export class ArchivosService {
  private readonly logger = new Logger('Archivos');
  private readonly usaCloudinary = !!(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );

  constructor() {
    if (this.usaCloudinary) {
      cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
      });
    }
    this.logger.log(this.usaCloudinary ? 'Almacenamiento: Cloudinary' : `Almacenamiento: disco local (${DIRECTORIO})`);
  }

  async subir(archivo?: Express.Multer.File) {
    if (!archivo) throw new BadRequestException('Falta el archivo (campo "archivo")');
    const extension = extensionPorContenido(archivo.buffer);
    if (!extension) throw new BadRequestException('Solo se permiten archivos PDF, JPG, PNG o WEBP');
    // multer entrega el nombre original en latin1; así se conservan tildes y eñes
    const nombre = Buffer.from(archivo.originalname, 'latin1').toString('utf8');

    if (this.usaCloudinary) {
      const subido = await new Promise<{ secure_url: string; public_id: string }>((ok, falla) => {
        cloudinary.uploader
          .upload_stream({ folder: 'vigia', resource_type: 'auto' }, (error, resultado) =>
            resultado ? ok(resultado) : falla(error),
          )
          .end(archivo.buffer);
      });
      return { nombre, url: subido.secure_url, publicId: subido.public_id };
    }

    const local = randomBytes(16).toString('hex') + extension;
    await mkdir(DIRECTORIO, { recursive: true });
    await writeFile(join(DIRECTORIO, local), archivo.buffer);
    return { nombre, url: `/api/archivos/${local}`, publicId: `local:${local}` };
  }

  /** Archivo guardado en disco local, listo para enviarse. */
  leerLocal(nombre: string) {
    const ruta = join(DIRECTORIO, nombre);
    if (!NOMBRE_LOCAL.test(nombre) || !existsSync(ruta)) throw new NotFoundException('Archivo no encontrado');
    return { flujo: createReadStream(ruta), tipo: MIME[extname(nombre)] };
  }

  /** Borra un archivo del almacenamiento. Best-effort: nunca lanza error. */
  async borrar(publicId?: string | null) {
    if (!publicId) return;
    try {
      if (publicId.startsWith('local:')) {
        const nombre = publicId.slice('local:'.length);
        if (NOMBRE_LOCAL.test(nombre)) await unlink(join(DIRECTORIO, nombre));
      } else if (this.usaCloudinary && publicId.startsWith('vigia/')) {
        await cloudinary.uploader.destroy(publicId);
      }
    } catch (error) {
      this.logger.warn(`No se pudo borrar el archivo ${publicId}: ${error}`);
    }
  }
}
