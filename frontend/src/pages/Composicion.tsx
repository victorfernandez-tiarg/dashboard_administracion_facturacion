import { Fragment, useEffect, useState, useMemo } from "react";
import type { ReactNode } from "react";
import toast from "react-hot-toast";
import clsx from "clsx";
import api from "../api";
import { useRegisterUploader } from "../hooks/useUploadSlot";
import {
  AlertTriangle, ChevronDown, ChevronRight, Clock, FileSpreadsheet, Receipt, Search, Users, Wallet, X,
} from "lucide-react";
import { useGlobalFilters } from "../hooks/useGlobalFilters";
import {
  PageHeader, Card, KpiCard, Button, IconButton, EmptyState, ErrorState, Skeleton, ListSkeleton,
  TableContainer, Table, THead, TBody, TH, TR, TD, TotalRow,
} from "../components/ui";
import { fmtMoney, fmtDate, fmtNumber, fmtPct, fmtCompact } from "../lib/format";
import { AGING_BUCKETS, AGING_COLORS, AGING_TEXT, AGING_SOFT } from "../lib/chartTheme";

const fmt = (v: number) => fmtMoney(v);

function aging(dias: number) {
  if (dias <= 0) return "Al día";
  if (dias <= 30) return "1–30 días";
  if (dias <= 60) return "31–60 días";
  if (dias <= 90) return "61–90 días";
  return "+90 días";
}

/** Fecha de última carga desde /data/meta (value puede venir como objeto o string JSON). */
function metaTimestamp(v: unknown): string | null {
  try {
    const o = typeof v === "string" ? JSON.parse(v) : v;
    return (o && typeof o === "object" && typeof (o as any).timestamp === "string") ? (o as any).timestamp : null;
  } catch {
    return null;
  }
}

/** Chip de tramo: punto con el color del tramo + texto con tinta legible + ícono si está vencido. */
function AgingChip({ bucket, children }: { bucket: string; children?: ReactNode }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-2xs font-semibold whitespace-nowrap border"
      style={{ background: AGING_SOFT[bucket], color: AGING_TEXT[bucket], borderColor: AGING_COLORS[bucket] + "66" }}
    >
      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: AGING_COLORS[bucket] }} />
      {bucket === "+90 días" && <AlertTriangle size={11} aria-hidden />}
      {children ?? bucket}
    </span>
  );
}

/** Días vencido con tinta del tramo; "Al día" cuando no venció. */
function DiasVencido({ dias }: { dias: number }) {
  const b = aging(dias);
  if (dias <= 0) return <span className="text-2xs font-medium" style={{ color: AGING_TEXT[b] }}>Al día</span>;
  return (
    <span className="font-semibold num" style={{ color: AGING_TEXT[b] }}>
      {fmtNumber(dias)} <span className="text-2xs font-medium">días</span>
    </span>
  );
}

/** Barra segmentada por tramo + leyenda con importe y % (identidad nunca sólo por color). */
function AgingBreakdown({ montos, total }: { montos: Record<string, number>; total: number }) {
  const buckets = AGING_BUCKETS.filter((b) => (montos[b] || 0) > 0);
  if (total <= 0 || buckets.length === 0) return null;
  return (
    <div className="space-y-3">
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-surface-sunken gap-[2px]" role="img"
        aria-label={buckets.map((b) => `${b}: ${fmt(montos[b])}`).join(", ")}>
        {buckets.map((b) => (
          <div
            key={b}
            className="h-full first:rounded-l-full last:rounded-r-full"
            style={{ width: `${(montos[b] / total) * 100}%`, background: AGING_COLORS[b], minWidth: 3 }}
            title={`${b}: ${fmt(montos[b])} (${fmtPct((montos[b] / total) * 100)})`}
          />
        ))}
      </div>
      <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
        {AGING_BUCKETS.map((b) => {
          const v = montos[b] || 0;
          return (
            <li
              key={b}
              className={clsx("rounded-xl border px-3 py-2 min-w-0", v > 0 ? "border-border bg-white" : "border-border/60 bg-surface opacity-60")}
            >
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ background: AGING_COLORS[b] }} />
                <span className="text-2xs font-semibold text-ink-soft truncate">{b}</span>
                {b !== "Al día" && <span className="ml-auto text-2xs text-subtle">vencido</span>}
              </div>
              <p className="text-sm font-bold text-ink num mt-1 truncate" title={fmt(v)}>{v > 0 ? fmt(v) : "-"}</p>
              <p className="text-2xs text-muted num">{v > 0 ? fmtPct((v / total) * 100) : "0 %"}</p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function Composicion() {
  const { ccModo, ccSeleccionados, dvModo, dvSeleccionados, clientesModo, clientesSeleccionados } = useGlobalFilters();
  const [comp, setComp] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState("");
  const [seleccionados, setSeleccionados] = useState<Set<string>>(new Set());
  const [expandidos, setExpandidos] = useState<Set<string>>(new Set());
  const [actualizado, setActualizado] = useState<string | null>(null);

  const fetchMeta = () => {
    api.get("/data/meta")
      .then((r) => setActualizado(metaTimestamp(r.data?.composicion_ultima_actualizacion)))
      .catch(() => {});
  };

  const fetchData = async () => {
    setLoading(true);
    setError(false);
    try {
      const params: Record<string, string> = {};
      if (ccSeleccionados.length > 0)
        params[ccModo === "excluir" ? "cc_excluir" : "cc_incluir"] = ccSeleccionados.join(",");
      if (dvSeleccionados.length > 0)
        params[dvModo === "excluir" ? "dv_excluir" : "dv_incluir"] = dvSeleccionados.join(",");
      if (clientesSeleccionados.length > 0)
        params[clientesModo === "excluir" ? "cliente_excluir" : "cliente_incluir"] = clientesSeleccionados.join(",");
      const { data } = await api.get("/data/cc-composicion", { params });
      setComp(data);
    } catch {
      setError(true);
      toast.error("Error al cargar composición");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [ccModo, ccSeleccionados.join(","), dvModo, dvSeleccionados.join(","), clientesModo, clientesSeleccionados.join(",")]);
  useEffect(() => { fetchMeta(); }, []);

  const handleUpload = async (file: File) => {
    setUploading(true);
    const form = new FormData();
    form.append("file", file);
    try {
      const { data } = await api.post("/etl/upload/composicion", form);
      toast.success(`✓ ${data.filas} comprobantes procesados`);
      fetchData();
      fetchMeta();
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Error al procesar archivo");
    } finally {
      setUploading(false);
    }
  };

  useRegisterUploader(handleUpload, "composicion_saldos.xlsx", uploading);

  // Agrupar comprobantes por cliente
  const porCliente = useMemo(() => {
    const map: Record<string, { cliente: string; saldo: number; maxDias: number; comprobantes: any[] }> = {};
    for (const c of comp) {
      if (!map[c.cliente]) map[c.cliente] = { cliente: c.cliente, saldo: 0, maxDias: 0, comprobantes: [] };
      const saldo = parseFloat(c.saldo_abierto || "0");
      map[c.cliente].saldo += saldo;
      map[c.cliente].maxDias = Math.max(map[c.cliente].maxDias, c.dias_vencido_item || 0);
      map[c.cliente].comprobantes.push(c);
    }
    return Object.values(map).sort((a, b) => b.saldo - a.saldo);
  }, [comp]);

  // Distribución de la deuda total por tramo (sólo visual).
  const agingTotal = useMemo(() => {
    const m: Record<string, number> = {};
    for (const c of comp) {
      const ag = aging(c.dias_vencido_item || 0);
      m[ag] = (m[ag] || 0) + parseFloat(c.saldo_abierto || "0");
    }
    return m;
  }, [comp]);

  const filtrados = porCliente.filter((c) =>
    !search || c.cliente?.toLowerCase().includes(search.toLowerCase())
  );

  const deudaTotal = comp.reduce((s, c) => s + parseFloat(c.saldo_abierto || "0"), 0);
  const deudaSeleccionada = filtrados
    .filter((c) => seleccionados.has(c.cliente))
    .reduce((s, c) => s + c.saldo, 0);
  const totalTabla = filtrados.reduce((s, c) => s + c.saldo, 0);
  const deudaVencida = deudaTotal - (agingTotal["Al día"] || 0);
  const deuda90 = agingTotal["+90 días"] || 0;
  const clientesVencidos = porCliente.filter((c) => c.maxDias > 0).length;

  const toggleSeleccion = (cliente: string) => {
    setSeleccionados((prev) => {
      const next = new Set(prev);
      if (next.has(cliente)) next.delete(cliente);
      else next.add(cliente);
      return next;
    });
  };

  const toggleExpandido = (cliente: string) => {
    setExpandidos((prev) => {
      const next = new Set(prev);
      if (next.has(cliente)) next.delete(cliente);
      else next.add(cliente);
      return next;
    });
  };

  const todosMarcados = filtrados.length > 0 && filtrados.every((c) => seleccionados.has(c.cliente));
  const algunosMarcados = !todosMarcados && filtrados.some((c) => seleccionados.has(c.cliente));
  const toggleTodos = () => {
    if (todosMarcados) setSeleccionados(new Set());
    else setSeleccionados(new Set(filtrados.map((c) => c.cliente)));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Composición de saldos"
        description="Deuda abierta por comprobante y antigüedad. Marcá varios clientes para ver el total combinado."
        dataDate={actualizado}
        dataLabel="Actualizado al"
      />

      {loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => <KpiCard key={i} label=" " value="" loading />)}
          </div>
          <Card>
            <Skeleton className="h-4 w-1/4 mb-4" />
            <Skeleton className="h-3 w-full mb-4 rounded-full" />
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-2">
              {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
            </div>
          </Card>
          <Card>
            <ListSkeleton rows={8} />
          </Card>
        </div>
      ) : error ? (
        <Card>
          <ErrorState onRetry={fetchData} />
        </Card>
      ) : comp.length === 0 ? (
        <Card>
          <EmptyState
            icon={<FileSpreadsheet size={22} />}
            title="Sin datos de composición"
            description="Subí el Excel de composición de saldos desde el panel lateral para ver el detalle por comprobante."
          />
        </Card>
      ) : (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              label="Total deuda"
              value={fmt(deudaTotal)}
              sub={`${fmtNumber(porCliente.length)} clientes`}
              icon={<Wallet size={16} />}
            />
            <KpiCard
              label="Deuda vencida"
              value={fmt(deudaVencida)}
              sub={deudaTotal > 0 ? `${fmtPct((deudaVencida / deudaTotal) * 100)} del total · ${fmtNumber(clientesVencidos)} clientes` : undefined}
              color="amber"
              icon={<Clock size={16} />}
              hint="Saldo de comprobantes con al menos 1 día de vencidos"
            />
            <KpiCard
              label="Vencida +90 días"
              value={fmt(deuda90)}
              sub={deudaTotal > 0 ? `${fmtPct((deuda90 / deudaTotal) * 100)} del total` : undefined}
              color="red"
              icon={<AlertTriangle size={16} />}
            />
            <KpiCard
              label="Comprobantes"
              value={fmtNumber(comp.length)}
              sub="pendientes de cobro"
              icon={<Receipt size={16} />}
            />
          </div>

          {/* Antigüedad de la deuda */}
          <Card
            title="Antigüedad de la deuda"
            subtitle={`Total ${fmtCompact(deudaTotal)} · vencido ${fmtCompact(deudaVencida)}`}
          >
            <AgingBreakdown montos={agingTotal} total={deudaTotal} />
          </Card>

          {/* Tabla deudores */}
          <Card
            title="Deudores"
            subtitle={`${fmtNumber(filtrados.length)}${search ? ` de ${fmtNumber(porCliente.length)}` : ""} clientes · ordenados por saldo`}
            padding="none"
            actions={
              <div className="relative">
                <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-subtle pointer-events-none" />
                <input
                  type="search"
                  aria-label="Buscar cliente"
                  className="border border-border rounded-lg pl-8 pr-3 py-1.5 text-sm bg-white placeholder:text-subtle focus:outline-none focus:ring-2 focus:ring-brand/40 w-44 sm:w-56"
                  placeholder="Buscar cliente..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            }
          >
            {filtrados.length === 0 ? (
              <EmptyState
                compact
                icon={<Search size={16} />}
                title="Sin resultados"
                description={<>No hay clientes que coincidan con &ldquo;{search}&rdquo;.</>}
              />
            ) : (
              <TableContainer maxHeight="70vh">
                <Table>
                  <THead>
                    <tr>
                      <TH className="w-10 pr-0">
                        <input
                          type="checkbox"
                          aria-label="Seleccionar todos"
                          checked={todosMarcados}
                          ref={(el) => { if (el) el.indeterminate = algunosMarcados; }}
                          onChange={toggleTodos}
                          className="accent-brand w-4 h-4 cursor-pointer align-middle"
                        />
                      </TH>
                      <TH>Cliente</TH>
                      <TH align="right">Saldo total</TH>
                      <TH align="right" className="hidden sm:table-cell">Comprobantes</TH>
                      <TH>Aging máx.</TH>
                    </tr>
                  </THead>
                  <TBody>
                    {filtrados.map((c) => {
                      const expanded = expandidos.has(c.cliente);
                      const selected = seleccionados.has(c.cliente);
                      const ag = aging(c.maxDias);
                      const comprobantesOrdenados = expanded
                        ? [...c.comprobantes].sort((a: any, b: any) => (b.dias_vencido_item || 0) - (a.dias_vencido_item || 0))
                        : [];
                      return (
                        <Fragment key={c.cliente}>
                          <TR selected={selected}>
                            <TD className="w-10 pr-0">
                              <input
                                type="checkbox"
                                aria-label={`Seleccionar ${c.cliente}`}
                                checked={selected}
                                onChange={() => toggleSeleccion(c.cliente)}
                                className="accent-brand w-4 h-4 cursor-pointer align-middle"
                              />
                            </TD>
                            <TD className="max-w-[360px]">
                              <button
                                type="button"
                                onClick={() => toggleExpandido(c.cliente)}
                                aria-expanded={expanded}
                                className="group/btn flex items-center gap-1.5 text-left font-medium text-ink hover:text-brand-700 min-w-0 max-w-full"
                                title={expanded ? "Ocultar comprobantes" : "Ver comprobantes"}
                              >
                                <span className="text-subtle group-hover/btn:text-brand shrink-0">
                                  {expanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                                </span>
                                <span className="truncate">{c.cliente}</span>
                              </button>
                            </TD>
                            <TD numeric className="font-semibold">{fmt(c.saldo)}</TD>
                            <TD numeric muted className="hidden sm:table-cell">{fmtNumber(c.comprobantes.length)}</TD>
                            <TD><AgingChip bucket={ag} /></TD>
                          </TR>

                          {/* Detalle comprobantes */}
                          {expanded && (
                            <tr>
                              <td colSpan={5} className="bg-surface/70 border-b border-border p-0">
                                <div className="pl-10 pr-4 py-2 overflow-x-auto">
                                  <table className="w-full text-xs num">
                                    <thead>
                                      <tr className="text-left text-2xs font-semibold uppercase tracking-wider text-muted">
                                        <th className="px-3 py-1.5">Documento</th>
                                        <th className="px-3 py-1.5">Emisión</th>
                                        <th className="px-3 py-1.5 text-right">Saldo abierto</th>
                                        <th className="px-3 py-1.5">Vencimiento</th>
                                        <th className="px-3 py-1.5 text-right">Días vencido</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {comprobantesOrdenados.map((cp: any, i: number) => (
                                        <tr key={i} className="border-t border-border/60 hover:bg-white/70">
                                          <td className="px-3 py-1.5 text-ink font-mono">{cp.documento_ref || "-"}</td>
                                          <td className="px-3 py-1.5 text-muted whitespace-nowrap">{fmtDate(cp.fecha_emision_comp)}</td>
                                          <td className="px-3 py-1.5 text-right font-medium text-ink whitespace-nowrap">{fmt(parseFloat(cp.saldo_abierto || "0"))}</td>
                                          <td className="px-3 py-1.5 text-muted whitespace-nowrap">{fmtDate(cp.venc_comp)}</td>
                                          <td className="px-3 py-1.5 text-right whitespace-nowrap"><DiasVencido dias={cp.dias_vencido_item || 0} /></td>
                                        </tr>
                                      ))}
                                      <tr className="border-t border-border">
                                        <td colSpan={2} className="px-3 py-1.5 font-semibold text-muted">Subtotal</td>
                                        <td className="px-3 py-1.5 text-right font-bold text-ink whitespace-nowrap">{fmt(c.saldo)}</td>
                                        <td colSpan={2} />
                                      </tr>
                                    </tbody>
                                  </table>
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })}
                  </TBody>
                  {/* Fila de totales */}
                  <tfoot className="sticky bottom-0 z-10">
                    <TotalRow className="text-xs">
                      <TD />
                      <TD>
                        Total{seleccionados.size > 0 ? ` (${seleccionados.size} seleccionados: ${fmt(deudaSeleccionada)})` : ` — ${filtrados.length} clientes`}
                      </TD>
                      <TD numeric className="font-bold">{fmt(totalTabla)}</TD>
                      <TD numeric muted className="hidden sm:table-cell font-normal">
                        {fmtNumber(filtrados.reduce((s, c) => s + c.comprobantes.length, 0))} comp.
                      </TD>
                      <TD />
                    </TotalRow>
                  </tfoot>
                </Table>
              </TableContainer>
            )}
          </Card>

          {/* Barra de selección */}
          {seleccionados.size > 0 && (
            <div className="sticky bottom-4 z-20 flex flex-wrap items-center gap-3 rounded-2xl border border-brand-200 bg-brand-50/95 backdrop-blur px-4 py-2.5 shadow-card animate-fade-in">
              <Users size={15} className="text-brand-600 shrink-0" />
              <p className="text-sm text-brand-800 flex-1 min-w-0">
                <span className="font-semibold">{seleccionados.size} {seleccionados.size === 1 ? "cliente seleccionado" : "clientes seleccionados"}</span>
                <span className="text-brand-700"> · Total combinado </span>
                <span className="font-bold num">{fmt(deudaSeleccionada)}</span>
              </p>
              <Button
                size="xs"
                variant="ghost"
                onClick={() => document.getElementById("deuda-combinada")?.scrollIntoView({ behavior: "smooth", block: "start" })}
              >
                Ver detalle
              </Button>
              <Button size="xs" variant="secondary" leftIcon={<X size={12} />} onClick={() => setSeleccionados(new Set())}>
                Limpiar selección
              </Button>
            </div>
          )}

          {/* Panel de deuda combinada para múltiples seleccionados */}
          {seleccionados.size > 0 && (() => {
            const clientesSelecArr = filtrados.filter((c) => seleccionados.has(c.cliente));
            const todosComprobantes = clientesSelecArr.flatMap((c) =>
              c.comprobantes.map((cp: any) => ({ ...cp, _cliente: c.cliente }))
            ).sort((a: any, b: any) => (b.dias_vencido_item || 0) - (a.dias_vencido_item || 0));

            // Resumen por aging
            const agingMap: Record<string, number> = {};
            for (const cp of todosComprobantes) {
              const ag = aging(cp.dias_vencido_item || 0);
              agingMap[ag] = (agingMap[ag] || 0) + parseFloat(cp.saldo_abierto || "0");
            }
            const totalAging = Object.values(agingMap).reduce((s, v) => s + v, 0);

            return (
              <div id="deuda-combinada" className="scroll-mt-20 bg-white border border-brand-200 rounded-2xl shadow-card overflow-hidden animate-fade-in">
                <div className="px-5 py-3.5 border-b border-brand-100 bg-brand-50 flex items-start gap-3">
                  <span className="w-8 h-8 rounded-lg bg-white border border-brand-100 text-brand-600 flex items-center justify-center shrink-0">
                    <Users size={15} />
                  </span>
                  <div className="flex-1 min-w-0">
                    <h2 className="text-sm font-semibold text-brand-800">
                      Deuda combinada · {seleccionados.size} {seleccionados.size === 1 ? "cliente" : "clientes"} seleccionados
                    </h2>
                    <p className="text-xs text-brand-700/80 mt-0.5">
                      {fmtNumber(todosComprobantes.length)} comprobantes pendientes · Total: <span className="font-bold text-ink num">{fmt(deudaSeleccionada)}</span>
                    </p>
                  </div>
                  <IconButton label="Quitar selección" onClick={() => setSeleccionados(new Set())}>
                    <X size={16} />
                  </IconButton>
                </div>

                {/* Breakdown por aging */}
                {clientesSelecArr.length > 0 && (
                  <div className="px-5 py-4 border-b border-border">
                    <AgingBreakdown montos={agingMap} total={totalAging} />
                  </div>
                )}

                {/* Tabla combinada */}
                {todosComprobantes.length === 0 ? (
                  <EmptyState
                    compact
                    title="Ningún seleccionado coincide con la búsqueda"
                    description="Borrá la búsqueda para ver el detalle de los clientes seleccionados."
                  />
                ) : (
                  <TableContainer maxHeight="60vh">
                    <Table className="text-xs">
                      <THead>
                        <tr>
                          <TH>Cliente</TH>
                          <TH>Comprobante</TH>
                          <TH className="hidden md:table-cell">Centro de costo</TH>
                          <TH align="right">Importe</TH>
                          <TH>Vencimiento</TH>
                          <TH align="right">Días venc.</TH>
                        </tr>
                      </THead>
                      <TBody>
                        {todosComprobantes.map((cp: any, i: number) => (
                          <TR key={i}>
                            <TD truncate className="max-w-[180px] font-medium" title={cp._cliente}>{cp._cliente}</TD>
                            <TD className="font-mono whitespace-nowrap">{cp.documento_ref || "—"}</TD>
                            <TD muted className="hidden md:table-cell">{cp.centro_costo || "—"}</TD>
                            <TD numeric className="font-semibold">{fmt(parseFloat(cp.saldo_abierto || "0"))}</TD>
                            <TD muted className="whitespace-nowrap num">{fmtDate(cp.venc_comp)}</TD>
                            <TD numeric><DiasVencido dias={cp.dias_vencido_item || 0} /></TD>
                          </TR>
                        ))}
                      </TBody>
                      <tfoot className="sticky bottom-0 z-10">
                        <TotalRow className="bg-brand-50">
                          <TD colSpan={2} className="font-semibold text-brand-800 md:hidden">
                            Total · {seleccionados.size} {seleccionados.size === 1 ? "cliente" : "clientes"}
                          </TD>
                          <TD colSpan={3} className="font-semibold text-brand-800 hidden md:table-cell">
                            Total · {seleccionados.size} {seleccionados.size === 1 ? "cliente" : "clientes"}
                          </TD>
                          <TD numeric className="text-sm font-bold text-brand-800">{fmt(deudaSeleccionada)}</TD>
                          <TD colSpan={2} numeric muted>{fmtNumber(todosComprobantes.length)} comp.</TD>
                        </TotalRow>
                      </tfoot>
                    </Table>
                  </TableContainer>
                )}
              </div>
            );
          })()}
        </>
      )}
    </div>
  );
}
