import { parseDate } from "../../lib/format";

export type Tramo = "Al día" | "1–30 días" | "31–60 días" | "61–90 días" | "+90 días";

export interface CobranzasKpis {
  deuda_total: number;
  deuda_vencida: number;
  deuda_90: number;
  pct_vencido: number;
  clientes: number;
  clientes_vencidos: number;
  comprobantes: number;
  vence_7: number;
  vence_15: number;
  vence_30: number;
  dias_promedio_mora: number;
  facturado_90d: number;
  dso: number | null;
}

export interface AgingRow {
  tramo: Tramo;
  total: number;
  clientes: number;
  comprobantes: number;
}

/** semana: -1 = vencido, -2 = sin fecha de vencimiento, 0..11 = semana desde el corte, 12 = más adelante. */
export interface ProyeccionRow {
  semana: number;
  total: number;
  comprobantes: number;
}

export interface ClienteCobranza {
  cliente: string;
  total: number;
  vencido: number;
  tramos: Record<Tramo, number>;
  vence_7: number;
  vence_15: number;
  vence_30: number;
  proximo_venc: string | null;
  dias_max: number;
  comprobantes: number;
}

export interface CobranzasResumen {
  fecha_corte: string;
  tiene_carga: boolean;
  kpis: CobranzasKpis;
  aging: AgingRow[];
  proyeccion: ProyeccionRow[];
  clientes: ClienteCobranza[];
}

export interface ComprobanteAbierto {
  documento_ref: string | null;
  centro_costo: string | null;
  fecha_emision: string | null;
  vencimiento: string | null;
  saldo: number;
  dias: number;
  dias_a_vencer: number | null;
  tramo: Tramo;
}

/** Tramo con más saldo vencido del cliente (o "Al día" si no tiene vencido). */
export function tramoDominante(c: ClienteCobranza): Tramo {
  const vencidos: Tramo[] = ["1–30 días", "31–60 días", "61–90 días", "+90 días"];
  let best: Tramo = "Al día";
  let max = 0;
  for (const t of vencidos) {
    if (c.tramos[t] > max) { max = c.tramos[t]; best = t; }
  }
  return best;
}

/** Fecha de corte + n días (Date local, sin corrimiento de zona). */
export function addDays(base: string | null | undefined, n: number): Date | null {
  const d = parseDate(base ?? null);
  if (!d) return null;
  const out = new Date(d);
  out.setDate(out.getDate() + n);
  return out;
}

export const fmtDiaMes = (d: Date | null) =>
  d ? d.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit" }) : "-";
