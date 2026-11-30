export interface DetalleData {
  mes: string;
  empresa: string;
  resumen: {
    facturado_ars: string;
    facturado_usd: string;
    nc_ars: string;
    pendiente: string;
    clientes_activos: string;
    cantidad_facturas: string;
  };
  top_clientes: Array<{
    cliente: string; ars: string; usd: string;
    facturas: string; pendiente: string;
  }>;
  por_linea: Array<{ linea_negocio: string; ars: string; facturas: string }>;
}

export interface ClienteData {
  cliente: string;
  resumen: Array<{
    empresa: string;
    razon_social: string;
    facturado_ars: string;
    facturado_usd: string;
    nc_ars: string;
    pendiente: string;
    cantidad_facturas: string;
  }>;
  mensual: Array<{
    mes: string;
    empresa: string;
    facturado_ars: string;
    facturado_usd: string;
    nc_ars: string;
    cantidad_facturas: string;
  }>;
  por_linea: Array<{ linea_negocio: string; ars: string; facturas: string }>;
  facturas: Array<{
    documento: string;
    numero: string;
    fecha: string;
    linea_negocio: string;
    condicion_pago: string;
    empresa: string;
    monto_total_ars: string;
    monto_usd: string;
    importe_pendiente: string;
    es_nota_credito: boolean;
    moneda_iso: string;
    dim_valor: string;
  }>;
}

/** Punto mensual agregado por empresa (lo que dibuja cada gráfico de empresa). */
export interface MensualPoint {
  mes: string;
  facturado_ars: number;
  facturado_usd: number;
  nc_ars: number;
  cantidad_facturas: number;
}

export interface BarActiva {
  mes: string;
  empresa: string;
}

export const EMPRESAS = ["TIARG S.A.", "TIARG LLC"];

/** Normaliza empresa de BD a una de las dos empresas conocidas. */
export const normalizaEmpresa = (emp: string): string => {
  if (emp.toUpperCase().includes("LLC")) return "TIARG LLC";
  return "TIARG S.A.";
};

export const esInternacional = (empresa: string) => empresa.toLowerCase().includes("llc");

export const num = (v: string | number | null | undefined): number => {
  if (v === null || v === undefined || v === "") return 0;
  const n = typeof v === "number" ? v : parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};
