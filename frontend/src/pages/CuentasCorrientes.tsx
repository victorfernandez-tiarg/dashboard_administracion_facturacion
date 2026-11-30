import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import clsx from "clsx";
import { ArrowLeft, FileSpreadsheet, Search, UserRound, X } from "lucide-react";
import api from "../api";
import { useRegisterUploader } from "../hooks/useUploadSlot";
import { useGlobalFilters } from "../hooks/useGlobalFilters";
import {
  PageHeader, Badge, IconButton, Stat, EmptyState, ErrorState, Skeleton, ListSkeleton,
  TableContainer, Table, THead, TBody, TH, TR, TD,
} from "../components/ui";
import { fmtMoney, fmtDate, fmtNumber } from "../lib/format";

/** Fecha de última carga desde /data/meta (value puede venir como objeto o string JSON). */
function metaTimestamp(v: unknown): string | null {
  try {
    const o = typeof v === "string" ? JSON.parse(v) : v;
    return (o && typeof o === "object" && typeof (o as any).timestamp === "string") ? (o as any).timestamp : null;
  } catch {
    return null;
  }
}

const num = (v: unknown) => {
  const n = parseFloat(String(v ?? "0"));
  return Number.isFinite(n) ? n : 0;
};

/** Saldo > 0 = el cliente adeuda (a favor de la empresa); < 0 = saldo a favor del cliente. */
function SaldoTag({ saldo }: { saldo: number }) {
  if (saldo > 0) return <Badge tone="danger" dot>Adeuda</Badge>;
  if (saldo < 0) return <Badge tone="success" dot>A favor</Badge>;
  return <Badge tone="neutral" dot>Saldado</Badge>;
}

export default function CuentasCorrientes() {
  const { ccModo, ccSeleccionados, dvModo, dvSeleccionados, clientesModo, clientesSeleccionados } = useGlobalFilters();
  const [clientes, setClientes] = useState<{ cliente: string; saldo: number }[]>([]);
  const [search, setSearch] = useState("");
  const [seleccionado, setSeleccionado] = useState<string | null>(null);
  const [movimientos, setMovimientos] = useState<any[]>([]);
  const [loadingClientes, setLoadingClientes] = useState(true);
  const [loadingMov, setLoadingMov] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errorClientes, setErrorClientes] = useState(false);
  const [errorMov, setErrorMov] = useState(false);
  const [actualizado, setActualizado] = useState<string | null>(null);

  const fetchMeta = () => {
    api.get("/data/meta")
      .then((r) => setActualizado(metaTimestamp(r.data?.cc_movimientos_ultima_actualizacion)))
      .catch(() => {});
  };

  const fetchClientes = async () => {
    setLoadingClientes(true);
    setErrorClientes(false);
    try {
      const params: Record<string, string> = {};
      if (ccSeleccionados.length > 0)
        params[ccModo === "excluir" ? "cc_excluir" : "cc_incluir"] = ccSeleccionados.join(",");
      if (dvSeleccionados.length > 0)
        params[dvModo === "excluir" ? "dv_excluir" : "dv_incluir"] = dvSeleccionados.join(",");
      if (clientesSeleccionados.length > 0)
        params[clientesModo === "excluir" ? "cliente_excluir" : "cliente_incluir"] = clientesSeleccionados.join(",");
      const { data } = await api.get("/data/cc-movimientos-clientes", { params });
      setClientes(data);
    } catch {
      setErrorClientes(true);
      toast.error("Error al cargar clientes");
    } finally {
      setLoadingClientes(false);
    }
  };

  useEffect(() => { fetchClientes(); }, [ccModo, ccSeleccionados.join(","), dvModo, dvSeleccionados.join(","), clientesModo, clientesSeleccionados.join(",")]);
  useEffect(() => { fetchMeta(); }, []);

  const selectCliente = async (cliente: string) => {
    setSeleccionado(cliente);
    setLoadingMov(true);
    setErrorMov(false);
    try {
      const { data } = await api.get("/data/cc-movimientos", { params: { cliente } });
      setMovimientos(data);
    } catch {
      setErrorMov(true);
      toast.error("Error al cargar movimientos");
    } finally {
      setLoadingMov(false);
    }
  };

  const handleUpload = async (file: File) => {
    setUploading(true);
    const form = new FormData();
    form.append("file", file);
    try {
      const { data } = await api.post("/etl/upload/cc", form);
      toast.success(`✓ ${data.filas} registros procesados`);
      setSeleccionado(null);
      setMovimientos([]);
      fetchClientes();
      fetchMeta();
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Error al procesar archivo");
    } finally {
      setUploading(false);
    }
  };

  useRegisterUploader(handleUpload, "cc_clientes.xlsx", uploading);

  const clientesFiltrados = clientes.filter((c) =>
    !search || c.cliente?.toLowerCase().includes(search.toLowerCase())
  );

  const saldoSeleccionado = clientes.find((c) => c.cliente === seleccionado)?.saldo ?? 0;

  // Totales sólo para el resumen visual del cliente seleccionado.
  const resumenMov = useMemo(() => {
    let debe = 0;
    let haber = 0;
    for (const m of movimientos) {
      debe += num(m.debe_ppal);
      haber += num(m.haber_ppal);
    }
    return { debe, haber };
  }, [movimientos]);

  return (
    <div className="flex flex-col">
      <PageHeader
        title="Cuenta Corriente"
        description="Elegí un cliente para ver todos sus movimientos con debe, haber y saldo acumulado."
        dataDate={actualizado}
        dataLabel="Actualizado al"
      />

      <div className="flex flex-col lg:flex-row gap-4 lg:h-[calc(100vh-15rem)] lg:min-h-[520px]">
        {/* Panel izquierdo: lista de clientes */}
        <section
          aria-label="Clientes"
          className={clsx(
            "lg:w-80 shrink-0 bg-white border border-border rounded-2xl shadow-card flex-col overflow-hidden",
            seleccionado ? "hidden lg:flex" : "flex max-h-[70vh] lg:max-h-none"
          )}
        >
          <div className="px-4 pt-4 pb-3 border-b border-border space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-ink">Clientes</h2>
              {!loadingClientes && clientes.length > 0 && (
                <Badge tone="neutral" className="num">
                  {fmtNumber(clientesFiltrados.length)}{search ? ` de ${fmtNumber(clientes.length)}` : ""}
                </Badge>
              )}
            </div>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-subtle pointer-events-none" />
              <input
                type="search"
                aria-label="Buscar cliente"
                className="w-full border border-border rounded-lg pl-8 pr-8 py-1.5 text-sm bg-white placeholder:text-subtle focus:outline-none focus:ring-2 focus:ring-brand/40 focus:border-brand-300"
                placeholder="Buscar cliente..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded text-subtle hover:text-ink"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {loadingClientes ? (
              <div className="p-4 space-y-4" aria-busy="true" aria-label="Cargando clientes">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="space-y-1.5">
                    <Skeleton className="h-3.5 w-3/4" />
                    <Skeleton className="h-2.5 w-1/3" />
                  </div>
                ))}
              </div>
            ) : errorClientes ? (
              <ErrorState compact onRetry={fetchClientes} />
            ) : clientes.length === 0 ? (
              <EmptyState
                compact
                icon={<FileSpreadsheet size={16} />}
                title="Sin datos de cuenta corriente"
                description="Subí el Excel de cuenta corriente desde el panel lateral."
              />
            ) : clientesFiltrados.length === 0 ? (
              <EmptyState
                compact
                icon={<Search size={16} />}
                title="Sin resultados"
                description={<>No hay clientes que coincidan con &ldquo;{search}&rdquo;.</>}
              />
            ) : (
              <ul className="divide-y divide-border/70">
                {clientesFiltrados.map((c) => {
                  const activo = seleccionado === c.cliente;
                  return (
                    <li key={c.cliente}>
                      <button
                        type="button"
                        onClick={() => selectCliente(c.cliente)}
                        aria-current={activo ? "true" : undefined}
                        className={clsx(
                          "relative w-full text-left px-4 py-2.5 transition-colors focus:outline-none focus-visible:bg-surface",
                          activo ? "bg-brand-50" : "hover:bg-surface"
                        )}
                      >
                        {activo && <span aria-hidden className="absolute left-0 inset-y-0 w-[3px] bg-brand" />}
                        <p className={clsx("text-sm truncate", activo ? "font-semibold text-brand-700" : "font-medium text-ink")} title={c.cliente}>
                          {c.cliente}
                        </p>
                        <div className="flex items-center justify-between gap-2 mt-1">
                          <span
                            className={clsx(
                              "text-xs num font-semibold",
                              c.saldo > 0 ? "text-danger-ink" : c.saldo < 0 ? "text-success-ink" : "text-muted"
                            )}
                          >
                            {fmtMoney(c.saldo, "ARS", { abs: true })}
                          </span>
                          <span className="text-2xs text-subtle">
                            {c.saldo > 0 ? "Adeuda" : c.saldo < 0 ? "A favor" : "Saldado"}
                          </span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        {/* Panel derecho: movimientos */}
        <section
          aria-label="Movimientos"
          className={clsx(
            "flex-1 min-w-0 bg-white border border-border rounded-2xl shadow-card flex-col overflow-hidden",
            seleccionado ? "flex" : "hidden lg:flex"
          )}
        >
          {!seleccionado ? (
            <div className="flex-1 flex items-center justify-center">
              <EmptyState
                icon={<UserRound size={22} />}
                title="Seleccioná un cliente"
                description="Hacé clic en un nombre de la lista para ver todos sus movimientos y el saldo histórico."
              />
            </div>
          ) : (
            <>
              <div className="px-4 sm:px-5 pt-4 pb-4 border-b border-border space-y-4">
                <div className="flex items-start gap-2">
                  <IconButton
                    label="Volver a la lista de clientes"
                    onClick={() => setSeleccionado(null)}
                    className="lg:hidden -ml-1.5 mt-0.5"
                  >
                    <ArrowLeft size={18} />
                  </IconButton>
                  <div className="min-w-0 flex-1">
                    <p className="text-2xs text-muted uppercase tracking-wider font-semibold">Cliente</p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-0.5">
                      <h2 className="text-base sm:text-lg font-bold text-ink leading-snug break-words">{seleccionado}</h2>
                      <SaldoTag saldo={saldoSeleccionado} />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <Stat
                    label="Saldo neto"
                    value={fmtMoney(saldoSeleccionado, "ARS", { abs: true })}
                    sub={saldoSeleccionado > 0 ? "A favor empresa" : saldoSeleccionado < 0 ? "A favor cliente" : "Sin saldo"}
                    tone={saldoSeleccionado > 0 ? "danger" : saldoSeleccionado < 0 ? "success" : "default"}
                  />
                  {loadingMov ? (
                    [...Array(3)].map((_, i) => <Skeleton key={i} className="h-[62px] rounded-xl" />)
                  ) : (
                    <>
                      <Stat label="Total debe" value={fmtMoney(resumenMov.debe, "ARS", { dashZero: true })} sub="Facturas y débitos" />
                      <Stat label="Total haber" value={fmtMoney(resumenMov.haber, "ARS", { dashZero: true })} sub="Cobros y créditos" />
                      <Stat label="Movimientos" value={fmtNumber(movimientos.length)} />
                    </>
                  )}
                </div>
              </div>

              <div className="flex-1 min-h-0 flex flex-col">
                {loadingMov ? (
                  <div className="p-5">
                    <ListSkeleton rows={8} />
                  </div>
                ) : errorMov ? (
                  <ErrorState onRetry={() => seleccionado && selectCliente(seleccionado)} />
                ) : movimientos.length === 0 ? (
                  <EmptyState title="Sin movimientos" description="Este cliente no tiene movimientos registrados." />
                ) : (
                  <TableContainer className="flex-1 min-h-0 max-h-[70vh] lg:max-h-none">
                    <Table>
                      <THead>
                        <tr>
                          <TH>Fecha</TH>
                          <TH>Comprobante</TH>
                          <TH className="hidden md:table-cell">Documento</TH>
                          <TH className="hidden md:table-cell">Vencimiento</TH>
                          <TH align="right">Debe</TH>
                          <TH align="right">Haber</TH>
                          <TH align="right">Saldo</TH>
                        </tr>
                      </THead>
                      <TBody>
                        {movimientos.map((m, i) => {
                          const debe = num(m.debe_ppal);
                          const haber = num(m.haber_ppal);
                          const saldo = num(m.saldo);
                          return (
                            <TR key={i}>
                              <TD muted className="whitespace-nowrap num">{fmtDate(m.fecha)}</TD>
                              <TD className="text-xs">{m.tipo || "-"}</TD>
                              <TD muted className="hidden md:table-cell">{m.documento || "-"}</TD>
                              <TD muted className="hidden md:table-cell whitespace-nowrap num">{fmtDate(m.fecha_vencimiento)}</TD>
                              <TD numeric className={clsx("text-xs", debe > 0 ? "text-ink" : "text-subtle")}>
                                {debe > 0 ? fmtMoney(debe, "ARS", { abs: true, dashZero: true }) : "-"}
                              </TD>
                              <TD numeric className={clsx("text-xs", haber > 0 ? "text-success-ink" : "text-subtle")}>
                                {haber > 0 ? fmtMoney(haber, "ARS", { abs: true, dashZero: true }) : "-"}
                              </TD>
                              <TD
                                numeric
                                className={clsx(
                                  "text-xs font-semibold",
                                  saldo > 0 ? "text-danger-ink" : saldo < 0 ? "text-success-ink" : "text-subtle"
                                )}
                              >
                                {fmtMoney(saldo, "ARS", { abs: true, dashZero: true })}
                              </TD>
                            </TR>
                          );
                        })}
                      </TBody>
                    </Table>
                  </TableContainer>
                )}
                {!loadingMov && !errorMov && movimientos.length > 0 && (
                  <p className="px-5 py-2.5 border-t border-border text-2xs text-muted flex flex-wrap gap-x-4 gap-y-1 shrink-0">
                    <span className="inline-flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-danger" />Saldo en rojo: el cliente adeuda</span>
                    <span className="inline-flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-success" />Saldo en verde: a favor del cliente</span>
                  </p>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
