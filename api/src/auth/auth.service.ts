import { HttpException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../comun/prisma.service.js';
import { RedisService } from '../comun/redis.service.js';
import type { Usuario } from '../generated/prisma/client.js';

const MAX_INTENTOS = 5;
const VENTANA_SEGUNDOS = 15 * 60;

export const formaUsuario = (u: Usuario) => ({ id: u.id, nombre: u.nombre, email: u.email, rol: u.rol });

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly jwt: JwtService,
  ) {}

  async login(emailRecibido: string, password: string) {
    const email = emailRecibido.trim().toLowerCase();
    const clave = `vigia:login:${email}`;

    if (Number(await this.redis.get(clave)) >= MAX_INTENTOS) {
      throw new HttpException('Demasiados intentos fallidos. Intenta de nuevo en 15 minutos.', 429);
    }

    const usuario = await this.prisma.usuario.findUnique({ where: { email } });
    const ok = !!usuario && usuario.activo && (await bcrypt.compare(password, usuario.passwordHash));
    if (!ok) {
      if ((await this.redis.incr(clave)) === 1) await this.redis.expire(clave, VENTANA_SEGUNDOS);
      throw new UnauthorizedException('Correo o contraseña incorrectos');
    }

    await this.redis.del(clave);
    return { token: await this.jwt.signAsync({ sub: usuario.id }), usuario: formaUsuario(usuario) };
  }
}
