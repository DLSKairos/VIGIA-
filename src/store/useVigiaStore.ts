import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { configurarApi } from '../api'
import { createAuthSlice, type AuthSlice } from './slices/authSlice'
import { createCatalogSlice, type CatalogSlice } from './slices/catalogSlice'
import { createDemoSlice, type DemoSlice } from './slices/demoSlice'
import { createServidorSlice, type ServidorSlice } from './slices/servidorSlice'
import { createTrabajadoresSlice, type TrabajadoresSlice } from './slices/trabajadoresSlice'
import { createUiSlice, type UiSlice } from './slices/uiSlice'

/**
 * VIGÍA — store global (Zustand).
 *
 * Los datos viven en el servidor: el store es la fuente para la UI, pero se
 * llena desde `GET /api/datos` y cada mutación llama a la API y vuelve a
 * cargarlo completo (ver `servidorSlice`). `persist` solo guarda la sesión
 * (`token`, `usuario`) y la fecha simulada de la barra de demo.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * REGLA ARQUITECTÓNICA (léela antes de tocar cualquier slice o agregar uno
 * nuevo):
 *
 *   Ningún slice guarda `estado` (EstadoCert) ni `diasRestantes`.
 *
 * Esos valores SIEMPRE se derivan en tiempo real con las funciones puras de
 * `src/lib/` (estado.ts, dates.ts, noApto.ts, metrics.ts) a partir de:
 *
 *   hoySimulada + catálogo (cargos/certificaciones) + trabajadores[].certificaciones
 *
 * Gracias a esto, mover la fecha simulada (barra de demo) o editar un cargo
 * / certificación en Parametrización recalcula EN VIVO a todos los
 * trabajadores existentes. Si sientes la tentación de cachear un "estado" en
 * el store para "optimizar", NO lo hagas.
 * ─────────────────────────────────────────────────────────────────────────
 */
export type VigiaStore = CatalogSlice & TrabajadoresSlice & DemoSlice & AuthSlice & UiSlice & ServidorSlice

export const useVigiaStore = create<VigiaStore>()(
  persist(
    (...a) => ({
      ...createCatalogSlice(...a),
      ...createTrabajadoresSlice(...a),
      ...createDemoSlice(...a),
      ...createAuthSlice(...a),
      ...createUiSlice(...a),
      ...createServidorSlice(...a),
    }),
    {
      name: 'vigia-storage',
      // v1 era la maqueta (guardaba todo el dataset en localStorage): se descarta.
      version: 2,
      migrate: () => ({}),
      partialize: (state) => ({
        token: state.token,
        usuario: state.usuario,
        hoySimulada: state.hoySimulada,
      }),
    },
  ),
)

configurarApi({
  obtenerToken: () => useVigiaStore.getState().token,
  alPerderSesion: () => useVigiaStore.getState().logout(),
})
