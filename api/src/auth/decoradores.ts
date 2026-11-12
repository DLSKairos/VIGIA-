import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import type { Rol, Usuario } from '../generated/prisma/client.js';

/** Ruta abierta: no exige token. */
export const Publico = () => SetMetadata('publico', true);

/** Restringe la ruta a los roles indicados (403 si el rol no alcanza). */
export const Roles = (...roles: Rol[]) => SetMetadata('roles', roles);

/** Usuario autenticado que cargó el AuthGuard. */
export const UsuarioActual = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): Usuario => ctx.switchToHttp().getRequest().usuario,
);
