/**
 * Cliente mínimo de la API de VIGÍA (mismo origen, prefijo `/api`): `fetch`
 * nativo + token Bearer + errores `{ message }` convertidos en `Error`.
 */

let obtenerToken: () => string | null = () => null
let alPerderSesion: () => void = () => {}

/** Lo llama el store al crearse (evita un import circular api <-> store). */
export function configurarApi(opciones: { obtenerToken: () => string | null; alPerderSesion: () => void }) {
  obtenerToken = opciones.obtenerToken
  alPerderSesion = opciones.alPerderSesion
}

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export interface ApiOpciones {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  /** Objeto (se envía como JSON) o `FormData` (multipart). */
  body?: unknown
}

export async function api<T = unknown>(path: string, { method = 'GET', body }: ApiOpciones = {}): Promise<T> {
  const headers: Record<string, string> = {}
  const token = obtenerToken()
  if (token) headers.Authorization = `Bearer ${token}`

  const esFormData = body instanceof FormData
  if (body !== undefined && !esFormData) headers['Content-Type'] = 'application/json'

  let respuesta: Response
  try {
    respuesta = await fetch(`/api${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : esFormData ? body : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'No se pudo conectar con el servidor.')
  }

  const datos = await respuesta.json().catch(() => null)

  if (!respuesta.ok) {
    // Cualquier 401 (token vencido o inválido) cierra la sesión: al quedar
    // sin token, `ProtectedRoute` redirige a /login.
    if (respuesta.status === 401) alPerderSesion()
    const mensaje = Array.isArray(datos?.message) ? datos.message.join(' ') : datos?.message
    throw new ApiError(respuesta.status, mensaje || `Error ${respuesta.status} del servidor.`)
  }

  return datos as T
}

export function mensajeError(error: unknown): string {
  return error instanceof Error ? error.message : 'Ocurrió un error inesperado.'
}

/** Descarga un certificado (`/api/archivos/...`) con la sesión: un enlace normal no envía el token. */
export async function descargarArchivo(url: string): Promise<Blob> {
  const token = obtenerToken()
  let respuesta: Response
  try {
    respuesta = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
  } catch {
    throw new ApiError(0, 'No se pudo conectar con el servidor.')
  }
  if (!respuesta.ok) {
    if (respuesta.status === 401) alPerderSesion()
    throw new ApiError(respuesta.status, 'No se pudo abrir el certificado.')
  }
  return respuesta.blob()
}
