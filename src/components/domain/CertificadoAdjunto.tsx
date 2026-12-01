import { type ChangeEvent, useId, useRef, useState } from 'react'
import { api, descargarArchivo, mensajeError } from '../../api'
import type { Archivo } from '../../types/domain'
import { Button } from '../ui/Button'
import { cn } from '../ui/cn'

function IconPaperclip({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path
        d="M8 12.5l6.5-6.5a3.2 3.2 0 0 1 4.5 4.5L10.8 18.7a5 5 0 0 1-7-7L12 3.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconFile({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path d="M7 3.5h7l4 4V20a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M14 3.5V8h4" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  )
}

function IconX({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

const TIPOS_PERMITIDOS = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
const TAMANO_MAXIMO = 5 * 1024 * 1024

export interface CertificadoAdjuntoProps {
  label?: string
  value?: Archivo
  onChange: (archivo: Archivo | undefined) => void
  helperText?: string
  /** Avisa mientras hay una subida en curso (para no guardar el formulario a medias). */
  onSubiendoChange?: (subiendo: boolean) => void
}

/**
 * Adjuntar certificado (spec sección 11): al elegir un archivo lo sube con
 * `POST /api/archivos` y entrega `{ nombre, url, publicId }` al formulario.
 * Acepta PDF/JPG/PNG/WEBP hasta 5 MB (el servidor valida lo mismo).
 */
export function CertificadoAdjunto({ label = 'Certificado', value, onChange, helperText, onSubiendoChange }: CertificadoAdjuntoProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const inputId = useId()
  const [subiendo, setSubiendo] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    if (!TIPOS_PERMITIDOS.includes(file.type)) {
      setError('Formato no permitido. Usa PDF, JPG, PNG o WEBP.')
      return
    }
    if (file.size > TAMANO_MAXIMO) {
      setError('El archivo supera el máximo de 5 MB.')
      return
    }

    const formData = new FormData()
    formData.append('archivo', file)

    setError(null)
    setSubiendo(true)
    onSubiendoChange?.(true)
    try {
      onChange(await api<Archivo>('/archivos', { method: 'POST', body: formData }))
    } catch (e) {
      setError(mensajeError(e))
    } finally {
      setSubiendo(false)
      onSubiendoChange?.(false)
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span id={inputId} className="text-sm font-medium text-ink-800">
        {label}
      </span>

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png,.webp"
        className="sr-only"
        aria-labelledby={inputId}
        onChange={handleFileChange}
      />

      {value ? (
        <div className="flex items-center gap-2.5 rounded-vigia-sm border border-slate-300 bg-slate-50 px-3 py-2 text-sm">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-brand-100 text-brand-700">
            <IconFile className="h-4 w-4" />
          </span>
          <ArchivoNombre archivo={value} className="min-w-0 flex-1 truncate" />
          <button
            type="button"
            onClick={() => onChange(undefined)}
            aria-label="Quitar archivo adjunto"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-200 hover:text-ink-900"
          >
            <IconX className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="md"
          loading={subiendo}
          iconLeft={<IconPaperclip className="h-4 w-4" />}
          onClick={() => inputRef.current?.click()}
        >
          {subiendo ? 'Subiendo…' : 'Adjuntar certificado'}
        </Button>
      )}

      {error ? (
        <p role="alert" className="text-xs font-medium text-estado-vencido">
          {error}
        </p>
      ) : (
        helperText && <p className="text-xs text-slate-500">{helperText}</p>
      )}
    </div>
  )
}

/** Nombre de un certificado: abre el archivo en una pestaña nueva (con la
 * sesión) si tiene `url`; texto plano si no. */
export function ArchivoNombre({ archivo, className }: { archivo: Archivo; className?: string }) {
  const [error, setError] = useState<string | null>(null)
  const { url, nombre } = archivo
  if (!url) return <span className={cn('text-ink-800', className)}>{nombre}</span>

  const clases = cn('cursor-pointer text-left font-medium text-brand-700 hover:underline', className)

  // Archivos antiguos con URL externa (Cloudinary público): enlace directo.
  if (!url.startsWith('/api/')) {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className={clases}>
        {nombre}
      </a>
    )
  }

  async function abrir(ruta: string) {
    setError(null)
    // La pestaña se abre antes de descargar: después del `await` el navegador la bloquearía.
    const pestana = window.open('', '_blank')
    if (pestana) pestana.opener = null
    try {
      const local = URL.createObjectURL(await descargarArchivo(ruta))
      if (pestana) {
        pestana.location.href = local
      } else {
        const enlace = document.createElement('a')
        enlace.href = local
        enlace.download = nombre
        enlace.click()
      }
      window.setTimeout(() => URL.revokeObjectURL(local), 60_000)
    } catch (e) {
      pestana?.close()
      setError(mensajeError(e))
    }
  }

  return (
    <button type="button" onClick={() => abrir(url)} className={clases}>
      {error ?? nombre}
    </button>
  )
}
