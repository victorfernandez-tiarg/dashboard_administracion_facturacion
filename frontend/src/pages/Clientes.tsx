import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Search, X, Users, MousePointerClick, FileText } from "lucide-react";
import toast from "react-hot-toast";
import api from "../api";
import {
  PageHeader, Card, Badge, EmptyState, ErrorState, Skeleton, ListSkeleton,
  TableContainer, Table, THead, TBody, TH, TR, TD, IconButton,
} from "../components/ui";
import { fmtMoney, fmtNumber } from "../lib/format";
import { AGING_COLORS, AGING_SOFT, AGING_TEXT } from "../lib/chartTheme";

const MAX_FILAS = 100;

/** Chip del tramo de aging: fondo suave + punto de color + texto legible (nunca sólo color). */
function AgingChip({ aging }: { aging: string }) {
  const fill = AGING_COLORS[aging];
  if (!fill) return <Badge tone="neutral">{aging}</Badge>;
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-2xs font-medium whitespace-nowrap"
      style={{ background: AGING_SOFT[aging], color: AGING_TEXT[aging] }}
    >
      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: fill }} />
      {aging}
    </span>
  );
}

function DetailRow({ label, children, strong }: { label: string; children: ReactNode; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2 border-b border-border/70 last:border-b-0">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className={`num text-sm text-right ${strong ? "font-semibold" : "font-medium text-ink"}`}>{children}</dd>
    </div>
  );
}

export default function Clientes() {
  const [clientes, setClientes] = useState<any[]>([]);
  const [saldos, setSaldos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(false);
    Promise.all([api.get("/data/facturacion-por-cliente"), api.get("/data/cc-saldos")])
      .then(([f, s]) => { setClientes(f.data); setSaldos(s.data); })
      .catch(() => { setError(true); toast.error("Error al cargar clientes"); })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  // En mobile el detalle queda debajo del listado: lo traemos a la vista al seleccionar.
  const detailRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (selected && window.innerWidth < 1024) {
      detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [selected]);

  const saldoMap = Object.fromEntries(saldos.map((s) => [s.cliente?.toLowerCase(), s]));

  const filtrados = clientes.filter((c) =>
    !search || c.cliente?.toLowerCase().includes(search.toLowerCase())
  );
  const visibles = filtrados.slice(0, MAX_FILAS);

  const clienteSelected = selected ? clientes.find((c) => c.cliente === selected) : null;
  const saldoSelected = selected ? saldoMap[selected.toLowerCase()] : null;

  const searchBox = (
    <div className="relative w-full sm:w-72">
      <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-subtle pointer-events-none" />
      <input
        type="search"
        aria-label="Buscar cliente"
        className="w-full h-9 rounded-lg border border-border bg-white pl-9 pr-8 text-sm text-ink placeholder:text-subtle focus:outline-none focus:border-brand-300 focus:ring-2 focus:ring-brand/30 transition"
        placeholder="Buscar cliente..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      {search && (
        <button
          type="button"
          aria-label="Borrar búsqueda"
          onClick={() => setSearch("")}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-subtle hover:text-ink"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );

  const listSubtitle = loading
    ? "Cargando…"
    : filtrados.length > MAX_FILAS
      ? `Mostrando ${MAX_FILAS} de ${fmtNumber(filtrados.length)} · refiná la búsqueda para ver más`
      : `${fmtNumber(filtrados.length)} ${filtrados.length === 1 ? "cliente" : "clientes"}${search ? " encontrados" : ""}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Clientes"
        description="Facturación acumulada y saldo de cuenta corriente por cliente. Hacé clic en una fila para ver el detalle."
        actions={searchBox}
      />

      {error && !loading ? (
        <Card><ErrorState onRetry={load} /></Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
          {/* Lista */}
          <Card
            className="lg:col-span-2 overflow-hidden"
            title="Listado de clientes"
            subtitle={listSubtitle}
            icon={<Users size={16} />}
            padding="none"
          >
            {loading ? (
              <div className="p-5"><ListSkeleton rows={10} /></div>
            ) : clientes.length === 0 ? (
              <EmptyState
                title="Sin clientes"
                description="Subí el Excel de Facturación desde el panel lateral para ver los clientes."
              />
            ) : filtrados.length === 0 ? (
              <EmptyState
                icon={<Search size={20} />}
                title="Sin resultados"
                description={`Ningún cliente coincide con "${search}".`}
                action={<button type="button" onClick={() => setSearch("")} className="text-xs font-semibold text-brand hover:underline">Borrar búsqueda</button>}
              />
            ) : (
              <TableContainer maxHeight="calc(100vh - 16rem)" className="min-h-[200px]">
                <Table>
                  <THead>
                    <tr>
                      <TH>Cliente</TH>
                      <TH align="right">Total ARS</TH>
                      <TH align="right">Total USD</TH>
                      <TH align="right">Deuda</TH>
                      <TH>Aging</TH>
                    </tr>
                  </THead>
                  <TBody>
                    {visibles.map((c) => {
                      const s = saldoMap[c.cliente?.toLowerCase()];
                      const isSel = selected === c.cliente;
                      return (
                        <TR
                          key={c.cliente}
                          selected={isSel}
                          interactive
                          aria-selected={isSel}
                          tabIndex={0}
                          onClick={() => setSelected(isSel ? null : c.cliente)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setSelected(isSel ? null : c.cliente);
                            }
                          }}
                        >
                          <TD truncate className={`max-w-[260px] font-medium ${isSel ? "text-brand-700" : ""}`} title={c.cliente}>
                            {c.cliente}
                          </TD>
                          <TD numeric className="text-muted">{fmtMoney(c.total_ars)}</TD>
                          <TD numeric className="text-muted">{fmtMoney(c.total_usd, "USD")}</TD>
                          <TD numeric className="font-medium">{s ? fmtMoney(s.saldo_actual) : <span className="text-subtle">-</span>}</TD>
                          <TD>{s?.aging ? <AgingChip aging={s.aging} /> : <span className="text-subtle">-</span>}</TD>
                        </TR>
                      );
                    })}
                  </TBody>
                </Table>
              </TableContainer>
            )}
          </Card>

          {/* Panel detalle */}
          <div ref={detailRef} className="lg:sticky lg:top-24 scroll-mt-20">
          <Card
            title={clienteSelected ? <span className="break-words">{clienteSelected.cliente}</span> : "Detalle del cliente"}
            subtitle={clienteSelected ? clienteSelected.razon_social : undefined}
            actions={clienteSelected ? (
              <IconButton label="Cerrar detalle" onClick={() => setSelected(null)}>
                <X size={15} />
              </IconButton>
            ) : undefined}
          >
            {loading ? (
              <div className="space-y-3">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/2" />
                <ListSkeleton rows={5} />
              </div>
            ) : clienteSelected ? (
              <div className="space-y-4">
                <div>
                  <p className="text-2xs font-semibold uppercase tracking-wider text-muted mb-1 flex items-center gap-1.5">
                    <FileText size={12} /> Facturación
                  </p>
                  <dl>
                    <DetailRow label="Facturas">{fmtNumber(clienteSelected.cantidad_facturas)}</DetailRow>
                    <DetailRow label="Total ARS">{fmtMoney(clienteSelected.total_ars)}</DetailRow>
                    <DetailRow label="Total USD">{fmtMoney(clienteSelected.total_usd, "USD")}</DetailRow>
                  </dl>
                </div>
                {saldoSelected ? (
                  <div className="rounded-xl bg-surface p-3">
                    <p className="text-2xs font-semibold uppercase tracking-wider text-muted mb-1">Cuenta corriente</p>
                    <dl>
                      <DetailRow label="Saldo actual" strong>
                        <span className="text-danger-ink">{fmtMoney(saldoSelected.saldo_actual)}</span>
                      </DetailRow>
                      <DetailRow label="Saldo vencido">{fmtMoney(saldoSelected.saldo_vencido)}</DetailRow>
                      <DetailRow label="Aging">
                        {saldoSelected.aging ? <AgingChip aging={saldoSelected.aging} /> : "-"}
                      </DetailRow>
                    </dl>
                  </div>
                ) : (
                  <p className="text-xs text-muted rounded-xl bg-surface p-3">Sin saldo registrado en cuenta corriente.</p>
                )}
              </div>
            ) : (
              <EmptyState
                compact
                icon={<MousePointerClick size={16} />}
                title="Seleccioná un cliente"
                description="Hacé clic en una fila del listado para ver el detalle."
              />
            )}
          </Card>
          </div>
        </div>
      )}
    </div>
  );
}
