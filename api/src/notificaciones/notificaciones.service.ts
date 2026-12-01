import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import nodemailer from 'nodemailer';
import * as webpush from 'web-push';
import { aTexto, calcularEstado, hoyColombia, type Estado } from '../comun/fechas.js';
import { PrismaService } from '../comun/prisma.service.js';

interface Alerta {
  trabajador: string;
  certificacion: string;
  estado: Exclude<Estado, 'vigente'>;
  diasRestantes: number;
  fechaVencimiento: string;
}

const ETIQUETA = { por_vencer: 'Por vencer', critico: 'Crítico', vencido: 'Vencido' };
const COLOR = { por_vencer: '#b45309', critico: '#c2410c', vencido: '#b91c1c' };

const escapar = (texto: string) =>
  texto.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const resumen = (n: number) =>
  n === 1 ? '1 certificación requiere atención' : `${n} certificaciones requieren atención`;

@Injectable()
export class NotificacionesService {
  private readonly logger = new Logger('Notificaciones');
  private readonly pushActivo = !!(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);

  constructor(private readonly prisma: PrismaService) {
    if (this.pushActivo) {
      webpush.setVapidDetails(
        process.env.VAPID_SUBJECT || 'mailto:admin@vigia.co',
        process.env.VAPID_PUBLIC_KEY!,
        process.env.VAPID_PRIVATE_KEY!,
      );
    }
  }

  @Cron('0 7 * * *', { timeZone: 'America/Bogota' })
  async cronDiario() {
    try {
      const r = await this.ejecutar();
      this.logger.log(`Job de alertas: ${r.alertas} alertas, ${r.correos} correos, ${r.push} push`);
    } catch (error) {
      this.logger.error(`Falló el job de alertas: ${error}`);
    }
  }

  /**
   * Avisa cada cambio de estado una sola vez: una certificación entra al resumen cuando su estado
   * (por_vencer / critico / vencido) es distinto del último que ya se notificó.
   */
  async ejecutar(hoy = hoyColombia()) {
    const registros = await this.prisma.certTrabajador.findMany({
      where: { trabajador: { tipo: 'operativo', cargoId: { not: null } } },
      include: {
        cert: true,
        trabajador: { include: { cargo: { include: { certificaciones: { select: { id: true } } } } } },
      },
      orderBy: [{ trabajador: { nombre: 'asc' } }, { cert: { nombre: 'asc' } }],
    });

    const alertas: Alerta[] = [];
    for (const r of registros) {
      // Solo cuentan las certificaciones que el cargo del trabajador exige
      if (!r.trabajador.cargo?.certificaciones.some((c) => c.id === r.certId)) continue;

      const { estado, diasRestantes, fechaVencimiento } = calcularEstado(r.fechaInicioVigencia, r.cert.vigenciaMeses, hoy);
      if (estado === 'vigente') {
        if (r.ultimoEstadoNotificado !== null) {
          await this.prisma.certTrabajador.update({ where: { id: r.id }, data: { ultimoEstadoNotificado: null } });
        }
      } else if (estado !== r.ultimoEstadoNotificado) {
        await this.prisma.certTrabajador.update({ where: { id: r.id }, data: { ultimoEstadoNotificado: estado } });
        alertas.push({
          trabajador: r.trabajador.nombre,
          certificacion: r.cert.nombre,
          estado,
          diasRestantes,
          fechaVencimiento: aTexto(fechaVencimiento),
        });
      }
    }

    if (!alertas.length) return { alertas: 0, correos: 0, push: 0 };
    const [correos, push] = await Promise.all([this.enviarCorreo(alertas), this.enviarPush(alertas.length)]);
    return { alertas: alertas.length, correos, push };
  }

  /** Un solo correo resumen a todos los usuarios activos. Devuelve el nº de destinatarios. */
  private async enviarCorreo(alertas: Alerta[]): Promise<number> {
    try {
      const usuarios = await this.prisma.usuario.findMany({ where: { activo: true }, select: { email: true } });
      if (!usuarios.length || !process.env.SMTP_HOST) return 0;

      const puerto = Number(process.env.SMTP_PORT) || 587;
      const transporte = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: puerto,
        secure: puerto === 465,
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
      });

      const celda = 'padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:left';
      const filas = alertas
        .map(
          (a) => `<tr>
            <td style="${celda}">${escapar(a.trabajador)}</td>
            <td style="${celda}">${escapar(a.certificacion)}</td>
            <td style="${celda};color:${COLOR[a.estado]};font-weight:bold">${ETIQUETA[a.estado]}</td>
            <td style="${celda}">${a.diasRestantes}</td>
          </tr>`,
        )
        .join('');
      const appUrl = process.env.APP_URL || 'http://localhost:8080';
      const html = `<div style="font-family:Arial,sans-serif;color:#111827;max-width:640px">
        <h2 style="margin:0 0 4px">VIGÍA</h2>
        <p style="margin:0 0 16px">${resumen(alertas.length)}:</p>
        <table style="border-collapse:collapse;width:100%;font-size:14px">
          <thead><tr>
            <th style="${celda}">Trabajador</th>
            <th style="${celda}">Certificación</th>
            <th style="${celda}">Estado</th>
            <th style="${celda}">Días restantes</th>
          </tr></thead>
          <tbody>${filas}</tbody>
        </table>
        <p style="margin:20px 0"><a href="${escapar(appUrl)}/admin">Abrir VIGÍA</a></p>
        <p style="color:#6b7280;font-size:12px">Siempre al día, siempre en operación.</p>
      </div>`;
      const texto =
        alertas
          .map((a) => `- ${a.trabajador} · ${a.certificacion} · ${ETIQUETA[a.estado]} · ${a.diasRestantes} ${Math.abs(a.diasRestantes) === 1 ? 'día' : 'días'}`)
          .join('\n') + `\n\n${appUrl}/admin`;

      await transporte.sendMail({
        from: process.env.MAIL_FROM || 'VIGÍA <alertas@vigia.co>',
        to: usuarios.map((u) => u.email),
        subject: `VIGÍA: ${resumen(alertas.length)}`,
        html,
        text: texto,
      });
      return usuarios.length;
    } catch (error) {
      this.logger.error(`No se pudo enviar el correo de alertas: ${error}`);
      return 0;
    }
  }

  /** Push a todas las suscripciones. Devuelve el nº de envíos correctos. */
  private async enviarPush(cantidad: number): Promise<number> {
    if (!this.pushActivo) return 0;
    try {
      const suscripciones = await this.prisma.pushSuscripcion.findMany();
      const payload = JSON.stringify({ title: 'VIGÍA', body: resumen(cantidad), url: '/admin' });
      const envios = await Promise.all(
        suscripciones.map(async (s) => {
          try {
            await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload);
            return true;
          } catch (error: any) {
            // 404/410: el navegador ya dio de baja esa suscripción
            if (error?.statusCode === 404 || error?.statusCode === 410) {
              await this.prisma.pushSuscripcion.deleteMany({ where: { id: s.id } });
            } else {
              this.logger.warn(`Falló un envío push: ${error}`);
            }
            return false;
          }
        }),
      );
      return envios.filter(Boolean).length;
    } catch (error) {
      this.logger.error(`No se pudieron enviar las notificaciones push: ${error}`);
      return 0;
    }
  }
}
