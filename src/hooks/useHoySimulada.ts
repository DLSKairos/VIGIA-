import { useMemo } from 'react'
import { useVigiaStore } from '../store/useVigiaStore'

/**
 * Devuelve el "hoy" que usan todos los cálculos: la fecha simulada de la
 * barra de demo si el servidor está en modo demo, o la fecha real si no.
 * Memoizada para no crear una instancia nueva en cada render — eso rompería
 * la igualdad referencial de los `useMemo` de otros hooks que dependen de
 * ella (`useTrabajadoresConEstado`, etc.).
 */
export function useHoySimulada(): Date {
  const demoMode = useVigiaStore((state) => state.demoMode)
  const hoySimuladaISO = useVigiaStore((state) => state.hoySimulada)
  return useMemo(() => (demoMode ? new Date(hoySimuladaISO) : new Date()), [demoMode, hoySimuladaISO])
}
