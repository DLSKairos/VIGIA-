import { type FormEvent, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArchivoNombre, CertificadoAdjunto } from '../../../components/domain/CertificadoAdjunto'
import { EstadoBadge } from '../../../components/domain/EstadoBadge'
import { KpiCard } from '../../../components/domain/KpiCard'
import { NoAptoFlag } from '../../../components/domain/NoAptoFlag'
import { Badge } from '../../../components/ui/Badge'
import { Button } from '../../../components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/Card'
import { DatePicker } from '../../../components/ui/DatePicker'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Input } from '../../../components/ui/Input'
import { Modal } from '../../../components/ui/Modal'
import { Select } from '../../../components/ui/Select'
import { useAccion } from '../../../hooks/useAccion'
import { useHoySimulada } from '../../../hooks/useHoySimulada'
import { usePermisos } from '../../../hooks/usePermisos'
import { useTrabajadorConEstado } from '../../../hooks/useTrabajadorConEstado'
import { toISODateString } from '../../../lib/dates'
import { useVigiaStore } from '../../../store/useVigiaStore'
import type { Archivo, CertificacionConEstado, TipoTrabajador, Trabajador } from '../../../types/domain'

function IconArrowLeft({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path d="M19 12H5M11 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function formatearDetalle(cert: CertificacionConEstado): string | undefined {
  if (cert.diasRestantes === undefined) return undefined
  return cert.estado === 'vencido' ? `hace ${Math.abs(cert.diasRestantes)} días` : `${cert.diasRestantes} días`
}

/** Detalle de trabajador (spec sección 10.2): certificaciones con estado y
 * días restantes, acción "Renovar" por certificación, y "Editar"/"Eliminar"
 * del trabajador (las acciones solo para admin y gestor). Si el trabajador
 * estaba No apto y se renueva el requisito de ingreso causante, pasa a
 * "apto" en vivo (gratis: `useTrabajadorConEstado` recalcula con `useMemo`
 * en cada cambio de `trabajadores`). */
export default function TrabajadorDetallePage() {
  const { id } = useParams<{ id: string }>()
  const detalle = useTrabajadorConEstado(id)
  const eliminarTrabajador = useVigiaStore((state) => state.eliminarTrabajador)
  const navigate = useNavigate()
  const { puedeGestionar } = usePermisos()

  const [certEnRenovacion, setCertEnRenovacion] = useState<CertificacionConEstado | null>(null)
  const [editando, setEditando] = useState(false)
  const [confirmarEliminar, setConfirmarEliminar] = useState(false)
  const eliminar = useAccion()

  if (!detalle) {
    return (
      <Card>
        <CardContent>
          <EmptyState
            title="Trabajador no encontrado"
            description="El trabajador que buscas no existe o fue eliminado."
            action={
              <Link to="/admin/trabajadores">
                <Button variant="outline">Volver a la lista</Button>
              </Link>
            }
          />
        </CardContent>
      </Card>
    )
  }

  const { trabajador, cargo, taladro, certsConEstado, metricas } = detalle
  const proximasAVencer = certsConEstado.filter((c) => c.estado === 'por_vencer' || c.estado === 'critico').length
  const vencidas = certsConEstado.filter((c) => c.estado === 'vencido').length

  async function handleEliminar() {
    if (await eliminar.ejecutar(() => eliminarTrabajador(trabajador.id))) navigate('/admin/trabajadores')
  }

  return (
    <div className="flex flex-col gap-6">
      <Link to="/admin/trabajadores" className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-ink-900">
        <IconArrowLeft className="h-4 w-4" />
        Volver a trabajadores
      </Link>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display tracking-display-lg text-2xl font-bold text-ink-950">{trabajador.nombre}</h1>
            <Badge tone={trabajador.tipo === 'operativo' ? 'brand' : 'neutral'}>{trabajador.tipo === 'operativo' ? 'Operativo' : 'Administrativo'}</Badge>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Documento {trabajador.documento}
            {trabajador.tipo === 'operativo' && ` · ${cargo?.nombre ?? 'Sin cargo'} · ${taladro?.nombre ?? 'Sin taladro'}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {trabajador.tipo === 'operativo' && <NoAptoFlag noApto={metricas.noApto} variant="pill" />}
          {puedeGestionar && (
            <>
              <Button variant="outline" size="sm" onClick={() => setEditando(true)}>
                Editar
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-estado-vencido hover:bg-estado-vencido-soft-bg"
                onClick={() => {
                  eliminar.setError(null)
                  setConfirmarEliminar(true)
                }}
              >
                Eliminar
              </Button>
            </>
          )}
        </div>
      </div>

      {trabajador.tipo === 'administrativo' ? (
        <Card>
          <CardContent>
            <EmptyState
              title="Sin catálogo de certificaciones"
              description="Los trabajadores administrativos no tienen certificaciones asociadas en este MVP."
            />
          </CardContent>
        </Card>
      ) : (
        <>
          <NoAptoFlag noApto={metricas.noApto} />

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <KpiCard label="% cumplimiento" value={Math.round(metricas.porcentajeCumplimiento)} suffix="%" tone={metricas.noApto ? 'danger' : 'success'} />
            <KpiCard label="Requeridas" value={metricas.requeridas} />
            <KpiCard label="Cumplidas" value={metricas.cumplidas} tone="success" />
            <KpiCard label="Próx. a vencer" value={proximasAVencer} tone="warning" />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Certificaciones</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {certsConEstado.length === 0 ? (
                <EmptyState title="Sin certificaciones requeridas" description="El cargo asignado no tiene certificaciones en el catálogo." />
              ) : (
                <ul className="divide-y divide-slate-100">
                  {certsConEstado.map((cert) => (
                    <li key={cert.certId} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm font-semibold text-ink-900">{cert.nombre}</p>
                        <p className="text-xs text-slate-500">{cert.tipo === 'ingreso' ? 'Ingreso' : 'Permanencia'} · vigencia {cert.vigenciaMeses} meses</p>
                        {cert.archivo && <ArchivoNombre archivo={cert.archivo} className="mt-0.5 block max-w-xs truncate text-xs" />}
                      </div>
                      <div className="flex items-center gap-3">
                        <EstadoBadge estado={cert.estado} detalle={formatearDetalle(cert)} variant="soft" />
                        {puedeGestionar && (
                          <Button variant="outline" size="sm" onClick={() => setCertEnRenovacion(cert)}>
                            {cert.estado === 'faltante' ? 'Registrar' : 'Renovar'}
                          </Button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {vencidas > 0 && (
            <p className="text-xs font-medium text-estado-vencido">
              {vencidas} certificación{vencidas === 1 ? '' : 'es'} vencida{vencidas === 1 ? '' : 's'} sin actualizar.
            </p>
          )}
        </>
      )}

      <RenovarCertificacionModal trabajadorId={trabajador.id} cert={certEnRenovacion} onClose={() => setCertEnRenovacion(null)} />

      {editando && <EditarTrabajadorModal trabajador={trabajador} onClose={() => setEditando(false)} />}

      <Modal
        open={confirmarEliminar}
        onClose={() => setConfirmarEliminar(false)}
        title="¿Eliminar trabajador?"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmarEliminar(false)}>
              Cancelar
            </Button>
            <Button variant="danger" loading={eliminar.cargando} onClick={handleEliminar}>
              Eliminar
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Se eliminará a <strong>{trabajador.nombre}</strong> junto con sus certificaciones registradas. Esta acción no se puede deshacer.
        </p>
        {eliminar.error && <p className="mt-3 text-sm font-medium text-estado-vencido">{eliminar.error}</p>}
      </Modal>
    </div>
  )
}

interface RenovarCertificacionModalProps {
  trabajadorId: string
  cert: CertificacionConEstado | null
  onClose: () => void
}

function RenovarCertificacionModal({ trabajadorId, cert, onClose }: RenovarCertificacionModalProps) {
  const hoySimulada = useHoySimulada()
  const renovarCertificacion = useVigiaStore((state) => state.renovarCertificacion)
  const [fecha, setFecha] = useState('')
  const [archivo, setArchivo] = useState<Archivo | undefined>(undefined)
  const [subiendo, setSubiendo] = useState(false)
  const guardar = useAccion()

  const certId = cert?.certId

  // Reinicia el formulario cada vez que se abre para una certificación
  // distinta (o se cierra), usando `certId` como dependencia.
  useEffect(() => {
    setFecha(toISODateString(hoySimulada))
    setArchivo(undefined)
    guardar.setError(null)
    // Deliberadamente NO depende de `hoySimulada`: solo debe resetear el
    // formulario al abrir/cambiar de certificación, no cada vez que se
    // mueve la fecha simulada mientras el modal está abierto (perdería lo
    // que el usuario ya escribió).
  }, [certId])

  if (!cert) return null

  async function handleSubmit() {
    if (!cert) return
    if (!fecha) {
      guardar.setError('Selecciona la fecha de inicio de vigencia.')
      return
    }
    if (await guardar.ejecutar(() => renovarCertificacion(trabajadorId, cert.certId, fecha, archivo))) onClose()
  }

  return (
    <Modal
      open={cert !== null}
      onClose={onClose}
      title={cert.estado === 'faltante' ? `Registrar certificado — ${cert.nombre}` : `Renovar — ${cert.nombre}`}
      description="Indica la nueva fecha de inicio de vigencia y adjunta el certificado."
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} loading={guardar.cargando} disabled={subiendo}>
            Guardar
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <DatePicker label="Nueva fecha de inicio de vigencia" required value={fecha} onChange={(e) => setFecha(e.target.value)} />
        <CertificadoAdjunto
          value={archivo}
          onChange={setArchivo}
          onSubiendoChange={setSubiendo}
          helperText={cert.archivo ? 'Opcional: si no adjuntas uno nuevo se conserva el certificado actual.' : 'Opcional. PDF, JPG, PNG o WEBP de hasta 5 MB.'}
        />
        {guardar.error && <p className="text-sm font-medium text-estado-vencido">{guardar.error}</p>}
      </div>
    </Modal>
  )
}

const TIPO_OPTIONS: { value: TipoTrabajador; label: string }[] = [
  { value: 'operativo', label: 'Operativo' },
  { value: 'administrativo', label: 'Administrativo' },
]

/** Modal "Editar trabajador": nombre, documento, tipo, cargo y taladro. Se
 * monta solo al abrirse, así el formulario arranca con los datos actuales. */
function EditarTrabajadorModal({ trabajador, onClose }: { trabajador: Trabajador; onClose: () => void }) {
  const cargos = useVigiaStore((state) => state.cargos)
  const taladros = useVigiaStore((state) => state.taladros)
  const actualizarTrabajador = useVigiaStore((state) => state.actualizarTrabajador)
  const guardar = useAccion()

  const [nombre, setNombre] = useState(trabajador.nombre)
  const [documento, setDocumento] = useState(trabajador.documento)
  const [tipo, setTipo] = useState<TipoTrabajador>(trabajador.tipo)
  const [cargoId, setCargoId] = useState(trabajador.cargoId ?? '')
  const [taladroId, setTaladroId] = useState(trabajador.taladroId ?? '')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!nombre.trim() || !documento.trim()) {
      guardar.setError('Nombre y documento son obligatorios.')
      return
    }
    if (tipo === 'operativo' && (!cargoId || !taladroId)) {
      guardar.setError('Selecciona un cargo y un taladro.')
      return
    }

    const ok = await guardar.ejecutar(() =>
      actualizarTrabajador(trabajador.id, {
        nombre: nombre.trim(),
        documento: documento.trim(),
        tipo,
        ...(tipo === 'operativo' ? { cargoId, taladroId } : {}),
      }),
    )
    if (ok) onClose()
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Editar trabajador"
      size="md"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="form-trabajador" loading={guardar.cargando}>
            Guardar
          </Button>
        </>
      }
    >
      <form id="form-trabajador" onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <Input label="Nombre completo" required value={nombre} onChange={(e) => setNombre(e.target.value)} />
        <Input label="Documento" required value={documento} onChange={(e) => setDocumento(e.target.value)} />
        <Select label="Tipo de trabajador" required options={TIPO_OPTIONS} value={tipo} onChange={(e) => setTipo(e.target.value as TipoTrabajador)} />
        {tipo === 'operativo' && (
          <>
            <Select
              label="Cargo"
              required
              placeholder="Selecciona un cargo"
              value={cargoId}
              onChange={(e) => setCargoId(e.target.value)}
              options={cargos.map((c) => ({ value: c.id, label: c.nombre }))}
            />
            <Select
              label="Taladro"
              required
              placeholder="Selecciona un taladro"
              value={taladroId}
              onChange={(e) => setTaladroId(e.target.value)}
              options={taladros.map((t) => ({ value: t.id, label: t.nombre }))}
            />
          </>
        )}
        {guardar.error && <p className="text-sm font-medium text-estado-vencido">{guardar.error}</p>}
      </form>
    </Modal>
  )
}
