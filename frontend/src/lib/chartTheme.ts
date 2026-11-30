/**
 * Tema compartido para Recharts.
 * Paleta categórica validada (dataviz validate_palette, modo claro sobre #fff):
 * CVD ΔE adyacente >= 11.8, visión normal >= 20.5. Varios tonos quedan < 3:1 contra blanco,
 * así que los gráficos deben llevar leyenda / etiquetas visibles o tabla (regla de alivio).
 * Regla: asignar en orden fijo y por entidad (no por ranking). Más de 8 series → agrupar en "Otros".
 */
import type { CSSProperties } from "react";

export const CHART_PALETTE = [
  "#6366f1", // índigo (marca)
  "#f47230", // naranja
  "#00b894", // aqua
  "#f2a600", // amarillo
  "#ee7fac", // magenta
  "#008a17", // verde
  "#257de0", // azul
  "#ec4647", // rojo
] as const;

/** Color para "Otros" / resto agrupado. */
export const OTHER_COLOR = "#94a3b8";

/** Color estable por índice (sin ciclar más allá de 8: el resto va a OTHER_COLOR). */
export function seriesColor(i: number): string {
  return i >= 0 && i < CHART_PALETTE.length ? CHART_PALETTE[i] : OTHER_COLOR;
}

/**
 * Mapa estable entidad → color. Pasá la lista COMPLETA de entidades ordenada de forma estable
 * (p. ej. alfabética o por total del período sin filtrar) para que un filtro no repinte las series.
 */
export function buildColorMap(keys: string[]): Record<string, string> {
  const m: Record<string, string> = {};
  keys.forEach((k, i) => { m[k] = seriesColor(i); });
  return m;
}

/** Colores por empresa (se mantienen los actuales). */
export const EMPRESA_COLORS: Record<string, string> = {
  "TIARG S.A.": "#6366f1",
  "TIARG LLC": "#00b894",
};
export const empresaColor = (empresa: string | null | undefined): string =>
  (empresa && EMPRESA_COLORS[empresa]) || "#6366f1";

/** Tramos de antigüedad (mismas etiquetas que usa Composición). */
export const AGING_BUCKETS = ["Al día", "1–30 días", "31–60 días", "61–90 días", "+90 días"] as const;
export type AgingBucket = (typeof AGING_BUCKETS)[number];

/** Relleno para barras/puntos: verde + rampa cálida ordinal (claro → oscuro = más mora). Validado CVD. */
export const AGING_COLORS: Record<string, string> = {
  "Al día": "#10b981",
  "1–30 días": "#fcd34d",
  "31–60 días": "#fb923c",
  "61–90 días": "#e11d48",
  "+90 días": "#881337",
};
/** Tinta legible (>= 4.5:1 sobre blanco) para texto del tramo. Nunca usar AGING_COLORS como color de texto. */
export const AGING_TEXT: Record<string, string> = {
  "Al día": "#047857",
  "1–30 días": "#a16207",
  "31–60 días": "#c2410c",
  "61–90 días": "#be123c",
  "+90 días": "#881337",
};
/** Fondo suave para chips/badges del tramo. */
export const AGING_SOFT: Record<string, string> = {
  "Al día": "#ecfdf5",
  "1–30 días": "#fefce8",
  "31–60 días": "#fff7ed",
  "61–90 días": "#fff1f2",
  "+90 días": "#ffe4e6",
};

/** Estilos base para ejes/grilla/tooltip. Uso: <XAxis {...axisProps} dataKey="mes" /> */
export const chartColors = {
  grid: "#eef2f7",
  axis: "#94a3b8",
  axisLine: "#e2e8f0",
  cursor: "rgba(99, 102, 241, 0.06)",
  text: "#0f172a",
  muted: "#64748b",
  surface: "#ffffff",
};

export const axisTick = { fontSize: 11, fill: chartColors.axis } as const;

export const axisProps = {
  tick: axisTick,
  axisLine: false,
  tickLine: false,
  tickMargin: 8,
} as const;

export const gridProps = {
  strokeDasharray: "0",
  stroke: chartColors.grid,
  vertical: false,
} as const;

export const tooltipStyle: CSSProperties = {
  background: "#ffffff",
  border: "1px solid #e2e8f0",
  borderRadius: 10,
  boxShadow: "0 12px 32px -8px rgb(15 23 42 / 0.18)",
  padding: "8px 12px",
  fontSize: 12,
  color: "#0f172a",
};

/** Uso: <Tooltip {...tooltipProps} formatter={...} /> */
export const tooltipProps = {
  contentStyle: tooltipStyle,
  labelStyle: { fontWeight: 600, color: "#0f172a", marginBottom: 4 },
  itemStyle: { color: "#334155", padding: 0 },
  cursor: { fill: chartColors.cursor },
} as const;

export const legendProps = {
  iconType: "circle" as const,
  iconSize: 8,
  wrapperStyle: { fontSize: 12, color: "#334155", paddingTop: 8 },
};

/** Barras: esquinas superiores redondeadas 4px y ancho máximo. Uso: <Bar {...barProps} dataKey=... fill=... /> */
export const barProps = {
  radius: [4, 4, 0, 0] as [number, number, number, number],
  maxBarSize: 44,
};
/** Para barras horizontales (layout="vertical"). */
export const barPropsHorizontal = {
  radius: [0, 4, 4, 0] as [number, number, number, number],
  maxBarSize: 22,
};
/** Líneas: 2px, puntos sólo al hover. */
export const lineProps = {
  strokeWidth: 2,
  dot: false,
  activeDot: { r: 4, strokeWidth: 2, stroke: "#ffffff" },
  type: "monotone" as const,
};
