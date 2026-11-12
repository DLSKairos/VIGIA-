import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { IsString } from 'class-validator';
import type { Usuario } from '../generated/prisma/client.js';
import { AuthService, formaUsuario } from './auth.service.js';
import { Publico, UsuarioActual } from './decoradores.js';

class LoginDto {
  @IsString({ message: 'El correo es obligatorio' })
  email: string;

  @IsString({ message: 'La contraseña es obligatoria' })
  password: string;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Publico()
  @Post('login')
  @HttpCode(200)
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto.email, dto.password);
  }

  @Get('me')
  me(@UsuarioActual() usuario: Usuario) {
    return { usuario: formaUsuario(usuario) };
  }
}
