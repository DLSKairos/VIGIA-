import { Type } from 'class-transformer';
import {
  IsArray,
  IsIn,
  IsISO8601,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  ValidateNested,
} from 'class-validator';
import type { TipoTrabajador } from '../generated/prisma/client.js';

const TIPOS = ['operativo', 'administrativo'];
const SOLO_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const MSG_FECHA = 'La fecha de inicio de vigencia debe tener el formato yyyy-MM-dd';

export class ArchivoDto {
  @IsString({ message: 'El nombre del archivo es obligatorio' })
  @IsNotEmpty({ message: 'El nombre del archivo es obligatorio' })
  nombre: string;

  // Solo lo que devuelve POST /api/archivos: ruta local o URL https de Cloudinary
  @IsOptional()
  @Matches(/^(\/api\/archivos\/|https:\/\/)\S+$/, { message: 'La URL del archivo no es válida' })
  url?: string;

  @IsOptional()
  @IsString({ message: 'El publicId del archivo no es válido' })
  publicId?: string;
}

/** Cuerpo de PUT /trabajadores/:id/certificaciones/:certId ("renovar"). */
export class RenovarDto {
  @Matches(SOLO_FECHA, { message: MSG_FECHA })
  @IsISO8601({ strict: true }, { message: MSG_FECHA })
  fechaInicioVigencia: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => ArchivoDto)
  archivo?: ArchivoDto;
}

export class CertTrabajadorDto extends RenovarDto {
  @IsString({ message: 'Falta el id de la certificación (certId)' })
  certId: string;
}

export class CrearTrabajadorDto {
  @IsString({ message: 'El nombre es obligatorio' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  nombre: string;

  @IsString({ message: 'El documento es obligatorio' })
  @IsNotEmpty({ message: 'El documento es obligatorio' })
  documento: string;

  @IsIn(TIPOS, { message: 'El tipo debe ser operativo o administrativo' })
  tipo: TipoTrabajador;

  @IsOptional()
  @IsString({ message: 'El cargo no es válido' })
  cargoId?: string;

  @IsOptional()
  @IsString({ message: 'El taladro no es válido' })
  taladroId?: string;

  @IsOptional()
  @IsArray({ message: 'certificaciones debe ser una lista' })
  @ValidateNested({ each: true })
  @Type(() => CertTrabajadorDto)
  certificaciones?: CertTrabajadorDto[];
}

export class EditarTrabajadorDto {
  @IsOptional()
  @IsString({ message: 'El nombre no es válido' })
  @IsNotEmpty({ message: 'El nombre no puede quedar vacío' })
  nombre?: string;

  @IsOptional()
  @IsString({ message: 'El documento no es válido' })
  @IsNotEmpty({ message: 'El documento no puede quedar vacío' })
  documento?: string;

  @IsOptional()
  @IsIn(TIPOS, { message: 'El tipo debe ser operativo o administrativo' })
  tipo?: TipoTrabajador;

  @IsOptional()
  @IsString({ message: 'El cargo no es válido' })
  cargoId?: string;

  @IsOptional()
  @IsString({ message: 'El taladro no es válido' })
  taladroId?: string;
}
