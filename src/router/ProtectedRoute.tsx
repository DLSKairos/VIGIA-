import { useEffect } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { VigiaMark } from '../components/brand/VigiaLogo'
import { Button } from '../components/ui/Button'
import { useVigiaStore } from '../store/useVigiaStore'

/**
 * Protege toda la app (dashboard y panel): sin sesión redirige a /login.
 * Con sesión, carga `/api/datos` antes de mostrar nada. Si el token dejó de
 * ser válido, la API responde 401, `api` cierra la sesión y este mismo
 * componente redirige a /login.
 */
export default function ProtectedRoute() {
  const token = useVigiaStore((state) => state.token)
  const datosCargados = useVigiaStore((state) => state.datosCargados)
  const errorDatos = useVigiaStore((state) => state.errorDatos)
  const cargarDatos = useVigiaStore((state) => state.cargarDatos)
  const refrescarUsuario = useVigiaStore((state) => state.refrescarUsuario)

  useEffect(() => {
    if (!token) return
    void refrescarUsuario()
    cargarDatos().catch(() => {})
  }, [token, cargarDatos, refrescarUsuario])

  if (!token) {
    return <Navigate to="/login" replace />
  }

  if (!datosCargados) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 px-6 text-center">
        <VigiaMark className={`h-12 w-12 ${errorDatos ? 'opacity-70' : 'animate-pulse'}`} />
        {errorDatos ? (
          <>
            <p role="alert" className="max-w-sm text-sm font-medium text-estado-vencido">
              {errorDatos}
            </p>
            <Button variant="outline" onClick={() => cargarDatos().catch(() => {})}>
              Reintentar
            </Button>
          </>
        ) : (
          <p role="status" className="text-sm text-slate-500">
            Cargando datos…
          </p>
        )}
      </div>
    )
  }

  return <Outlet />
}
