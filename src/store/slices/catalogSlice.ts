import type { StateCreator } from 'zustand'
import type { Cargo, Certificacion, Taladro } from '../../types/domain'
import type { VigiaStore } from '../useVigiaStore'

/**
 * Catálogo parametrizable desde Admin > Parametrización: cargos,
 * certificaciones y taladros. Cada acción llama a la API (solo rol admin) y
 * recarga los datos; los ids los genera el servidor. Lanzan si la API falla.
 */
export interface CatalogSlice {
  cargos: Cargo[]
  certificaciones: Certificacion[]
  taladros: Taladro[]

  agregarCargo: (cargo: Omit<Cargo, 'id'>) => Promise<unknown>
  actualizarCargo: (cargoId: string, cambios: Partial<Omit<Cargo, 'id'>>) => Promise<unknown>
  eliminarCargo: (cargoId: string) => Promise<unknown>

  agregarCertificacion: (certificacion: Omit<Certificacion, 'id'>) => Promise<unknown>
  actualizarCertificacion: (certId: string, cambios: Partial<Omit<Certificacion, 'id'>>) => Promise<unknown>
  eliminarCertificacion: (certId: string) => Promise<unknown>

  agregarTaladro: (taladro: Omit<Taladro, 'id'>) => Promise<unknown>
  actualizarTaladro: (taladroId: string, cambios: Partial<Omit<Taladro, 'id'>>) => Promise<unknown>
}

export const createCatalogSlice: StateCreator<VigiaStore, [], [], CatalogSlice> = (_set, get) => ({
  cargos: [],
  certificaciones: [],
  taladros: [],

  agregarCargo: (cargo) => get().mutar('/cargos', { method: 'POST', body: cargo }),
  actualizarCargo: (cargoId, cambios) => get().mutar(`/cargos/${cargoId}`, { method: 'PATCH', body: cambios }),
  eliminarCargo: (cargoId) => get().mutar(`/cargos/${cargoId}`, { method: 'DELETE' }),

  agregarCertificacion: (certificacion) => get().mutar('/certificaciones', { method: 'POST', body: certificacion }),
  actualizarCertificacion: (certId, cambios) =>
    get().mutar(`/certificaciones/${certId}`, { method: 'PATCH', body: cambios }),
  eliminarCertificacion: (certId) => get().mutar(`/certificaciones/${certId}`, { method: 'DELETE' }),

  agregarTaladro: (taladro) => get().mutar('/taladros', { method: 'POST', body: taladro }),
  actualizarTaladro: (taladroId, cambios) => get().mutar(`/taladros/${taladroId}`, { method: 'PATCH', body: cambios }),
})
