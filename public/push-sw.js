/* Notificaciones push de VIGÍA. El service worker generado por Workbox lo
 * carga con importScripts (ver `workbox.importScripts` en vite.config.ts).
 * El servidor envía un JSON { title, body, url }. */

self.addEventListener('push', (event) => {
  let datos = {}
  try {
    datos = event.data ? event.data.json() : {}
  } catch {
    datos = { body: event.data.text() }
  }

  event.waitUntil(
    self.registration.showNotification(datos.title || 'VIGÍA', {
      body: datos.body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      data: { url: datos.url || '/' },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(self.clients.openWindow(event.notification.data.url))
})
