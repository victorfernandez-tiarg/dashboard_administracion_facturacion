import { Drawer, Stat, ListSkeleton, Skeleton, ErrorState, EmptyState, Badge, SectionTitle } from "../../components/ui";
import { fmtCompact, fmtMoney, fmtMonth, fmtNumber, fmtPct } from "../../lib/format";
import { empresaColor } from "../../lib/chartTheme";
import MixBars from "./MixBars";
import { num, type BarActiva, type DetalleData } from "./types";

interface Props {
  open: boolean;
  onClose: () => void;
  detalle: DetalleData | null;
  loading: boolean;
  /** Mes/empresa pedidos (para mostrar el encabezado mientras carga o si falla). */
  barActiva: BarActiva | null;
  clienteActivo: string | null;
  onRetry: () => void;
}

export default function DetalleMesDrawer({ open, onClose, detalle, loading, barActiva, clienteActivo, onRetry }: Props) {
  const empresa = detalle?.empresa ?? barActiva?.empresa ?? "";
  const mes = detalle?.mes ?? barActiva?.mes ?? "";
  const color = empresaColor(empresa);

  return (
    <Drawer
      open={open}
      onClose={onClose}
      width="sm"
      eyebrow="Detalle mensual"
      title={
        <span className="inline-flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: color }} aria-hidden />
          {empresa || "Cargando..."}
        </span>
      }
      subtitle={
        <div className="flex flex-wrap items-center gap-2 mt-1">
          {mes && <span className="font-medium text-ink-soft">{fmtMonth(mes, true)}</span>}
          {clienteActivo && <Badge tone="brand">{clienteActivo}</Badge>}
        </div>
      }
    >
      {loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-2.5">
            <Skeleton className="h-16 rounded-xl" />
            <Skeleton className="h-16 rounded-xl" />
          </div>
          <ListSkeleton rows={4} />
          <ListSkeleton rows={6} />
        </div>
      ) : detalle ? (
        <div className="space-y-7">
          <div className="grid grid-cols-2 gap-2.5">
            <Stat label="Facturado ARS" value={fmtMoney(detalle.resumen.facturado_ars)} />
            <Stat label="Equivalente en USD" value={fmtMoney(detalle.resumen.facturado_usd, "USD")} />
          </div>

          {detalle.por_linea.length > 0 && (
            <section>
              <SectionTitle title="Mix por Nivel 1" />
              <MixBars items={detalle.por_linea} color={color} />
            </section>
          )}

          {detalle.top_clientes.length > 0 ? (
            <section>
              <SectionTitle title="Top clientes del mes" description="Participación sobre los clientes listados" />
              <ol className="divide-y divide-border/70">
                {(() => {
                  const totalClientes = detalle.top_clientes.reduce((s, x) => s + num(x.ars), 0);
                  return detalle.top_clientes.map((c, i) => {
                    const pct = totalClientes > 0 ? (num(c.ars) / totalClientes) * 100 : 0;
                    return (
                      <li key={c.cliente} className="flex items-center gap-3 py-2.5">
                        <span className="text-2xs text-subtle w-5 text-right num shrink-0">{i + 1}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-ink truncate" title={c.cliente}>{c.cliente}</p>
                          <p className="text-2xs text-subtle num">{fmtNumber(c.facturas)} facturas</p>
                        </div>
                        <div className="text-right shrink-0 num">
                          <p className="text-xs font-semibold text-ink">{fmtCompact(c.ars)}</p>
                          <p className="text-2xs text-muted">{fmtPct(pct, { decimals: 0 })}</p>
                        </div>
                      </li>
                    );
                  });
                })()}
              </ol>
            </section>
          ) : detalle.por_linea.length === 0 ? (
            <EmptyState compact title="Sin movimientos" description="No hay facturas para este mes con los filtros actuales." />
          ) : null}
        </div>
      ) : (
        <ErrorState compact title="No pudimos cargar el detalle" onRetry={onRetry} />
      )}
    </Drawer>
  );
}
