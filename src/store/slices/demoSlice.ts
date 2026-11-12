import { addDays, addMonths } from 'date-fns'
import type { StateCreator } from 'zustand'
import { api } from '../../api'
import type { VigiaStore } from '../useVigiaStore'

/**
 * Barra de demo (spec sección 9): controla la "fecha de hoy simulada" que
 * usan TODOS los cálculos de vigencia/estado/notificaciones (sección 6).
 * Solo aplica si el servidor está en modo demo (`demoMode`); si no, "hoy" es
 * siempre la fecha real (ver `useHoySimulada`).
 */
export interface DemoSlice {
  /** ISO datetime completo (`new Date().toISOString()`), NO 'yyyy-MM-dd'.
   * Al llevar hora/zona explícitas, se puede parsear de vuelta con
   * `new Date(hoySimulada)` sin el riesgo de off-by-one que sí existe con
   * fechas de solo-día (ver nota en lib/dates.ts). */
  hoySimulada: string

  /** Mueve la fecha simulada `cantidad` días o meses (acepta negativos). */
  moverFecha: (cantidad: number, unidad: 'dias' | 'meses') => void
  /** Fija la fecha simulada a un valor exacto (usado por el date picker). */
  setFechaSimulada: (fechaISO: string) => void
  /** Vuelve la fecha simulada a la fecha real del sistema (accesos rápidos: "Volver a hoy"). */
  volverAHoy: () => void
  /**
   * `POST /api/demo/restablecer` (solo admin): el servidor vuelve a sembrar
   * los datos de ejemplo. Además devuelve la fecha simulada a hoy y recarga
   * los datos. Lanza si la API falla.
   */
  restablecerDemo: () => Promise<void>
}

export const createDemoSlice: StateCreator<VigiaStore, [], [], DemoSlice> = (set, get) => ({
  hoySimulada: new Date().toISOString(),

  moverFecha: (cantidad, unidad) => {
    const actual = new Date(get().hoySimulada)
    const nueva = unidad === 'dias' ? addDays(actual, cantidad) : addMonths(actual, cantidad)
    set({ hoySimulada: nueva.toISOString() })
  },

  setFechaSimulada: (fechaISO) => set({ hoySimulada: fechaISO }),

  volverAHoy: () => set({ hoySimulada: new Date().toISOString() }),

  restablecerDemo: async () => {
    await api('/demo/restablecer', { method: 'POST' })
    set({ hoySimulada: new Date().toISOString() })
    await get().cargarDatos()
  },
})
