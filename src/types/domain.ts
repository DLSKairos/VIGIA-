/**
 * VIGÍA — Modelo de dominio (spec VIGIA.md, sección 5).
 *
 * Los datos viven en el servidor y llegan por `GET /api/datos` en esta misma
 * forma. Las fechas viajan como `string` ISO 'yyyy-MM-dd' (el formato de un
 * <input type="date">); las funciones puras de `lib/dates.ts` son las únicas
 * responsables de convertirlas a `Date` para calcular (con `parseFechaISO`,
 * que parsea en hora LOCAL para evitar off-by-one de zona horaria).
 */

/** Tipo de certificación: `ingreso` bloquea (dispara "No apto" si falta o vence),
 * `permanencia` solo alerta. */
export type TipoCertificacion = 'ingreso' | 'permanencia'

/** Certificación del catálogo (parametrizable en Admin). */
export interface Certificacion {
  id: string
  nombre: string
  tipo: TipoCertificacion
  vigenciaMeses: number
}

/** Cargo del catálogo (aplica solo a trabajadores operativos). */
export interface Cargo {
  id: string
  nombre: string
  /** ids de Certificacion requeridas por este cargo */
  certificacionesRequeridas: string[]
}

/** Taladro (hardcodeado en el MVP, editable en Parametrización a nivel de lista simple). */
export interface Taladro {
  id: string
  nombre: string
}

export type TipoTrabajador = 'operativo' | 'administrativo'

/** Archivo de certificado subido al servidor (`POST /api/archivos`). */
export interface Archivo {
  nombre: string
  /** Enlace para verlo/descargarlo. */
  url?: string
  publicId?: string
}

/** Certificación registrada de un trabajador puntual. */
export interface CertTrabajador {
  certId: string
  /** ISO 'yyyy-MM-dd'. */
  fechaInicioVigencia: string
  archivo?: Archivo
}

export interface Trabajador {
  id: string
  nombre: string
  documento: string
  tipo: TipoTrabajador
  /** Solo operativo */
  cargoId?: string
  /** Solo operativo */
  taladroId?: string
  /** Vacío en administrativo (MVP) */
  certificaciones: CertTrabajador[]
}

/** Estado calculado de una certificación frente a `hoySimulada` (spec sección 7). */
export type EstadoCert = 'vigente' | 'por_vencer' | 'critico' | 'vencido' | 'faltante'

/**
 * Certificación de un trabajador CON su estado ya calculado.
 *
 * IMPORTANTE: este tipo NUNCA se guarda. Siempre se deriva en tiempo real
 * (ver `lib/estado.ts`) a partir de: catálogo de certificaciones + cargo del
 * trabajador + sus `CertTrabajador` registrados + `hoySimulada`. Así, editar
 * un cargo o una certificación en Parametrización recalcula en vivo a todos
 * los trabajadores existentes sin tener que migrar datos guardados.
 */
export interface CertificacionConEstado {
  certId: string
  nombre: string
  tipo: TipoCertificacion
  vigenciaMeses: number
  /** undefined si el estado es 'faltante' (nunca se registró) */
  fechaInicioVigencia?: Date
  /** undefined si el estado es 'faltante' */
  fechaVencimiento?: Date
  /** undefined si el estado es 'faltante' */
  diasRestantes?: number
  estado: EstadoCert
  archivo?: Archivo
}

export type Rol = 'admin' | 'gestor' | 'consulta'

/** Usuario en sesión (`POST /api/auth/login`, `GET /api/auth/me`). */
export interface Usuario {
  id: string
  nombre: string
  email: string
  rol: Rol
}
