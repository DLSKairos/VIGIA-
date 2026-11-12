import { type FormEvent, useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { api, mensajeError } from '../../api'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Input } from '../../components/ui/Input'
import { Modal } from '../../components/ui/Modal'
import { Select } from '../../components/ui/Select'
import { TBody, TD, TH, THead, TR, Table, TableContainer } from '../../components/ui/Table'
import { useAccion } from '../../hooks/useAccion'
import { ROL_LABEL, usePermisos } from '../../hooks/usePermisos'
import { useVigiaStore } from '../../store/useVigiaStore'
import type { Rol, Usuario } from '../../types/domain'

type UsuarioFila = Usuario & { activo: boolean }

interface FormState {
  nombre: string
  email: string
  password: string
  rol: Rol
  activo: boolean
}

const FORM_VACIO: FormState = { nombre: '', email: '', password: '', rol: 'consulta', activo: true }

const ROL_OPTIONS: { value: Rol; label: string }[] = [
  { value: 'admin', label: 'Admin (todo)' },
  { value: 'gestor', label: 'Gestor (trabajadores y certificaciones)' },
  { value: 'consulta', label: 'Consulta (solo lectura)' },
]

function IconPlus({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

/** Usuarios (solo rol admin): lista, alta y edición (nombre, rol, activo y
 * contraseña opcional). Sin borrar: un usuario se desactiva. La lista vive en
 * estado local porque solo la usa esta página. */
export default function UsuariosPage() {
  const { esAdmin } = usePermisos()
  const usuarioActualId = useVigiaStore((state) => state.usuario?.id)

  const [usuarios, setUsuarios] = useState<UsuarioFila[] | null>(null)
  const [errorCarga, setErrorCarga] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>(FORM_VACIO)
  const guardar = useAccion()

  async function cargar() {
    try {
      setUsuarios(await api<UsuarioFila[]>('/usuarios'))
      setErrorCarga(null)
    } catch (e) {
      setErrorCarga(mensajeError(e))
    }
  }

  useEffect(() => {
    if (esAdmin) void cargar()
  }, [esAdmin])

  if (!esAdmin) {
    return <Navigate to="/admin" replace />
  }

  function abrirNuevo() {
    setEditingId(null)
    setForm(FORM_VACIO)
    guardar.setError(null)
    setModalOpen(true)
  }

  function abrirEditar(usuario: UsuarioFila) {
    setEditingId(usuario.id)
    setForm({ nombre: usuario.nombre, email: usuario.email, password: '', rol: usuario.rol, activo: usuario.activo })
    guardar.setError(null)
    setModalOpen(true)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nombre = form.nombre.trim()
    const email = form.email.trim()

    if (!nombre || (!editingId && !email)) {
      guardar.setError('Nombre y correo son obligatorios.')
      return
    }
    if ((!editingId || form.password) && form.password.length < 8) {
      guardar.setError('La contraseña debe tener al menos 8 caracteres.')
      return
    }

    const ok = await guardar.ejecutar(async () => {
      if (editingId) {
        await api(`/usuarios/${editingId}`, {
          method: 'PATCH',
          body: { nombre, rol: form.rol, activo: form.activo, password: form.password || undefined },
        })
      } else {
        await api('/usuarios', { method: 'POST', body: { nombre, email, password: form.password, rol: form.rol } })
      }
      await cargar()
    })
    if (ok) setModalOpen(false)
  }

  const editandoPropio = editingId !== null && editingId === usuarioActualId

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display tracking-display-lg text-2xl font-bold text-ink-950">Usuarios</h1>
          <p className="mt-1 text-sm text-slate-500">Quién puede entrar a VIGÍA y con qué rol.</p>
        </div>
        <Button iconLeft={<IconPlus className="h-4 w-4" />} onClick={abrirNuevo}>
          Nuevo usuario
        </Button>
      </div>

      {errorCarga ? (
        <EmptyState
          title="No se pudieron cargar los usuarios"
          description={errorCarga}
          action={
            <Button variant="outline" onClick={cargar}>
              Reintentar
            </Button>
          }
        />
      ) : usuarios === null ? (
        <p role="status" className="py-12 text-center text-sm text-slate-500">
          Cargando usuarios…
        </p>
      ) : (
        <TableContainer>
          <Table>
            <THead>
              <TR>
                <TH>Nombre</TH>
                <TH>Correo</TH>
                <TH>Rol</TH>
                <TH>Estado</TH>
                <TH className="text-right">Acciones</TH>
              </TR>
            </THead>
            <TBody>
              {usuarios.map((usuario) => (
                <TR key={usuario.id}>
                  <TD className="font-medium text-ink-900">{usuario.nombre}</TD>
                  <TD className="text-slate-600">{usuario.email}</TD>
                  <TD>
                    <Badge tone={usuario.rol === 'admin' ? 'brand' : 'neutral'}>{ROL_LABEL[usuario.rol]}</Badge>
                  </TD>
                  <TD>
                    <Badge tone={usuario.activo ? 'success' : 'neutral'} dot>
                      {usuario.activo ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </TD>
                  <TD>
                    <div className="flex justify-end">
                      <Button variant="ghost" size="sm" onClick={() => abrirEditar(usuario)}>
                        Editar
                      </Button>
                    </div>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </TableContainer>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Editar usuario' : 'Nuevo usuario'}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-usuario" loading={guardar.cargando}>
              Guardar
            </Button>
          </>
        }
      >
        <form id="form-usuario" onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <Input label="Nombre" required value={form.nombre} onChange={(e) => setForm((f) => ({ ...f, nombre: e.target.value }))} />
          <Input
            label="Correo"
            type="email"
            required
            disabled={editingId !== null}
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            autoComplete="off"
          />
          <Input
            label={editingId ? 'Nueva contraseña' : 'Contraseña'}
            type="password"
            required={!editingId}
            value={form.password}
            onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
            autoComplete="new-password"
            helperText={editingId ? 'Opcional: déjala vacía para conservar la actual. Mínimo 8 caracteres.' : 'Mínimo 8 caracteres.'}
          />
          <Select
            label="Rol"
            required
            options={ROL_OPTIONS}
            value={form.rol}
            disabled={editandoPropio}
            onChange={(e) => setForm((f) => ({ ...f, rol: e.target.value as Rol }))}
          />
          {editingId && (
            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-800">
              <input
                type="checkbox"
                checked={form.activo}
                disabled={editandoPropio}
                onChange={(e) => setForm((f) => ({ ...f, activo: e.target.checked }))}
                className="h-4 w-4 cursor-pointer rounded border-slate-300 text-brand-600 focus:ring-brand-500/40"
              />
              Usuario activo (puede iniciar sesión)
            </label>
          )}
          {editandoPropio && <p className="text-xs text-slate-500">No puedes cambiar tu propio rol ni desactivarte.</p>}
          {guardar.error && <p className="text-sm font-medium text-estado-vencido">{guardar.error}</p>}
        </form>
      </Modal>
    </div>
  )
}
