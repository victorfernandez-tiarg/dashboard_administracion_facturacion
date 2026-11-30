import { useEffect, useState } from "react";
import {
  Drawer, Stat, Skeleton, ListSkeleton, ErrorState, EmptyState, Badge, SectionTitle, SegmentedControl,
  TableContainer, Table, THead, TBody, TH, TR, TD,
} from "../../components/ui";
import { fmtCompact, fmtDate, fmtMonth, fmtNumber, fmtPct } from "../../lib/format";
import { empresaColor } from "../../lib/chartTheme";
import MixBars from "./MixBars";
import { razonSocialColor } from "./TopClientesCard";
import { esInternacional, num, type ClienteData } from "./types";

interface Props {
  open: boolean;
  onClose: () => void;
  cliente: string | null;
  data: ClienteData | null;
  loading: boolean;
  onRetry: () => void;
}

type FiltroComp = "todos" | "fc" | "nc";

export default function ClienteDrawer({ open, onClose, cliente, data, loading, onRetry }: Props) {
  const [filtro, setFiltro] = useState<FiltroComp>("todos");
  useEffect(() => { setFiltro("todos"); }, [cliente]);

  const razon = data?.resumen[0]?.razon_social;

  return (
    <Drawer
      open={open}
      onClose={onClose}
      width="md"
      eyebrow="Ficha de cliente"
      title={data?.cliente ?? cliente ?? "Cargando..."}
      subtitle={razon ? <div className="mt-1"><Badge color={razonSocialColor(razon)}>{razon}</Badge></div> : undefined}
    >
      {loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-2.5">
            <Skeleton className="h-16 rounded-xl" />
            <Skeleton className="h-16 rounded-xl" />
          </div>
          <Skeleton className="h-20 rounded-xl" />
          <ListSkeleton rows={4} />
          <ListSkeleton rows={6} />
        </div>
      ) : data ? (
        <div className="space-y-7">
          {/* Resumen por empresa */}
          {data.resumen.length > 0 && (
            <section className="space-y-4">
              {data.resumen.map((emp) => {
                const isUSD = esInternacional(emp.empresa);
                const nc = num(emp.nc_ars);
                const facturado = num(emp.facturado_ars);
                const ncPct = facturado > 0 ? (nc / facturado) * 100 : null;
                return (
                  <div key={emp.empresa}>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="w-2 h-2 rounded-full" style={{ background: empresaColor(emp.empresa) }} aria-hidden />
                      <span className="text-xs font-semibold text-ink">{emp.empresa}</span>
                      <Badge tone="neutral">{isUSD ? "USD" : "ARS"}</Badge>
                      <span className="text-2xs text-subtle num ml-auto">{fmtNumber(emp.cantidad_facturas)} comprobantes</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <Stat
                        label={`Facturado ${isUSD ? "USD" : "ARS"}`}
                        value={isUSD ? fmtCompact(emp.facturado_usd, "USD") : fmtCompact(facturado)}
                      />
                      <Stat
                        label="Notas de crédito"
                        value={fmtCompact(nc)}
                        tone={nc > 0 ? "warning" : "default"}
                        sub={ncPct != null && nc > 0 ? `${fmtPct(ncPct)} de lo facturado` : "Sin notas de crédito"}
                        className={nc > 0 ? "" : "opacity-60"}
                      />
                    </div>
                  </div>
                );
              })}
            </section>
          )}

          {/* Evolución mensual */}
          {data.mensual.length > 0 && (
            <section>
              <SectionTitle title="Evolución mensual" description="Pasá el mouse sobre una barra para ver el monto" />
              <MiniEvolucion mensual={data.mensual} />
            </section>
          )}

          {/* Mix Nivel 1 */}
          {data.por_linea.length > 0 && (
            <section>
              <SectionTitle title="Mix por Nivel 1" />
              <MixBars items={data.por_linea} color="#818cf8" />
            </section>
          )}

          {/* Comprobantes */}
          {data.facturas.length > 0 ? (
            <Comprobantes facturas={data.facturas} filtro={filtro} onFiltro={setFiltro} />
          ) : (
            <EmptyState compact title="Sin comprobantes" description="No hay comprobantes para este cliente en el período y filtros elegidos." />
          )}
        </div>
      ) : (
        <ErrorState compact title="No pudimos cargar la ficha" onRetry={onRetry} />
      )}
    </Drawer>
  );
}

function MiniEvolucion({ mensual }: { mensual: ClienteData["mensual"] }) {
  const empresas = Array.from(new Set(mensual.map((r) => r.empresa))).sort();
  const meses = Array.from(new Set(mensual.map((r) => r.mes))).sort();
  return (
    <div className="space-y-4">
      {empresas.map((emp) => {
        const isUSD = esInternacional(emp);
        const color = empresaColor(emp);
        const serie = meses.map((mes) => {
          const r = mensual.find((x) => x.mes === mes && x.empresa === emp);
          return { mes, v: r ? num(isUSD ? r.facturado_usd : r.facturado_ars) : 0 };
        });
        const max = Math.max(...serie.map((d) => d.v));
        return (
          <div key={emp} className="rounded-xl border border-border/70 px-3 pt-2.5 pb-2">
            <div className="flex items-center justify-between mb-2">
              <p className="text-2xs font-medium text-muted inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: color }} aria-hidden />
                {emp}
              </p>
              <p className="text-2xs text-subtle num">Máx. {fmtCompact(max, isUSD ? "USD" : "ARS")}</p>
            </div>
            <div className="flex items-end gap-0.5" style={{ height: 52 }}>
              {serie.map((d) => {
                const barH = max > 0 ? Math.max(Math.round((d.v / max) * 44), d.v > 0 ? 2 : 0) : 0;
                return (
                  <div key={d.mes} className="flex-1 flex flex-col items-center justify-end h-full group relative">
                    <div
                      className="w-full rounded-t-sm transition-all duration-300 group-hover:brightness-110"
                      style={{ height: barH, backgroundColor: color, opacity: d.v > 0 ? 1 : 0.12 }}
                    />
                    <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 bg-ink text-white text-2xs rounded px-1.5 py-0.5 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 num">
                      {fmtMonth(d.mes)}: {fmtCompact(d.v, isUSD ? "USD" : "ARS")}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex gap-0.5 mt-1">
              {serie.map((d) => (
                <div key={d.mes} className="flex-1 text-center">
                  <span className="text-[9px] text-subtle">{fmtMonth(d.mes).split(" ")[0]}</span>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Comprobantes({
  facturas, filtro, onFiltro,
}: {
  facturas: ClienteData["facturas"];
  filtro: FiltroComp;
  onFiltro: (f: FiltroComp) => void;
}) {
  const nNC = facturas.filter((f) => f.es_nota_credito).length;
  const nFC = facturas.length - nNC;
  const visibles = facturas.filter((f) =>
    filtro === "todos" ? true : filtro === "nc" ? f.es_nota_credito : !f.es_nota_credito
  );
  return (
    <section>
      <SectionTitle
        title={`Comprobantes (${facturas.length})`}
        actions={
          nNC > 0 ? (
            <SegmentedControl<FiltroComp>
              size="sm"
              label="Filtrar comprobantes"
              value={filtro}
              onChange={onFiltro}
              items={[
                { value: "todos", label: "Todos", count: facturas.length },
                { value: "fc", label: "FC", count: nFC },
                { value: "nc", label: "NC", count: nNC },
              ]}
            />
          ) : undefined
        }
      />
      <div className="rounded-xl border border-border overflow-hidden">
        <TableContainer maxHeight={420}>
          <Table className="text-xs">
            <THead>
              <tr>
                <TH className="px-3">Tipo</TH>
                <TH className="px-3">Número</TH>
                <TH className="px-3">Fecha</TH>
                <TH className="px-3">Nivel 1</TH>
                <TH className="px-3">Centro de costo</TH>
                <TH className="px-3" align="right">Importe</TH>
              </tr>
            </THead>
            <TBody>
              {visibles.map((f, idx) => {
                const isNC = f.es_nota_credito;
                const isUSD = f.moneda_iso === "USD";
                const importe = isUSD ? fmtCompact(f.monto_usd, "USD") : fmtCompact(f.monto_total_ars);
                return (
                  <TR key={idx} className={isNC ? "bg-warning-soft/40" : undefined}>
                    <TD className="px-3 py-1.5">
                      <Badge tone={isNC ? "warning" : "brand"}>{isNC ? "NC" : "FC"}</Badge>
                    </TD>
                    <TD className="px-3 py-1.5 font-mono whitespace-nowrap">{f.numero || f.documento || "—"}</TD>
                    <TD muted className="px-3 py-1.5 whitespace-nowrap num">{f.fecha ? fmtDate(f.fecha, "short") : "-"}</TD>
                    <TD truncate className="px-3 py-1.5 max-w-[120px]" title={f.linea_negocio || undefined}>{f.linea_negocio || "—"}</TD>
                    <TD truncate className="px-3 py-1.5 max-w-[120px]" title={f.dim_valor || undefined}>{f.dim_valor || "—"}</TD>
                    <TD numeric className="px-3 py-1.5 font-medium"><span className={isNC ? "text-warning-ink" : undefined}>{importe}</span></TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        </TableContainer>
      </div>
    </section>
  );
}
