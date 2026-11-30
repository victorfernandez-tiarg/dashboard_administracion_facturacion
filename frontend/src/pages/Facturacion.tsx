import { useEffect, useMemo, useState } from "react";
import { Banknote, DollarSign, FileText, Receipt, UserRound, X, PanelRightOpen, RotateCw, AlertTriangle } from "lucide-react";
import toast from "react-hot-toast";
import api from "../api";
import { useRegisterUploader } from "../hooks/useUploadSlot";
import { useGlobalFilters } from "../hooks/useGlobalFilters";
import {
  PageHeader, SectionTitle, KpiCard, ChartSkeleton, Card, ListSkeleton, EmptyState, ErrorState, Button,
} from "../components/ui";
import { fmtCompact, fmtMonth, fmtNumber, fmtPct } from "../lib/format";
import EmpresaChart from "./facturacion/EmpresaChart";
import MixNivel1Card from "./facturacion/MixNivel1Card";
import TopClientesCard from "./facturacion/TopClientesCard";
import DetalleMesDrawer from "./facturacion/DetalleMesDrawer";
import ClienteDrawer from "./facturacion/ClienteDrawer";
import {
  EMPRESAS, normalizaEmpresa,
  type BarActiva, type ClienteData, type DetalleData, type MensualPoint,
} from "./facturacion/types";

export default function Facturacion() {
  const {
    filtroDesde, filtroHasta,
    ccModo, ccSeleccionados,
    dvModo, dvSeleccionados,
    buildParams, reloadOptions,
  } = useGlobalFilters();

  const [mensual, setMensual] = useState<any[]>([]);
  const [porCliente, setPorCliente] = useState<any[]>([]);
  const [mixCC, setMixCC] = useState<any[]>([]);
  const [mixCCLoading, setMixCCLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [detalle, setDetalle] = useState<DetalleData | null>(null);
  const [detalleLoading, setDetalleLoading] = useState(false);
  const [barActiva, setBarActiva] = useState<BarActiva | null>(null);
  const [clienteActivo, setClienteActivo] = useState<string | null>(null);
  const [clienteData, setClienteData] = useState<ClienteData | null>(null);
  const [clienteLoading, setClienteLoading] = useState(false);
  const [panelTipo, setPanelTipo] = useState<"mes" | "cliente" | null>(null);
  const [ultimaCarga, setUltimaCarga] = useState<string | null>(null);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { fetchData(); }, [filtroDesde, filtroHasta, ccModo, ccSeleccionados.join(","), dvModo, dvSeleccionados.join(",")]);

  // Fecha de la última carga del Excel (solo informativa; si falla no se muestra).
  const fetchMeta = () => {
    api.get("/data/meta")
      .then((r) => {
        // El valor guardado es { filas, timestamp } (objeto o string JSON según el driver).
        const v = r.data?.facturas_ultima_actualizacion;
        try {
          const o = typeof v === "string" ? JSON.parse(v) : v;
          setUltimaCarga(typeof o?.timestamp === "string" ? o.timestamp : null);
        } catch {
          setUltimaCarga(null);
        }
      })
      .catch(() => {});
  };
  useEffect(() => { fetchMeta(); }, []);

  const fetchData = async () => {
    setLoading(true);
    setMixCCLoading(true);
    setLoadError(false);
    const params = buildParams();
    try {
      const [m, c, mx] = await Promise.all([
        api.get("/data/facturacion-mensual", { params }),
        api.get("/data/facturacion-por-cliente", { params }),
        api.get("/data/facturacion-mix-cc", { params }),
      ]);
      setMensual(m.data);
      setPorCliente(c.data);
      setMixCC(mx.data);
    } catch {
      setLoadError(true);
      toast.error("Error al cargar datos");
    } finally {
      setLoading(false);
      setMixCCLoading(false);
    }
  };

  // Centros de costo y dim valores se cargan en el contexto global

  const handleUpload = async (file: File) => {
    setUploading(true);
    const form = new FormData();
    form.append("file", file);
    try {
      const { data } = await api.post("/etl/upload/facturacion", form);
      toast.success(`✓ ${data.filas} filas procesadas`);
      reloadOptions();
      fetchData();
      fetchMeta();
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Error al procesar archivo");
    } finally {
      setUploading(false);
    }
  };

  useRegisterUploader(handleUpload, "datos_facturacion.xlsx", uploading);

  const loadDetalle = async (mes: string, empresa: string) => {
    setBarActiva({ mes, empresa });
    setDetalleLoading(true);
    setDetalle(null);
    setPanelTipo("mes");
    try {
      const params: Record<string, string> = { mes, empresa };
      if (ccSeleccionados.length > 0) {
        params[ccModo === "excluir" ? "cc_excluir" : "cc_incluir"] = ccSeleccionados.join(",");
      }
      if (dvSeleccionados.length > 0) {
        params[dvModo === "excluir" ? "dv_excluir" : "dv_incluir"] = dvSeleccionados.join(",");
      }
      if (clienteActivo) params.cliente = clienteActivo;
      const { data } = await api.get("/data/facturacion-detalle-mes", { params });
      setDetalle({ mes, empresa, ...data });
    } catch {
      toast.error("Error al cargar detalle");
    } finally {
      setDetalleLoading(false);
    }
  };

  const handleBarClick = (chartData: any, empresa: string) => {
    if (!chartData?.activeLabel) return;
    loadDetalle(chartData.activeLabel as string, empresa);
  };

  const closePanel = () => setPanelTipo(null);

  const clearClienteActivo = () => {
    setClienteActivo(null);
    setClienteData(null);
    setClienteLoading(false);
    setPanelTipo(null);
    setBarActiva(null);
  };

  const loadCliente = async (cliente: string) => {
    setClienteActivo(cliente);
    setClienteData(null);
    setClienteLoading(true);
    setPanelTipo("cliente");
    setBarActiva(null);
    setDetalle(null);
    try {
      const params: Record<string, string> = { cliente };
      if (filtroDesde) params.fecha_desde = filtroDesde;
      if (filtroHasta) params.fecha_hasta = filtroHasta;
      if (ccSeleccionados.length > 0) {
        params[ccModo === "excluir" ? "cc_excluir" : "cc_incluir"] = ccSeleccionados.join(",");
      }
      if (dvSeleccionados.length > 0) {
        params[dvModo === "excluir" ? "dv_excluir" : "dv_incluir"] = dvSeleccionados.join(",");
      }
      const { data } = await api.get("/data/facturacion-cliente", { params });
      setClienteData({ cliente, ...data });
    } catch {
      toast.error("Error al cargar detalle de cliente");
    } finally {
      setClienteLoading(false);
    }
  };

  const handleClienteClick = (cliente: string) => {
    if (clienteActivo === cliente && panelTipo === "cliente") {
      setPanelTipo(null);
      return;
    }
    loadCliente(cliente);
  };

  const verFichaActiva = () => {
    if (!clienteActivo) return;
    if (clienteData && clienteData.cliente === clienteActivo) setPanelTipo("cliente");
    else loadCliente(clienteActivo);
  };

  // ── Datos de gráficos por empresa ─────────────────────────────────────────
  const activeMensual: any[] = clienteActivo && clienteData ? clienteData.mensual : mensual;
  const meses = useMemo(() => Array.from(new Set(mensual.map((r) => r.mes as string))).sort(), [mensual]);

  const chartsPorEmpresa = useMemo(() => {
    const out: Record<string, MensualPoint[]> = {};
    EMPRESAS.forEach((empresa) => {
      out[empresa] = meses.map((mes) => {
        // Agrupa todas las filas del mes cuya empresa normalizada coincida
        const rows = activeMensual.filter((r) => r.mes === mes && normalizaEmpresa(r.empresa) === empresa);
        return {
          mes,
          facturado_ars: rows.reduce((s, r) => s + parseFloat(r.facturado_ars || "0"), 0),
          facturado_usd: rows.reduce((s, r) => s + parseFloat(r.facturado_usd || "0"), 0),
          nc_ars: rows.reduce((s, r) => s + parseFloat(r.nc_ars || "0"), 0),
          cantidad_facturas: rows.reduce((s, r) => s + parseInt(r.cantidad_facturas || "0"), 0),
        };
      });
    });
    return out;
  }, [activeMensual, meses]);

  // ── KPIs (derivados de los mismos datos que dibujan los gráficos) ─────────
  const kpis = useMemo(() => {
    const sa = chartsPorEmpresa["TIARG S.A."] ?? [];
    const llc = chartsPorEmpresa["TIARG LLC"] ?? [];
    const totalSA = sa.reduce((s, r) => s + r.facturado_ars, 0);
    const totalLLC = llc.reduce((s, r) => s + r.facturado_usd, 0);
    const mejor = (serie: MensualPoint[], usd: boolean) =>
      serie.reduce<MensualPoint | null>((best, r) => {
        const v = usd ? r.facturado_usd : r.facturado_ars;
        if (v <= 0) return best;
        if (!best) return r;
        return v > (usd ? best.facturado_usd : best.facturado_ars) ? r : best;
      }, null);
    const all = [...sa, ...llc];
    const nc = all.reduce((s, r) => s + r.nc_ars, 0);
    const factArsTotal = all.reduce((s, r) => s + r.facturado_ars, 0);
    const facturas = all.reduce((s, r) => s + r.cantidad_facturas, 0);
    return {
      totalSA, totalLLC, nc, facturas,
      ncPct: factArsTotal > 0 ? (nc / factArsTotal) * 100 : null,
      mejorSA: mejor(sa, false),
      mejorLLC: mejor(llc, true),
    };
  }, [chartsPorEmpresa]);

  const sinDatos = !loading && !loadError && mensual.length === 0;
  const errorSinDatos = !loading && loadError && mensual.length === 0;
  const kpiLoading = loading || (!!clienteActivo && clienteLoading);

  const clientesSub = clienteActivo
    ? "del cliente seleccionado"
    : porCliente.length >= 50
    ? "50 o más clientes"
    : `${fmtNumber(porCliente.length)} ${porCliente.length === 1 ? "cliente" : "clientes"}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Facturación"
        description="Evolución de ventas por empresa. Hacé clic en una barra para ver el detalle del mes o en un cliente para abrir su ficha."
        dataDate={ultimaCarga}
        dataLabel="Actualizado el"
      />

      {errorSinDatos ? (
        <Card>
          <ErrorState onRetry={fetchData} />
        </Card>
      ) : sinDatos ? (
        <Card>
          <EmptyState
            icon={<FileText size={22} />}
            title="Sin datos de facturación"
            description="No hay facturas para el período y los filtros elegidos. Probá ampliar el período o subí el Excel de Facturación desde el panel lateral."
          />
        </Card>
      ) : (
        <>
          {loadError && !loading && (
            <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-danger-line bg-danger-soft px-4 py-2.5 text-xs text-danger-ink">
              <AlertTriangle size={14} className="shrink-0" />
              <span className="flex-1 min-w-0">No pudimos actualizar los datos. Estás viendo la última información cargada.</span>
              <Button size="xs" variant="secondary" leftIcon={<RotateCw size={12} />} onClick={fetchData}>Reintentar</Button>
            </div>
          )}

          {/* Cliente activo: los gráficos muestran solo su evolución */}
          {clienteActivo && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-brand-100 bg-brand-50 px-3 py-2 animate-fade-in">
              <span className="w-7 h-7 rounded-lg bg-white text-brand-600 flex items-center justify-center shrink-0 border border-brand-100">
                <UserRound size={14} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-2xs uppercase tracking-wider font-semibold text-brand-600">Viendo un cliente</p>
                <p className="text-sm font-semibold text-ink truncate" title={clienteActivo}>{clienteActivo}</p>
              </div>
              <div className="flex items-center gap-2">
                <Button size="xs" variant="secondary" leftIcon={<PanelRightOpen size={13} />} onClick={verFichaActiva}>
                  Ver ficha
                </Button>
                <Button size="xs" variant="ghost" leftIcon={<X size={13} />} onClick={clearClienteActivo}>
                  Quitar filtro
                </Button>
              </div>
            </div>
          )}

          {/* KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              label="Facturado TIARG S.A."
              value={fmtCompact(kpis.totalSA)}
              sub={kpis.mejorSA ? `Mejor mes: ${fmtMonth(kpis.mejorSA.mes)}` : "En pesos (ARS)"}
              icon={<Banknote size={16} />}
              hint="Suma del facturado en ARS de TIARG S.A. en el período filtrado"
              loading={kpiLoading}
            />
            <KpiCard
              label="Facturado TIARG LLC"
              value={fmtCompact(kpis.totalLLC, "USD")}
              sub={kpis.mejorLLC ? `Mejor mes: ${fmtMonth(kpis.mejorLLC.mes)}` : "En dólares (USD)"}
              icon={<DollarSign size={16} />}
              hint="Suma del facturado en USD de TIARG LLC en el período filtrado"
              loading={kpiLoading}
            />
            <KpiCard
              label="Notas de crédito"
              value={fmtCompact(kpis.nc)}
              sub={kpis.ncPct != null && kpis.nc > 0 ? `${fmtPct(kpis.ncPct)} del facturado en ARS` : "Sin notas de crédito"}
              color={kpis.nc > 0 ? "amber" : "default"}
              icon={<Receipt size={16} />}
              hint="Notas de crédito en ARS (ambas empresas) en el período filtrado"
              loading={kpiLoading}
            />
            <KpiCard
              label="Facturas emitidas"
              value={fmtNumber(kpis.facturas)}
              sub={clientesSub}
              icon={<FileText size={16} />}
              loading={kpiLoading}
            />
          </div>

          {/* Gráficos por empresa */}
          <section>
            <SectionTitle
              title="Evolución mensual"
              description={clienteActivo ? `Facturación de ${clienteActivo}` : "Facturación por empresa en su moneda"}
            />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {loading
                ? EMPRESAS.map((e) => <ChartSkeleton key={e} height={240} />)
                : EMPRESAS.map((empresa) => (
                    <EmpresaChart
                      key={empresa}
                      empresa={empresa}
                      data={chartsPorEmpresa[empresa]}
                      barActiva={barActiva}
                      onBarClick={(d) => handleBarClick(d, empresa)}
                    />
                  ))}
            </div>
          </section>

          {/* Composición + clientes */}
          <section>
            <SectionTitle title="Composición y clientes" />
            <div className="space-y-4">
              {mixCCLoading ? (
                <ChartSkeleton height={240} />
              ) : (
                <MixNivel1Card mixCC={mixCC} />
              )}

              {loading ? (
                <Card title="Top clientes">
                  <ListSkeleton rows={8} />
                </Card>
              ) : porCliente.length > 0 ? (
                <TopClientesCard rows={porCliente} clienteActivo={clienteActivo} onClienteClick={handleClienteClick} />
              ) : (
                <Card title="Top clientes">
                  <EmptyState compact title="Sin clientes" description="No hay clientes con facturación para los filtros elegidos." />
                </Card>
              )}
            </div>
          </section>
        </>
      )}

      <DetalleMesDrawer
        open={panelTipo === "mes"}
        onClose={closePanel}
        detalle={detalle}
        loading={detalleLoading}
        barActiva={barActiva}
        clienteActivo={clienteActivo}
        onRetry={() => barActiva && loadDetalle(barActiva.mes, barActiva.empresa)}
      />

      <ClienteDrawer
        open={panelTipo === "cliente"}
        onClose={closePanel}
        cliente={clienteActivo}
        data={clienteData}
        loading={clienteLoading}
        onRetry={() => clienteActivo && loadCliente(clienteActivo)}
      />
    </div>
  );
}
