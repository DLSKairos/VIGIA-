import { Controller, ForbiddenException, HttpCode, Post } from '@nestjs/common';
import { Roles } from '../auth/decoradores.js';
import { SeedService } from './seed.service.js';

@Controller('demo')
export class DemoController {
  constructor(private readonly seed: SeedService) {}

  @Roles('admin')
  @Post('restablecer')
  @HttpCode(200)
  async restablecer() {
    if (process.env.DEMO_MODE !== 'true') throw new ForbiddenException('El modo demo no está activo');
    await this.seed.restablecer();
    return { ok: true };
  }
}
