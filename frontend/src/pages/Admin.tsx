import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import {
  RefreshCw, Plus, Trash2, Key, Shield, Check, Cloud, Users, UserPlus, Search, AlertTriangle, X,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../api";
import {
  PageHeader, Card, Badge, Button, IconButton, EmptyState, ErrorState, ListSkeleton, Skeleton, Drawer,
  TableContainer, Table, THead, TBody, TH, TR, TD,
} from "../components/ui";
import { fmtDate } from "../lib/format";

interface Restricciones { cc: string[]; dv: string[]; clientes: string[]; empresas: string[] }

const EMPTY_RESTR: Restricciones = { cc: [], dv: [], clientes: [], empresas: [] };

const parseRestr = (u: any): Restricciones => ({
  cc: Array.isArray(u.restricciones?.cc) ? u.restricciones.cc : [],
  dv: Array.isArray(u.restricciones?.dv) ? u.restricciones.dv : [],
  clientes: Array.isArray(u.restricciones?.clientes) ? u.restricciones.clientes : [],
  empresas: Array.isArray(u.restricciones?.empresas) ? u.restricciones.empresas : [],
});

const inputCls =
  "h-9 rounded-lg border border-border bg-white px-3 text-sm text-ink placeholder:text-subtle " +
  "focus:outline-none focus:border-brand-300 focus:ring-2 focus:ring-brand/30 transition";

/** Paleta por dimensión de permiso (chips en tabla y toggles en el panel). */
const DIM_STYLE = {
  cc: { chip: "bg-brand-50 text-brand-700 border-brand-100", on: "bg-brand text-white border-brand", hover: "hover:border-brand-300" },
  dv: { chip: "bg-purple-50 text-purple-700 border-purple-200", on: "bg-purple-600 text-white border-purple-600", hover: "hover:border-purple-300" },
  empresas: { chip: "bg-emerald-50 text-emerald-700 border-emerald-200", on: "bg-emerald-600 text-white border-emerald-600", hover: "hover:border-emerald-300" },
} as const;

function RestrSection({
  title, count, femenino, children,
}: { title: string; count: number; femenino?: boolean; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-xs font-semibold text-ink-soft uppercase tracking-wide">{title}</h4>
        {count > 0 ? (
          <Badge tone="brand">{count} {femenino ? "seleccionadas" : "seleccionados"}</Badge>
        ) : (
          <Badge tone="success">{femenino ? "Todas" : "Todos"}</Badge>
        )}
      </div>
      {children}
    </section>
  );
}

export default function Admin() {
  const [usuarios, setUsuarios] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [newUser, setNewUser] = useState({ username: "", password: "", role: "user" });
  const [creating, setCreating] = useState(false);
  const [changingPwd, setChangingPwd] = useState<number | null>(null);
  const [newPwd, setNewPwd] = useState("");
  const [savingPwd, setSavingPwd] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Restricciones
  const [editingRestr, setEditingRestr] = useState<number | null>(null);
  const [restr, setRestr] = useState<Restricciones>(EMPTY_RESTR);
  const [opcionesCc, setOpcionesCc] = useState<string[]>([]);
  const [opcionesDv, setOpcionesDv] = useState<string[]>([]);
  const [opcionesClientes, setOpcionesClientes] = useState<string[]>([]);
  const [opcionesEmpresas, setOpcionesEmpresas] = useState<string[]>([]);
  const [loadingOpts, setLoadingOpts] = useState(false);
  const [savingRestr, setSavingRestr] = useState(false);
  const [clienteFilter, setClienteFilter] = useState("");

  const fetchUsuarios = async () => {
    setLoadError(false);
    try {
      const { data } = await api.get("/admin/usuarios");
      setUsuarios(data);
    } catch {
      setLoadError(true);
      toast.error("Error al cargar usuarios");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsuarios(); }, []);

  const handleSyncDrive = async () => {
    setSyncing(true);
    try {
      const { data } = await api.post("/etl/sync-drive");
      toast.success(`Sincronizados: ${data.archivos.join(", ") || "ninguno"}`);
      if (data.errores.length) toast.error(`Errores: ${data.errores.join(", ")}`);
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Error al sincronizar");
    } finally {
      setSyncing(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.post("/admin/usuarios", newUser);
      toast.success("Usuario creado");
      setNewUser({ username: "", password: "", role: "user" });
      fetchUsuarios();
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Error al crear usuario");
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: number) => {
    setDeleting(true);
    try {
      await api.delete(`/admin/usuarios/${id}`);
      toast.success("Usuario eliminado");
      setConfirmDelete(null);
      fetchUsuarios();
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Error al eliminar usuario");
    } finally {
      setDeleting(false);
    }
  };

  const handleChangePwd = async (id: number) => {
    if (!newPwd) return;
    setSavingPwd(true);
    try {
      await api.put(`/admin/usuarios/${id}/password`, { password: newPwd });
      toast.success("Contraseña actualizada");
      setChangingPwd(null);
      setNewPwd("");
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Error al cambiar la contraseña");
    } finally {
      setSavingPwd(false);
    }
  };

  const openRestr = async (u: any) => {
    setEditingRestr(u.id);
    setRestr(parseRestr(u));
    setClienteFilter("");
    setLoadingOpts(true);
    try {
      const [rCc, rDv, rCl, rEmp] = await Promise.all([
        api.get("/data/centros-costo"),
        api.get("/data/dim-valores"),
        api.get("/data/clientes"),
        api.get("/data/empresas"),
      ]);
      setOpcionesCc(rCc.data);
      setOpcionesDv(rDv.data);
      setOpcionesClientes(rCl.data);
      setOpcionesEmpresas(rEmp.data);
    } catch {
      toast.error("Error al cargar opciones");
    } finally {
      setLoadingOpts(false);
    }
  };

  const saveRestr = async () => {
    if (editingRestr === null) return;
    setSavingRestr(true);
    try {
      await api.put(`/admin/usuarios/${editingRestr}/restricciones`, { restricciones: restr });
      setUsuarios((prev) => prev.map((u) => u.id === editingRestr ? { ...u, restricciones: restr } : u));
      toast.success("Permisos guardados");
      setEditingRestr(null);
    } catch {
      toast.error("Error al guardar permisos");
    } finally {
      setSavingRestr(false);
    }
  };

  const toggleRestrItem = (field: keyof Restricciones, val: string) => {
    setRestr((prev) => ({
      ...prev,
      [field]: prev[field].includes(val) ? prev[field].filter((x) => x !== val) : [...prev[field], val],
    }));
  };

  const editingUser = editingRestr !== null ? usuarios.find((u) => u.id === editingRestr) : null;
  const totalRestr = restr.cc.length + restr.dv.length + restr.clientes.length + restr.empresas.length;
  const clientesVisibles = clienteFilter
    ? opcionesClientes.filter((c) => c.toLowerCase().includes(clienteFilter.toLowerCase()))
    : opcionesClientes;

  const chipToggles = (field: "cc" | "dv" | "empresas", opciones: string[]) =>
    opciones.length === 0 ? (
      <p className="text-xs text-muted">Sin datos cargados</p>
    ) : (
      <div className="flex flex-wrap gap-2">
        {opciones.map((v) => {
          const on = restr[field].includes(v);
          return (
            <button
              key={v}
              type="button"
              aria-pressed={on}
              onClick={() => toggleRestrItem(field, v)}
              className={`inline-flex items-center gap-1 text-xs px-3 py-1 rounded-full border transition-colors ${
                on ? DIM_STYLE[field].on : `border-border text-ink ${DIM_STYLE[field].hover}`
              }`}
            >
              {on && <Check size={12} />}
              {v}
            </button>
          );
        })}
      </div>
    );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Administración"
        description="Sincronizá los datos desde Google Drive y gestioná usuarios y permisos de acceso."
      />

      {/* Sync Drive */}
      <Card
        title="Google Drive"
        subtitle="Sincroniza los archivos Excel desde Google Drive y reprocesa los datos."
        icon={<Cloud size={16} />}
        actions={
          <Button
            variant="primary"
            size="md"
            onClick={handleSyncDrive}
            loading={syncing}
            leftIcon={<RefreshCw size={15} />}
          >
            {syncing ? "Sincronizando..." : "Sincronizar ahora"}
          </Button>
        }
      >
        <p className="text-xs text-muted">
          Los resultados de la sincronización (archivos procesados y errores) aparecen como notificación al terminar.
        </p>
      </Card>

      {/* Usuarios */}
      <Card
        title="Usuarios"
        subtitle={loading ? "Cargando…" : `${usuarios.length} ${usuarios.length === 1 ? "usuario" : "usuarios"}`}
        icon={<Users size={16} />}
        padding="none"
      >
        {/* Crear */}
        <form onSubmit={handleCreateUser} className="px-5 py-4 border-b border-border bg-surface/60">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-soft mb-3">
            <UserPlus size={14} /> Nuevo usuario
          </p>
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="nu-user" className="text-2xs font-medium text-muted">Usuario</label>
              <input
                id="nu-user"
                className={`${inputCls} w-44`}
                placeholder="nombre de usuario"
                autoComplete="off"
                value={newUser.username}
                onChange={(e) => setNewUser((u) => ({ ...u, username: e.target.value }))}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="nu-pwd" className="text-2xs font-medium text-muted">Contraseña</label>
              <input
                id="nu-pwd"
                type="password"
                className={`${inputCls} w-44`}
                placeholder="••••••••"
                autoComplete="new-password"
                value={newUser.password}
                onChange={(e) => setNewUser((u) => ({ ...u, password: e.target.value }))}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="nu-role" className="text-2xs font-medium text-muted">Rol</label>
              <select
                id="nu-role"
                className={`${inputCls} pr-8`}
                value={newUser.role}
                onChange={(e) => setNewUser((u) => ({ ...u, role: e.target.value }))}
              >
                <option value="user">Usuario</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <Button type="submit" variant="primary" size="md" loading={creating} leftIcon={<Plus size={15} />}>
              Crear usuario
            </Button>
          </div>
        </form>

        {/* Lista */}
        {loading ? (
          <div className="p-5"><ListSkeleton rows={4} /></div>
        ) : loadError ? (
          <ErrorState compact onRetry={() => { setLoading(true); fetchUsuarios(); }} />
        ) : usuarios.length === 0 ? (
          <EmptyState compact title="Todavía no hay usuarios" description="Creá el primero con el formulario de arriba." />
        ) : (
          <TableContainer>
            <Table>
              <THead>
                <tr>
                  <TH>Usuario</TH>
                  <TH>Rol</TH>
                  <TH>Acceso</TH>
                  <TH>Creado</TH>
                  <TH align="right">Acciones</TH>
                </tr>
              </THead>
              <TBody>
                {usuarios.map((u) => {
                  const r = parseRestr(u);
                  const sinRestr = r.cc.length === 0 && r.dv.length === 0 && r.clientes.length === 0 && r.empresas.length === 0;
                  const isChangingPwd = changingPwd === u.id;
                  const isConfirmingDelete = confirmDelete === u.id;
                  return (
                    <TR key={u.id} className={isConfirmingDelete ? "bg-danger-soft/60" : undefined}>
                      <TD className="font-medium whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-full bg-brand-50 text-brand-700 text-xs font-bold flex items-center justify-center uppercase shrink-0">
                            {String(u.username ?? "?").charAt(0)}
                          </span>
                          {u.username}
                        </div>
                      </TD>
                      <TD>
                        {u.role === "admin"
                          ? <Badge tone="brand" icon={<Shield size={11} />}>Admin</Badge>
                          : <Badge tone="neutral">Usuario</Badge>}
                      </TD>
                      <TD className="min-w-[200px]">
                        {sinRestr ? (
                          <Badge tone="success" dot>Acceso total</Badge>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {r.cc.map((v) => <span key={`cc-${v}`} className={`text-2xs px-1.5 py-0.5 rounded border ${DIM_STYLE.cc.chip}`}>N1: {v}</span>)}
                            {r.dv.map((v) => <span key={`dv-${v}`} className={`text-2xs px-1.5 py-0.5 rounded border ${DIM_STYLE.dv.chip}`}>CC: {v}</span>)}
                            {r.empresas.map((v) => <span key={`emp-${v}`} className={`text-2xs px-1.5 py-0.5 rounded border ${DIM_STYLE.empresas.chip}`}>Emp: {v}</span>)}
                            {r.clientes.slice(0, 3).map((v) => (
                              <span key={`cl-${v}`} title={v} className="text-2xs bg-surface text-ink-soft px-1.5 py-0.5 rounded border border-border truncate max-w-[120px]">{v}</span>
                            ))}
                            {r.clientes.length > 3 && (
                              <span className="text-2xs text-muted px-1 py-0.5" title={r.clientes.slice(3).join(", ")}>+{r.clientes.length - 3} clientes</span>
                            )}
                          </div>
                        )}
                      </TD>
                      <TD muted className="whitespace-nowrap num">{fmtDate(new Date(u.created_at))}</TD>
                      <TD align="right" className="whitespace-nowrap">
                        {isChangingPwd ? (
                          <form
                            className="inline-flex items-center gap-1.5"
                            onSubmit={(e) => { e.preventDefault(); handleChangePwd(u.id); }}
                          >
                            <input
                              type="password"
                              aria-label={`Nueva contraseña para ${u.username}`}
                              className={`${inputCls} h-8 w-40 text-xs`}
                              placeholder="Nueva contraseña"
                              autoComplete="new-password"
                              value={newPwd}
                              autoFocus
                              onChange={(e) => setNewPwd(e.target.value)}
                              onKeyDown={(e) => { if (e.key === "Escape") setChangingPwd(null); }}
                            />
                            <Button type="submit" variant="primary" size="sm" loading={savingPwd} disabled={!newPwd}>Guardar</Button>
                            <Button variant="ghost" size="sm" onClick={() => setChangingPwd(null)}>Cancelar</Button>
                          </form>
                        ) : isConfirmingDelete ? (
                          <div className="inline-flex items-center gap-1.5" role="alertdialog" aria-label={`Confirmar eliminación de ${u.username}`}>
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-danger-ink mr-1">
                              <AlertTriangle size={13} /> ¿Eliminar a "{u.username}"?
                            </span>
                            <Button variant="danger" size="sm" loading={deleting} onClick={() => handleDelete(u.id)} autoFocus>
                              Eliminar
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(null)} disabled={deleting}>Cancelar</Button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-0.5">
                            <IconButton label="Editar permisos" onClick={() => openRestr(u)} className="hover:text-brand">
                              <Shield size={15} />
                            </IconButton>
                            <IconButton
                              label="Cambiar contraseña"
                              onClick={() => { setChangingPwd(u.id); setNewPwd(""); setConfirmDelete(null); }}
                              className="hover:text-brand"
                            >
                              <Key size={15} />
                            </IconButton>
                            <IconButton
                              label="Eliminar usuario"
                              onClick={() => { setConfirmDelete(u.id); setChangingPwd(null); }}
                              className="hover:text-danger hover:bg-danger-soft"
                            >
                              <Trash2 size={15} />
                            </IconButton>
                          </div>
                        )}
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          </TableContainer>
        )}
      </Card>

      {/* Panel de edición de restricciones */}
      <Drawer
        open={editingRestr !== null}
        onClose={() => setEditingRestr(null)}
        width="lg"
        eyebrow="Permisos de acceso"
        title={editingUser?.username ?? "Usuario"}
        subtitle="Dejá vacío para dar acceso total. Seleccioná valores para restringir a solo esos."
        footer={
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setRestr(EMPTY_RESTR)}
              disabled={totalRestr === 0}
            >
              Limpiar todo (acceso total)
            </Button>
            <div className="flex gap-2">
              <Button variant="ghost" size="md" onClick={() => setEditingRestr(null)}>Cancelar</Button>
              <Button variant="primary" size="md" onClick={saveRestr} loading={savingRestr} leftIcon={<Check size={15} />}>
                {savingRestr ? "Guardando..." : "Guardar permisos"}
              </Button>
            </div>
          </div>
        }
      >
        {loadingOpts ? (
          <div className="space-y-6">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-3 w-1/4" />
                <div className="flex flex-wrap gap-2">
                  {[0, 1, 2, 3, 4].map((j) => <Skeleton key={j} className="h-6 w-20 rounded-full" />)}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-6">
            <div
              className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
                totalRestr === 0 ? "border-success-line bg-success-soft text-success-ink" : "border-info-line bg-info-soft text-info-ink"
              }`}
            >
              {totalRestr === 0 ? <Check size={14} className="shrink-0 mt-px" /> : <Shield size={14} className="shrink-0 mt-px" />}
              {totalRestr === 0
                ? "Sin restricciones: este usuario ve toda la información."
                : "El usuario sólo verá la información que coincida con los valores seleccionados."}
            </div>

            <RestrSection title="Nivel 1 permitidos" count={restr.cc.length}>
              {chipToggles("cc", opcionesCc)}
            </RestrSection>

            <RestrSection title="Centro de costo permitidos" count={restr.dv.length}>
              {chipToggles("dv", opcionesDv)}
            </RestrSection>

            <RestrSection title="Clientes permitidos" count={restr.clientes.length}>
              {opcionesClientes.length === 0 ? (
                <p className="text-xs text-muted">Sin datos cargados</p>
              ) : (
                <div className="space-y-2">
                  <div className="relative">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-subtle pointer-events-none" />
                    <input
                      type="search"
                      aria-label="Filtrar clientes"
                      className={`${inputCls} w-full pl-8 pr-8`}
                      placeholder={`Filtrar entre ${opcionesClientes.length} clientes...`}
                      value={clienteFilter}
                      onChange={(e) => setClienteFilter(e.target.value)}
                    />
                    {clienteFilter && (
                      <button
                        type="button"
                        aria-label="Borrar filtro"
                        onClick={() => setClienteFilter("")}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-subtle hover:text-ink"
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-0.5 max-h-60 overflow-y-auto border border-border rounded-xl p-1.5">
                    {clientesVisibles.length === 0 ? (
                      <p className="col-span-full text-xs text-muted text-center py-4">Ningún cliente coincide con "{clienteFilter}".</p>
                    ) : clientesVisibles.map((v) => (
                      <label
                        key={v}
                        className={`flex items-center gap-2 px-2 py-1.5 rounded-md cursor-pointer select-none transition-colors ${
                          restr.clientes.includes(v) ? "bg-brand-50" : "hover:bg-surface"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={restr.clientes.includes(v)}
                          onChange={() => toggleRestrItem("clientes", v)}
                          className="accent-brand w-3.5 h-3.5 shrink-0"
                        />
                        <span className="text-xs text-ink truncate" title={v}>{v}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </RestrSection>

            <RestrSection title="Empresas permitidas" count={restr.empresas.length} femenino>
              {chipToggles("empresas", opcionesEmpresas)}
            </RestrSection>
          </div>
        )}
      </Drawer>
    </div>
  );
}
