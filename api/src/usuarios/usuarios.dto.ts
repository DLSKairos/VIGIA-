import { IsBoolean, IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';
import type { Rol } from '../generated/prisma/client.js';

const ROLES = ['admin', 'gestor', 'consulta'];

export class CrearUsuarioDto {
  @IsString({ message: 'El nombre es obligatorio' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  nombre: string;

  @IsEmail({}, { message: 'El correo no es válido' })
  email: string;

  @IsString({ message: 'La contraseña es obligatoria' })
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  password: string;

  @IsIn(ROLES, { message: 'El rol debe ser admin, gestor o consulta' })
  rol: Rol;
}

export class EditarUsuarioDto {
  @IsOptional()
  @IsString({ message: 'El nombre no es válido' })
  @IsNotEmpty({ message: 'El nombre no puede quedar vacío' })
  nombre?: string;

  @IsOptional()
  @IsIn(ROLES, { message: 'El rol debe ser admin, gestor o consulta' })
  rol?: Rol;

  @IsOptional()
  @IsBoolean({ message: 'El campo activo debe ser verdadero o falso' })
  activo?: boolean;

  @IsOptional()
  @IsString({ message: 'La contraseña no es válida' })
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  password?: string;
}
