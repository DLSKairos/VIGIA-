import { describe, expect, it } from 'vitest';
import {
  aFecha,
  aTexto,
  calcularEstado,
  estadoPorDias,
  fechaInicioParaDiasRestantes,
  hoyColombia,
  sumarMeses,
} from './fechas.js';

describe('estadoPorDias', () => {
  it('respeta los límites 30 / 15 / 0', () => {
    expect(estadoPorDias(31)).toBe('vigente');
    expect(estadoPorDias(30)).toBe('por_vencer');
    expect(estadoPorDias(16)).toBe('por_vencer');
    expect(estadoPorDias(15)).toBe('critico');
    expect(estadoPorDias(1)).toBe('critico');
    expect(estadoPorDias(0)).toBe('vencido');
    expect(estadoPorDias(-20)).toBe('vencido');
  });
});

describe('sumarMeses', () => {
  it('suma y resta meses conservando el día', () => {
    expect(aTexto(sumarMeses(aFecha('2025-03-15'), 18))).toBe('2026-09-15');
    expect(aTexto(sumarMeses(aFecha('2026-09-15'), -18))).toBe('2025-03-15');
  });

  it('ajusta al último día cuando el mes destino es más corto', () => {
    expect(aTexto(sumarMeses(aFecha('2025-01-31'), 1))).toBe('2025-02-28');
    expect(aTexto(sumarMeses(aFecha('2024-01-31'), 1))).toBe('2024-02-29');
    expect(aTexto(sumarMeses(aFecha('2025-05-31'), -18))).toBe('2023-11-30');
  });
});

describe('calcularEstado', () => {
  it('calcula vencimiento, días de calendario y estado', () => {
    const r = calcularEstado(aFecha('2025-12-05'), 12, '2026-11-10');
    expect(aTexto(r.fechaVencimiento)).toBe('2026-12-05');
    expect(r.diasRestantes).toBe(25);
    expect(r.estado).toBe('por_vencer');
  });

  it('el día del vencimiento ya cuenta como vencido', () => {
    expect(calcularEstado(aFecha('2024-11-10'), 24, '2026-11-10')).toMatchObject({ diasRestantes: 0, estado: 'vencido' });
    expect(calcularEstado(aFecha('2024-11-10'), 24, '2026-11-09')).toMatchObject({ diasRestantes: 1, estado: 'critico' });
  });

  it('una certificación emitida hoy queda vigente', () => {
    expect(calcularEstado(aFecha('2026-11-10'), 12, '2026-11-10')).toMatchObject({ diasRestantes: 365, estado: 'vigente' });
  });
});

describe('fechaInicioParaDiasRestantes (seed)', () => {
  it('produce los estados objetivo de los datos de ejemplo', () => {
    const hoy = '2026-11-10';
    const caso = (vigencia: number, dias: number) =>
      calcularEstado(fechaInicioParaDiasRestantes(hoy, vigencia, dias), vigencia, hoy);
    expect(caso(12, 25)).toMatchObject({ diasRestantes: 25, estado: 'por_vencer' });
    expect(caso(18, 10)).toMatchObject({ diasRestantes: 10, estado: 'critico' });
    expect(caso(24, -20)).toMatchObject({ diasRestantes: -20, estado: 'vencido' });
  });
});

describe('hoyColombia', () => {
  it('usa el día de Colombia aunque en UTC ya sea el día siguiente', () => {
    expect(hoyColombia(new Date('2026-11-11T03:30:00Z'))).toBe('2026-11-10');
    expect(hoyColombia(new Date('2026-11-11T05:00:00Z'))).toBe('2026-11-11');
  });
});
