/**
 * Formatters compartidos (es-AR). Reemplazan los fmt/fmtShort/fmtUSD duplicados en las páginas.
 * Mantienen el mismo aspecto que los locales: "$ 1.234.567" y "USD 1,234" (USD con separador en-US,
 * igual que hoy en Facturación/Clientes).
 */

export type Currency = "ARS" | "USD";

const toNum = (v: number | string | null | undefined): number => {
  if (v === null || v === undefined || v === "") return 0;
  const n = typeof v === "number" ? v : parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};

const nfARS0 = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });
const nfUSD0 = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** Formato numérico es-AR sin moneda. fmtNumber(1234.5) → "1.235"; fmtNumber(1234.5, 2) → "1.234,50" */
export function fmtNumber(v: number | string | null | undefined, decimals = 0): string {
  return toNum(v).toLocaleString("es-AR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

/**
 * Importe completo. fmtMoney(1500000) → "$ 1.500.000"; fmtMoney(-2500, "USD") → "-USD 2,500".
 * opts.abs: muestra valor absoluto (útil para saldos coloreados). opts.dashZero: 0 → "-".
 */
export function fmtMoney(
  v: number | string | null | undefined,
  currency: Currency = "ARS",
  opts: { abs?: boolean; dashZero?: boolean } = {}
): string {
  let n = toNum(v);
  if (opts.dashZero && n === 0) return "-";
  if (opts.abs) n = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  const a = Math.abs(n);
  return currency === "USD" ? `${sign}USD ${nfUSD0.format(a)}` : `${sign}$ ${nfARS0.format(a)}`;
}

/**
 * Importe abreviado (también negativos). fmtCompact(1_250_000) → "$1,3M"; fmtCompact(-45_000) → "-$45K";
 * fmtCompact(2_100_000_000) → "$2,10B"; fmtCompact(980_000, "USD") → "USD 980K".
 * currency: null → sin símbolo ("1,3M").
 */
export function fmtCompact(v: number | string | null | undefined, currency: Currency | null = "ARS"): string {
  const n = toNum(v);
  const a = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  const prefix = currency === "USD" ? "USD " : currency === "ARS" ? "$" : "";
  const dec = (x: number, d: number) => x.toLocaleString("es-AR", { minimumFractionDigits: d, maximumFractionDigits: d });
  let body: string;
  if (a >= 1e9) body = `${dec(a / 1e9, 2)}B`;
  else if (a >= 1e6) body = `${dec(a / 1e6, 1)}M`;
  else if (a >= 1e3) body = `${dec(a / 1e3, 0)}K`;
  else body = dec(a, 0);
  return `${sign}${prefix}${body}`;
}

/**
 * Porcentaje. fmtPct(12.345) → "12,3 %" (por defecto el valor ya viene en 0–100).
 * fmtPct(0.1234, { ratio: true }) → "12,3 %". signed: agrega "+" a positivos (para deltas).
 */
export function fmtPct(
  v: number | string | null | undefined,
  opts: { decimals?: number; ratio?: boolean; signed?: boolean } = {}
): string {
  const { decimals = 1, ratio = false, signed = false } = opts;
  let n = toNum(v);
  if (ratio) n *= 100;
  const s = n.toLocaleString("es-AR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return `${signed && n > 0 ? "+" : ""}${s} %`;
}

/** Parsea "YYYY-MM-DD" (o ISO) sin corrimiento de zona horaria. */
export function parseDate(s: string | Date | null | undefined): Date | null {
  if (!s) return null;
  if (s instanceof Date) return isNaN(s.getTime()) ? null : s;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  const d = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

/**
 * Fecha es-AR. fmtDate("2026-03-05") → "05/03/2026"; style "short" → "05/03/26"; "long" → "5 mar 2026".
 * Si no se puede parsear devuelve el string original (o "-" si es vacío).
 */
export function fmtDate(s: string | Date | null | undefined, style: "default" | "short" | "long" = "default"): string {
  if (!s) return "-";
  const d = parseDate(s);
  if (!d) return typeof s === "string" ? s : "-";
  if (style === "short") return d.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "2-digit" });
  if (style === "long") return d.toLocaleDateString("es-AR", { day: "numeric", month: "short", year: "numeric" }).replace(".", "");
  return d.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

/** Fecha y hora relativa legible: "Hoy 14:30", "Ayer 09:10", "05/03 18:00". */
export function fmtRelativeDateTime(s: string | Date | null | undefined): string | null {
  if (!s) return null;
  const d = s instanceof Date ? s : new Date(s);
  if (isNaN(d.getTime())) return null;
  const hoy = new Date();
  const ayer = new Date(hoy);
  ayer.setDate(hoy.getDate() - 1);
  const hora = d.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });
  if (d.toDateString() === hoy.toDateString()) return `Hoy ${hora}`;
  if (d.toDateString() === ayer.toDateString()) return `Ayer ${hora}`;
  return `${d.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit" })} ${hora}`;
}

/** Días transcurridos desde una fecha (entero, >= 0). */
export function daysSince(s: string | Date | null | undefined): number | null {
  const d = s instanceof Date ? s : s ? new Date(s) : null;
  if (!d || isNaN(d.getTime())) return null;
  return Math.max(0, Math.floor((Date.now() - d.getTime()) / 86_400_000));
}

const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

/** "2026-03" → "Mar 26" (igual que monthLabel de Facturación). long: "Marzo 2026". */
export function fmtMonth(mes: string, long = false): string {
  const [y, m] = mes.split("-");
  const i = parseInt(m, 10) - 1;
  if (!y || isNaN(i) || i < 0 || i > 11) return mes;
  if (long) {
    const d = new Date(+y, i, 1).toLocaleDateString("es-AR", { month: "long", year: "numeric" });
    return d.charAt(0).toUpperCase() + d.slice(1);
  }
  return `${MESES[i]} ${y.slice(2)}`;
}
