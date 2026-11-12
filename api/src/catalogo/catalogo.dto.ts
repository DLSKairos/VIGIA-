import { ArrayUnique, IsArray, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Max, Min } from 'class-validator';
import type { TipoCertificacion } from '../generated/prisma/client.js';

const TIPOS = ['ingreso', 'permanencia'];

export class CrearCargoDto {
  @IsString({ message: 'El nombre es obligatorio' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  nombre: string;

  @IsArray({ message: 'certificacionesRequeridas debe ser una lista de ids' })
  @IsString({ each: true, message: 'certificacionesRequeridas debe ser una lista de ids' })
  @ArrayUnique({ message: 'Hay certificaciones requeridas repetidas' })
  certificacionesRequeridas: string[];
}

export class EditarCargoDto {
  @IsOptional()
  @IsString({ message: 'El nombre no es válido' })
  @IsNotEmpty({ message: 'El nombre no puede quedar vacío' })
  nombre?: string;

  @IsOptional()
  @IsArray({ message: 'certificacionesRequeridas debe ser una lista de ids' })
  @IsString({ each: true, message: 'certificacionesRequeridas debe ser una lista de ids' })
  @ArrayUnique({ message: 'Hay certificaciones requeridas repetidas' })
  certificacionesRequeridas?: string[];
}

export class CrearCertificacionDto {
  @IsString({ message: 'El nombre es obligatorio' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  nombre: string;

  @IsIn(TIPOS, { message: 'El tipo debe ser ingreso o permanencia' })
  tipo: TipoCertificacion;

  @IsInt({ message: 'La vigencia debe ser un número entero de meses' })
  @Min(1, { message: 'La vigencia debe ser de al menos 1 mes' })
  @Max(600, { message: 'La vigencia no puede superar 600 meses' })
  vigenciaMeses: number;
}

export class EditarCertificacionDto {
  @IsOptional()
  @IsString({ message: 'El nombre no es válido' })
  @IsNotEmpty({ message: 'El nombre no puede quedar vacío' })
  nombre?: string;

  @IsOptional()
  @IsIn(TIPOS, { message: 'El tipo debe ser ingreso o permanencia' })
  tipo?: TipoCertificacion;

  @IsOptional()
  @IsInt({ message: 'La vigencia debe ser un número entero de meses' })
  @Min(1, { message: 'La vigencia debe ser de al menos 1 mes' })
  @Max(600, { message: 'La vigencia no puede superar 600 meses' })
  vigenciaMeses?: number;
}

// Sirve para crear y editar: un taladro solo tiene nombre
export class TaladroDto {
  @IsString({ message: 'El nombre es obligatorio' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  nombre: string;
}
