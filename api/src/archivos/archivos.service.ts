import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { v2 as cloudinary } from 'cloudinary';
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';

export const MAX_BYTES = 5 * 1024 * 1024;

const DIRECTORIO = resolve('uploads');
// Nombre del archivo: 32 hex aleatorios + extensión. También protege contra rutas tipo "../".
export const NOMBRE_ARCHIVO = /^[a-f0-9]{32}\.(pdf|jpg|png|webp)$/;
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

    const id = randomBytes(16).toString('hex');
    const local = id + extension;
    // En ambos almacenamientos la URL pasa por la API, que exige sesión
    const url = `/api/archivos/${local}`;

    if (this.usaCloudinary) {
      // 'authenticated': Cloudinary solo lo entrega con una URL firmada, que nunca sale del servidor
      await new Promise<void>((ok, falla) => {
        cloudinary.uploader
          .upload_stream({ public_id: `vigia/${id}`, resource_type: 'image', type: 'authenticated' }, (error, resultado) =>
            resultado ? ok() : falla(error),
          )
          .end(archivo.buffer);
      });
      return { nombre, url, publicId: `vigia/${id}` };
    }

    await mkdir(DIRECTORIO, { recursive: true });
    await writeFile(join(DIRECTORIO, local), archivo.buffer);
    return { nombre, url, publicId: `local:${local}` };
  }

  /** Contenido de un certificado, desde el disco local o desde Cloudinary. */
  async leer(nombre: string) {
    const noEncontrado = () => new NotFoundException('Archivo no encontrado');
    if (!NOMBRE_ARCHIVO.test(nombre)) throw noEncontrado();
    const extension = extname(nombre);
    const tipo = MIME[extension];

    const ruta = join(DIRECTORIO, nombre);
    if (existsSync(ruta)) return { contenido: await readFile(ruta), tipo };
    if (!this.usaCloudinary) throw noEncontrado();

    const firmada = cloudinary.url(`vigia/${nombre.slice(0, -extension.length)}`, {
      resource_type: 'image',
      type: 'authenticated',
      sign_url: true,
      secure: true,
      format: extension.slice(1),
    });
    const respuesta = await fetch(firmada);
    if (!respuesta.ok) throw noEncontrado();
    return { contenido: Buffer.from(await respuesta.arrayBuffer()), tipo };
  }

  /** Borra un archivo del almacenamiento. Best-effort: nunca lanza error. */
  async borrar(publicId?: string | null) {
    if (!publicId) return;
    try {
      if (publicId.startsWith('local:')) {
        const nombre = publicId.slice('local:'.length);
        if (NOMBRE_ARCHIVO.test(nombre)) await unlink(join(DIRECTORIO, nombre));
      } else if (this.usaCloudinary && publicId.startsWith('vigia/')) {
        const { result } = await cloudinary.uploader.destroy(publicId, { type: 'authenticated', invalidate: true });
        // Los subidos antes de que fueran privados son de tipo 'upload'
        if (result !== 'ok') await cloudinary.uploader.destroy(publicId, { invalidate: true });
      }
    } catch (error) {
      this.logger.warn(`No se pudo borrar el archivo ${publicId}: ${error}`);
    }
  }
}
