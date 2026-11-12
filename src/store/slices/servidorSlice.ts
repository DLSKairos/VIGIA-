import type { StateCreator } from 'zustand'
import { type ApiOpciones, api, mensajeError } from '../../api'
import type { Cargo, Certificacion, Taladro, Trabajador } from '../../types/domain'
import type { VigiaStore } from '../useVigiaStore'

interface Datos {
  cargos: Cargo[]
  certificaciones: Certificacion[]
  taladros: Taladro[]
  trabajadores: Trabajador[]
}

/**
 * Sincronización con el servidor: configuración pública (`/api/config`) y
 * carga del dataset completo (`/api/datos`). El dataset es pequeño, así que
 * cada mutación vuelve a cargarlo entero en vez de parchear el store.
 */
export interface ServidorSlice {
  /** `GET /api/config`. Mientras no responde se asume `false`. */
  demoMode: boolean
  vapidPublicKey: string | null
  /** true desde la primera carga exitosa de `/api/datos`. */
  datosCargados: boolean
  errorDatos: string | null

  cargarConfig: () => Promise<void>
  cargarDatos: () => Promise<void>
  /** Llama a la API y luego recarga `/api/datos`. Lanza si algo falla. */
  mutar: <T = unknown>(path: string, opciones: ApiOpciones) => Promise<T>
}

export const createServidorSlice: StateCreator<VigiaStore, [], [], ServidorSlice> = (set, get) => ({
  demoMode: false,
  vapidPublicKey: null,
  datosCargados: false,
  errorDatos: null,

  cargarConfig: async () => {
    try {
      const config = await api<{ demoMode: boolean; vapidPublicKey: string | null }>('/config')
      set({ demoMode: config.demoMode, vapidPublicKey: config.vapidPublicKey })
    } catch {
      // Sin configuración se queda en los valores por defecto (sin modo demo).
    }
  },

  cargarDatos: async () => {
    try {
      const datos = await api<Datos>('/datos')
      set({
        cargos: datos.cargos,
        certificaciones: datos.certificaciones,
        taladros: datos.taladros,
        trabajadores: datos.trabajadores,
        datosCargados: true,
        errorDatos: null,
      })
    } catch (error) {
      set({ errorDatos: mensajeError(error) })
      throw error
    }
  },

  mutar: async <T,>(path: string, opciones: ApiOpciones) => {
    const resultado = await api<T>(path, opciones)
    await get().cargarDatos()
    return resultado
  },
})
