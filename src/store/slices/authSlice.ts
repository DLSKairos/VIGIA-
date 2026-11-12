import type { StateCreator } from 'zustand'
import { api } from '../../api'
import type { Usuario } from '../../types/domain'
import type { VigiaStore } from '../useVigiaStore'

export interface AuthSlice {
  /** JWT de la sesión (persistido). `null` = sin sesión. */
  token: string | null
  usuario: Usuario | null

  /** `POST /api/auth/login`. Lanza con el `message` del servidor si falla. */
  login: (email: string, password: string) => Promise<void>
  /** Refresca nombre/rol desde `GET /api/auth/me` (pudieron cambiar en el servidor). */
  refrescarUsuario: () => Promise<void>
  logout: () => void
}

export const createAuthSlice: StateCreator<VigiaStore, [], [], AuthSlice> = (set) => ({
  token: null,
  usuario: null,

  login: async (email, password) => {
    const sesion = await api<{ token: string; usuario: Usuario }>('/auth/login', {
      method: 'POST',
      body: { email, password },
    })
    set({ token: sesion.token, usuario: sesion.usuario })
  },

  refrescarUsuario: async () => {
    try {
      const { usuario } = await api<{ usuario: Usuario }>('/auth/me')
      set({ usuario })
    } catch {
      // Un 401 ya cierra la sesión en `api`; otros fallos conservan el usuario guardado.
    }
  },

  logout: () =>
    set({
      token: null,
      usuario: null,
      cargos: [],
      certificaciones: [],
      taladros: [],
      trabajadores: [],
      datosCargados: false,
      errorDatos: null,
    }),
})
