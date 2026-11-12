import { useState } from 'react'
import { mensajeError } from '../api'

/**
 * Estado de carga/error de una acción contra la API (guardar, eliminar...).
 * `ejecutar` devuelve true si salió bien; si falla, deja en `error` el
 * mensaje del servidor para mostrarlo junto al formulario.
 */
export function useAccion() {
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function ejecutar(accion: () => Promise<unknown>): Promise<boolean> {
    setCargando(true)
    setError(null)
    try {
      await accion()
      return true
    } catch (e) {
      setError(mensajeError(e))
      return false
    } finally {
      setCargando(false)
    }
  }

  return { cargando, error, setError, ejecutar }
}
