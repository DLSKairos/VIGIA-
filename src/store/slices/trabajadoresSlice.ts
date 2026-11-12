import type { StateCreator } from 'zustand'
import type { Archivo, Trabajador } from '../../types/domain'
import type { VigiaStore } from '../useVigiaStore'

/** Trabajadores: cada acción llama a la API (roles admin y gestor) y recarga
 * los datos. Lanzan si la API falla. */
export interface TrabajadoresSlice {
  trabajadores: Trabajador[]

  /** Devuelve el trabajador creado (con el id que generó el servidor). */
  agregarTrabajador: (trabajador: Omit<Trabajador, 'id'>) => Promise<Trabajador>
  actualizarTrabajador: (
    trabajadorId: string,
    cambios: Partial<Pick<Trabajador, 'nombre' | 'documento' | 'tipo' | 'cargoId' | 'taladroId'>>,
  ) => Promise<unknown>
  eliminarTrabajador: (trabajadorId: string) => Promise<unknown>

  /**
   * Renueva (o registra, si faltaba) una certificación de un trabajador. Sin
   * `archivo` el servidor conserva el anterior. El estado resultante
   * (vigente/vencido/etc.) NO se guarda: se recalcula en vivo con
   * `lib/estado.ts`.
   */
  renovarCertificacion: (
    trabajadorId: string,
    certId: string,
    nuevaFechaInicio: string,
    archivo?: Archivo,
  ) => Promise<unknown>
}

export const createTrabajadoresSlice: StateCreator<VigiaStore, [], [], TrabajadoresSlice> = (_set, get) => ({
  trabajadores: [],

  agregarTrabajador: (trabajador) => get().mutar<Trabajador>('/trabajadores', { method: 'POST', body: trabajador }),
  actualizarTrabajador: (trabajadorId, cambios) =>
    get().mutar(`/trabajadores/${trabajadorId}`, { method: 'PATCH', body: cambios }),
  eliminarTrabajador: (trabajadorId) => get().mutar(`/trabajadores/${trabajadorId}`, { method: 'DELETE' }),

  renovarCertificacion: (trabajadorId, certId, nuevaFechaInicio, archivo) =>
    get().mutar(`/trabajadores/${trabajadorId}/certificaciones/${certId}`, {
      method: 'PUT',
      body: { fechaInicioVigencia: nuevaFechaInicio, archivo },
    }),
})
