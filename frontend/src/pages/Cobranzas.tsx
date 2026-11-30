import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Wallet, AlertTriangle, Hourglass, Timer, Upload, FilterX } from "lucide-react";
import api from "../api";
import { useGlobalFilters } from "../hooks/useGlobalFilters";
import {
  PageHeader, SectionTitle, KpiCard, Card, ChartSkeleton, ListSkeleton, EmptyState, ErrorState, Button,
} from "../components/ui";
import { fmtCompact, fmtMoney, fmtNumber, fmtPct } from "../lib/format";
import { AgingCard } from "./cobranzas/AgingCard";
import { ProyeccionCard } from "./cobranzas/ProyeccionCard";
import { VencimientosCard } from "./cobranzas/VencimientosCard";
import { DeudoresCard } from "./cobranzas/DeudoresCard";
import { ClienteDrawer } from "./cobranzas/ClienteDrawer";
import type { CobranzasResumen, Tramo } from "./cobranzas/types";

export default function Cobranzas() {
  const { ccModo, ccSeleccionados, dvModo, dvSeleccionados, clientesModo, clientesSeleccionados, hasFilters, resetFilters } =
    useGlobalFilters();

  // Mismos filtros que Composición (cc / dv / cliente). El período no aplica: la cartera es una foto al corte.
  const params = useMemo(() => {
    const p: Record<string, string> = {};
    if (ccSeleccionados.length > 0) p[ccModo === "excluir" ? "cc_excluir" : "cc_incluir"] = ccSeleccionados.join(",");
    if (dvSeleccionados.length > 0) p[dvModo === "excluir" ? "dv_excluir" : "dv_incluir"] = dvSeleccionados.join(",");
    if (clientesSeleccionados.length > 0)
      p[clientesModo === "excluir" ? "cliente_excluir" : "cliente_incluir"] = clientesSeleccionados.join(",");
    return p;
  }, [ccModo, ccSeleccionados, dvModo, dvSeleccionados, clientesModo, clientesSeleccionados]);

  const [data, setData] = useState<CobranzasResumen | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [tramo, setTramo] = useState<Tramo | null>(null);
  const [clienteSel, setClienteSel] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const { data } = await api.get<CobranzasResumen>("/data/cobranzas-resumen", { params });
      setData(data);
    } catch (e) {
      console.error("cobranzas-resumen:", e);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => { load(); }, [load]);

  const k = data?.kpis;
  const sinCarga = !!data && !data.tiene_carga;
  const sinResultados = !!data && data.tiene_carga && (k?.comprobantes ?? 0) === 0;
  const clienteObj = useMemo(
    () => data?.clientes.find((c) => c.cliente === clienteSel) ?? null,
    [data, clienteSel]
  );
  const showContent = !!data && !sinCarga && !sinResultados;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cobranzas"
        description="Qué hay para cobrar, qué está atrasado y qué vence en las próximas semanas. Solo comprobantes con saldo a cobrar: no incluye créditos ni anticipos a favor del cliente."
        dataDate={data?.tiene_carga ? data.fecha_corte : undefined}
      />

      {error && !data ? (
        <Card><ErrorState onRetry={load} /></Card>
      ) : sinCarga ? (
        <Card>
          <EmptyState
            icon={<Upload size={22} />}
            title="Todavía no hay datos de composición de saldos"
            description="Esta pestaña se arma con el Excel de Composición de saldos. Subilo desde el panel lateral y volvé acá."
            action={<Link to="/composicion"><Button size="sm" variant="secondary">Ir a Composición</Button></Link>}
          />
        </Card>
      ) : sinResultados ? (
        <Card>
          <EmptyState
            icon={<FilterX size={22} />}
            title="No hay deuda abierta con los filtros actuales"
            description="Probá quitando algún filtro de centro de costo, dimensión o cliente."
            action={hasFilters ? <Button size="sm" variant="secondary" onClick={resetFilters}>Limpiar filtros</Button> : undefined}
          />
        </Card>
      ) : (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              label="Deuda abierta"
              value={k ? fmtCompact(k.deuda_total) : "-"}
              sub={k ? `${fmtNumber(k.clientes)} clientes · ${fmtNumber(k.comprobantes)} comprobantes` : undefined}
              icon={<Wallet size={16} />}
              hint={k ? fmtMoney(k.deuda_total) : undefined}
              loading={loading && !data}
            />
            <KpiCard
              label="Deuda vencida"
              value={k ? fmtCompact(k.deuda_vencida) : "-"}
              sub={k ? `${fmtPct(k.pct_vencido)} de la cartera · ${fmtNumber(k.clientes_vencidos)} clientes` : undefined}
              color={k && k.pct_vencido > 0 ? "red" : "green"}
              icon={<AlertTriangle size={16} />}
              hint={k ? fmtMoney(k.deuda_vencida) : undefined}
              loading={loading && !data}
            />
            <KpiCard
              label="Más de 90 días"
              value={k ? fmtCompact(k.deuda_90) : "-"}
              sub={k ? `${fmtPct(k.deuda_total > 0 ? (k.deuda_90 / k.deuda_total) * 100 : 0)} de la cartera` : undefined}
              color={k && k.deuda_90 > 0 ? "amber" : "default"}
              icon={<Hourglass size={16} />}
              hint="Deuda con más de 90 días de vencida: la de cobro más difícil."
              onClick={k && k.deuda_90 > 0 ? () => setTramo("+90 días") : undefined}
              loading={loading && !data}
            />
            <KpiCard
              label="Días de cobro (DSO aprox.)"
              value={k?.dso != null ? `${fmtNumber(k.dso)} días` : "-"}
              sub={
                k
                  ? k.dso != null
                    ? `Facturado últimos 90 días: ${fmtCompact(k.facturado_90d)}`
                    : "Sin facturación en los 90 días previos al corte"
                  : undefined
              }
              icon={<Timer size={16} />}
              hint="Deuda abierta ÷ facturación neta de los 90 días previos al corte × 90. Cuántos días de venta están pendientes de cobro. Aproximado: cruza clientes por nombre entre Facturación y Composición."
              loading={loading && !data}
            />
          </div>

          {/* Cartera */}
          <section>
            <SectionTitle
              title="Estado de la cartera"
              description="Clic en un tramo de antigüedad para filtrar la tabla de deudores."
            />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {showContent ? (
                <>
                  <AgingCard
                    aging={data!.aging}
                    total={k!.deuda_total}
                    moraPromedio={k!.dias_promedio_mora}
                    selected={tramo}
                    onSelect={setTramo}
                  />
                  <ProyeccionCard proyeccion={data!.proyeccion} fechaCorte={data!.fecha_corte} />
                </>
              ) : (
                <>
                  <Card title="Antigüedad de la cartera"><ChartSkeleton height={260} /></Card>
                  <Card title="Proyección de cobranza"><ChartSkeleton height={260} /></Card>
                </>
              )}
            </div>
          </section>

          {/* Clientes */}
          <section>
            <SectionTitle title="Clientes" description="Clic en un cliente para ver sus comprobantes abiertos." />
            <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
              <div className="xl:col-span-3 min-w-0">
                {showContent ? (
                  <DeudoresCard
                    clientes={data!.clientes}
                    tramo={tramo}
                    onClearTramo={() => setTramo(null)}
                    onOpenCliente={setClienteSel}
                  />
                ) : (
                  <Card title="Top 10 deudores"><ListSkeleton rows={8} /></Card>
                )}
              </div>
              <div className="xl:col-span-2 min-w-0">
                {showContent ? (
                  <VencimientosCard clientes={data!.clientes} fechaCorte={data!.fecha_corte} onOpenCliente={setClienteSel} />
                ) : (
                  <Card title="Próximos vencimientos"><ListSkeleton rows={6} /></Card>
                )}
              </div>
            </div>
          </section>

          {error && data && (
            <p role="alert" className="text-xs text-danger-ink">
              No se pudo actualizar con los últimos filtros. Se muestran los datos anteriores.{" "}
              <button type="button" className="underline font-medium" onClick={load}>Reintentar</button>
            </p>
          )}
        </>
      )}

      <ClienteDrawer
        cliente={clienteObj}
        params={params}
        fechaCorte={data?.fecha_corte ?? ""}
        onClose={() => setClienteSel(null)}
      />
    </div>
  );
}
