import { Controller, Get } from '@nestjs/common';
import { Publico } from './auth/decoradores.js';

@Publico()
@Controller()
export class AppController {
  @Get('health')
  health() {
    return { ok: true };
  }

  @Get('config')
  config() {
    return {
      demoMode: process.env.DEMO_MODE === 'true',
      vapidPublicKey: process.env.VAPID_PUBLIC_KEY || null,
    };
  }
}
