import { NavLink, useLocation } from "react-router-dom";
import {
  BarChart3, CreditCard, PieChart, Users, Settings, LogOut, Upload, Menu, X, Wallet, FileSpreadsheet, Loader2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import clsx from "clsx";
import { useCallback, useEffect, useState } from "react";
import { useDropzone } from "react-dropzone";
import { useUploadSlot } from "../hooks/useUploadSlot";
import GlobalFilterBar from "./GlobalFilterBar";
import api from "../api";
import { fmtRelativeDateTime, daysSince } from "../lib/format";

interface LayoutProps {
  children: React.ReactNode;
  user: { username: string; role: string } | null;
  onLogout: () => void;
  isAdmin: boolean;
}

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Clave de /data/meta con la fecha de última carga del Excel que alimenta la vista. */
  metaKey: string | null;
}

export const nav: NavItem[] = [
  { to: "/facturacion", label: "Facturación", icon: BarChart3, metaKey: "facturas_ultima_actualizacion" },
  { to: "/cc", label: "Cuenta Corriente", icon: CreditCard, metaKey: "cc_movimientos_ultima_actualizacion" },
  { to: "/composicion", label: "Composición", icon: PieChart, metaKey: "composicion_ultima_actualizacion" },
  { to: "/cobranzas", label: "Cobranzas", icon: Wallet, metaKey: "composicion_ultima_actualizacion" },
  { to: "/clientes", label: "Clientes", icon: Users, metaKey: null },
];

/** Estado de frescura de los datos según días desde la última carga. */
function freshness(meta: any): { text: string | null; tone: "fresh" | "ok" | "stale" | "none"; full?: string } {
  const ts = meta?.timestamp;
  const text = fmtRelativeDateTime(ts);
  if (!text) return { text: null, tone: "none" };
  const age = daysSince(ts) ?? 0;
  const full = new Date(ts).toLocaleString("es-AR", { dateStyle: "long", timeStyle: "short" });
  return { text, tone: age <= 1 ? "fresh" : age <= 7 ? "ok" : "stale", full };
}

const dotTone = {
  fresh: "bg-emerald-400",
  ok: "bg-slate-400",
  stale: "bg-amber-400",
  none: "bg-transparent ring-1 ring-inset ring-white/25",
};

export default function Layout({ children, user, onLogout, isAdmin }: LayoutProps) {
  const { config } = useUploadSlot();
  const [meta, setMeta] = useState<Record<string, any>>({});
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  // Cerrar sidebar al navegar en mobile
  useEffect(() => { setSidebarOpen(false); }, [location.pathname]);

  // Escape cierra el sidebar en mobile
  useEffect(() => {
    if (!sidebarOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setSidebarOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [sidebarOpen]);

  const fetchMeta = useCallback(() => {
    api.get("/data/meta").then((r) => setMeta(r.data)).catch(() => {});
  }, []);

  useEffect(() => { fetchMeta(); }, []);

  // Recargar meta después de cada upload exitoso
  useEffect(() => {
    if (!config?.loading) fetchMeta();
  }, [config?.loading]);

  const onDrop = useCallback(
    (files: File[]) => { if (files[0] && config?.onFile) config.onFile(files[0]); },
    [config]
  );
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
      "application/vnd.ms-excel": [".xls"],
    },
    multiple: false,
    disabled: !config || config.loading,
  });

  const current = nav.find((n) => location.pathname.startsWith(n.to))?.label
    ?? (location.pathname.startsWith("/admin") ? "Admin" : "");

  const linkCls = (isActive: boolean) =>
    clsx(
      "relative flex items-center gap-3 pl-3 pr-2.5 py-2 rounded-lg text-sm transition-colors group",
      isActive
        ? "bg-white/[0.08] text-white font-semibold"
        : "text-slate-400 font-medium hover:bg-white/[0.05] hover:text-slate-100"
    );

  return (
    <div className="flex h-screen overflow-hidden bg-surface">
      {/* Overlay mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-ink/50 backdrop-blur-[1px] z-30 lg:hidden animate-fade-in"
          onClick={() => setSidebarOpen(false)}
          aria-hidden
        />
      )}

      {/* Sidebar */}
      <aside
        className={clsx(
          "fixed lg:static inset-y-0 left-0 z-40 w-72 lg:w-60 shrink-0 bg-sidebar flex flex-col text-white transition-transform duration-300",
          sidebarOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full lg:translate-x-0"
        )}
        aria-label="Navegación principal"
      >
        <div className="px-4 pt-5 pb-4">
          <div className="flex items-center justify-between gap-2">
            <img src="/logo_tiarg.png" alt="TIARG" className="h-9 w-auto max-w-[170px] object-contain" />
            <button
              onClick={() => setSidebarOpen(false)}
              aria-label="Cerrar menú"
              className="lg:hidden text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-white/10 shrink-0"
            >
              <X size={18} />
            </button>
          </div>
          <p className="text-2xs text-slate-500 font-medium mt-2 tracking-wide">Finnegans BI</p>
        </div>

        <nav className="flex-1 px-3 pb-4 overflow-y-auto">
          <p className="px-3 pt-2 pb-2 text-2xs font-semibold uppercase tracking-wider text-slate-500">Tableros</p>
          <div className="space-y-0.5">
            {nav.map(({ to, label, icon: Icon, metaKey }) => {
              const f = metaKey ? freshness(meta[metaKey]) : null;
              return (
                <NavLink key={to} to={to} className={({ isActive }) => linkCls(isActive)}>
                  {({ isActive }) => (
                    <>
                      <span
                        aria-hidden
                        className={clsx(
                          "absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-r-full bg-brand-400 transition-opacity",
                          isActive ? "opacity-100" : "opacity-0"
                        )}
                      />
                      <Icon size={17} className={clsx("shrink-0", isActive ? "text-brand-300" : "text-slate-500 group-hover:text-slate-300")} />
                      <span className="flex-1 min-w-0">
                        <span className="block truncate leading-5">{label}</span>
                        {f && (
                          <span
                            className={clsx(
                              "flex items-center gap-1.5 text-2xs font-normal leading-4 num",
                              f.tone === "stale" ? "text-amber-300/90" : isActive ? "text-slate-300" : "text-slate-500 group-hover:text-slate-400"
                            )}
                            title={f.full ? `Última carga: ${f.full}` : "Todavía no se cargó el Excel"}
                          >
                            <span className={clsx("w-1.5 h-1.5 rounded-full shrink-0", dotTone[f.tone])} />
                            {f.text ?? "Sin datos"}
                          </span>
                        )}
                      </span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>

          {isAdmin && (
            <>
              <p className="px-3 pt-5 pb-2 text-2xs font-semibold uppercase tracking-wider text-slate-500">Administración</p>
              <NavLink to="/admin" className={({ isActive }) => linkCls(isActive)}>
                {({ isActive }) => (
                  <>
                    <span
                      aria-hidden
                      className={clsx(
                        "absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-r-full bg-brand-400 transition-opacity",
                        isActive ? "opacity-100" : "opacity-0"
                      )}
                    />
                    <Settings size={17} className={clsx("shrink-0", isActive ? "text-brand-300" : "text-slate-500 group-hover:text-slate-300")} />
                    Admin
                  </>
                )}
              </NavLink>
            </>
          )}
        </nav>

        {/* Zona de carga contextual */}
        {config && isAdmin && (
          <div className="px-3 pb-3">
            <div
              {...getRootProps()}
              className={clsx(
                "rounded-xl border border-dashed p-3 transition-colors",
                isDragActive
                  ? "border-brand-400 bg-brand-500/15"
                  : "border-white/15 bg-white/[0.03] hover:border-brand-400/70 hover:bg-white/[0.06]",
                config.loading ? "opacity-70 cursor-wait" : "cursor-pointer"
              )}
            >
              <input {...getInputProps()} />
              <div className="flex items-center gap-3">
                <span
                  className={clsx(
                    "w-9 h-9 rounded-lg flex items-center justify-center shrink-0",
                    isDragActive ? "bg-brand-500 text-white" : "bg-white/[0.08] text-brand-300"
                  )}
                >
                  {config.loading ? <Loader2 size={16} className="animate-spin" /> : isDragActive ? <FileSpreadsheet size={16} /> : <Upload size={16} />}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-100">
                    {config.loading ? "Procesando..." : isDragActive ? "Soltá el archivo" : "Subir Excel"}
                  </p>
                  <p className="text-2xs text-slate-400 truncate" title={config.label}>{config.label}</p>
                </div>
              </div>
              {!config.loading && !isDragActive && (
                <p className="text-2xs text-slate-500 mt-2">Arrastrá el .xlsx o hacé clic para elegirlo</p>
              )}
            </div>
          </div>
        )}

        <div className="px-3 py-3 border-t border-white/[0.08]">
          <div className="flex items-center gap-2.5 px-2">
            <span className="w-8 h-8 rounded-full bg-brand-500/20 text-brand-200 flex items-center justify-center text-xs font-bold uppercase shrink-0">
              {(user?.username ?? "?").slice(0, 2)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-100 truncate">{user?.username}</p>
              <p className="text-2xs text-slate-500 truncate">{isAdmin ? "Administrador" : "Usuario"}</p>
            </div>
            <button
              onClick={onLogout}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors shrink-0"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-y-auto bg-surface flex flex-col min-w-0">
        {/* Top bar mobile */}
        <div className="lg:hidden flex items-center gap-3 px-4 h-14 bg-sidebar text-white shrink-0">
          <button
            onClick={() => setSidebarOpen(true)}
            aria-label="Abrir menú"
            className="text-slate-300 hover:text-white p-1.5 -ml-1.5 rounded-lg hover:bg-white/10"
          >
            <Menu size={20} />
          </button>
          <img src="/logo_tiarg.png" alt="TIARG" className="h-7 w-auto object-contain" />
          {current && <span className="ml-auto text-sm font-semibold text-slate-200 truncate">{current}</span>}
        </div>
        <GlobalFilterBar />
        <div className="flex-1 w-full max-w-[1600px] mx-auto p-4 lg:p-6">
          {children}
        </div>
      </main>
    </div>
  );
}
