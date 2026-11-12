// Lógica pura de fechas y estados. Las fechas son SOLO fecha ('yyyy-MM-dd')
// y se manejan siempre como medianoche UTC para que la zona horaria no corra el día.

export type Estado = 'vigente' | 'por_vencer' | 'critico' | 'vencido';

const MS_DIA = 86_400_000;

export const aFecha = (texto: string) => new Date(texto + 'T00:00:00Z');
export const aTexto = (fecha: Date) => fecha.toISOString().slice(0, 10);

/** Fecha de hoy en Colombia como 'yyyy-MM-dd'. */
export function hoyColombia(ahora = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(ahora);
}

export const sumarDias = (fecha: Date, dias: number) => new Date(fecha.getTime() + dias * MS_DIA);

/** Suma (o resta) meses; si el día no existe en el mes destino usa el último (31 ene + 1 mes = 28/29 feb). */
export function sumarMeses(fecha: Date, meses: number): Date {
  const destino = new Date(Date.UTC(fecha.getUTCFullYear(), fecha.getUTCMonth() + meses, 1));
  const ultimoDia = new Date(Date.UTC(destino.getUTCFullYear(), destino.getUTCMonth() + 1, 0)).getUTCDate();
  destino.setUTCDate(Math.min(fecha.getUTCDate(), ultimoDia));
  return destino;
}

/** >30 vigente · 16..30 por_vencer · 1..15 critico · <=0 vencido */
export function estadoPorDias(diasRestantes: number): Estado {
  if (diasRestantes > 30) return 'vigente';
  if (diasRestantes > 15) return 'por_vencer';
  if (diasRestantes > 0) return 'critico';
  return 'vencido';
}

/** Vencimiento, días de calendario restantes y estado de una certificación respecto a `hoy`. */
export function calcularEstado(fechaInicio: Date, vigenciaMeses: number, hoy: string) {
  const fechaVencimiento = sumarMeses(fechaInicio, vigenciaMeses);
  const diasRestantes = Math.round((fechaVencimiento.getTime() - aFecha(hoy).getTime()) / MS_DIA);
  return { fechaVencimiento, diasRestantes, estado: estadoPorDias(diasRestantes) };
}

/** Fecha de inicio para que la certificación tenga hoy `diasRestantes` (misma fórmula del seed del frontend). */
export function fechaInicioParaDiasRestantes(hoy: string, vigenciaMeses: number, diasRestantes: number): Date {
  return sumarMeses(sumarDias(aFecha(hoy), diasRestantes), -vigenciaMeses);
}
