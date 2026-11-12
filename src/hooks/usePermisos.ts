import { useVigiaStore } from '../store/useVigiaStore'
import type { Rol } from '../types/domain'

export const ROL_LABEL: Record<Rol, string> = {
  admin: 'Admin',
  gestor: 'Gestor',
  consulta: 'Consulta',
}

/**
 * Qué puede hacer el usuario en sesión según su rol. Solo sirve para ocultar
 * acciones en la UI: quien de verdad autoriza es el servidor (responde 403).
 *   - admin: todo (parametrización, usuarios, demo).
 *   - gestor: registra/edita/elimina trabajadores y renueva certificaciones.
 *   - consulta: solo lectura.
 */
export function usePermisos() {
  const rol = useVigiaStore((state) => state.usuario?.rol)
  return {
    esAdmin: rol === 'admin',
    puedeGestionar: rol === 'admin' || rol === 'gestor',
  }
}
