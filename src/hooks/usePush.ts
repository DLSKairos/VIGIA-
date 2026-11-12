import { useEffect, useState } from 'react'
import { api } from '../api'
import { useVigiaStore } from '../store/useVigiaStore'
import { useAccion } from './useAccion'

const SOPORTADO =
  typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

/** La clave VAPID llega en base64url; `pushManager.subscribe` la espera en bytes. */
function claveABytes(claveBase64Url: string): Uint8Array<ArrayBuffer> {
  const base64 = claveBase64Url.replace(/-/g, '+').replace(/_/g, '/')
  return Uint8Array.from(atob(base64), (caracter) => caracter.charCodeAt(0))
}

/**
 * Notificaciones push de este dispositivo. `disponible` es false si el
 * navegador no soporta push, el servidor no tiene clave VAPID o no hay
 * service worker activo (ej. `npm run dev`): en ese caso el control se oculta.
 */
export function usePush() {
  const vapidPublicKey = useVigiaStore((state) => state.vapidPublicKey)
  const [registro, setRegistro] = useState<ServiceWorkerRegistration | null>(null)
  const [activo, setActivo] = useState(false)
  const accion = useAccion()

  useEffect(() => {
    if (!SOPORTADO || !vapidPublicKey) return
    let vigente = true
    navigator.serviceWorker.ready
      .then(async (reg) => {
        const suscripcion = await reg.pushManager.getSubscription()
        if (!vigente) return
        setRegistro(reg)
        setActivo(suscripcion !== null)
      })
      .catch(() => {})
    return () => {
      vigente = false
    }
  }, [vapidPublicKey])

  function activar() {
    return accion.ejecutar(async () => {
      if (!registro || !vapidPublicKey) return
      const permiso = await Notification.requestPermission()
      if (permiso !== 'granted') throw new Error('El navegador no dio permiso para mostrar notificaciones.')
      const suscripcion = await registro.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: claveABytes(vapidPublicKey),
      })
      const { endpoint, keys } = suscripcion.toJSON()
      try {
        await api('/push/suscripciones', { method: 'POST', body: { endpoint, keys } })
      } catch (error) {
        // Sin registro en el servidor la suscripción no sirve: se deshace.
        await suscripcion.unsubscribe()
        throw error
      }
      setActivo(true)
    })
  }

  function desactivar() {
    return accion.ejecutar(async () => {
      const suscripcion = await registro?.pushManager.getSubscription()
      if (suscripcion) {
        await api('/push/suscripciones', { method: 'DELETE', body: { endpoint: suscripcion.endpoint } })
        await suscripcion.unsubscribe()
      }
      setActivo(false)
    })
  }

  return { disponible: registro !== null, activo, ocupado: accion.cargando, error: accion.error, activar, desactivar }
}
