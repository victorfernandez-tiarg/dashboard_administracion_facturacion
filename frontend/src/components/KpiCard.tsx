import clsx from "clsx";
import type { ReactNode } from "react";
import { ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";
import { fmtPct } from "../lib/format";

export interface KpiCardProps {
  label: string;
  value: string;
  sub?: string;
  /** Acento semántico (compatibilidad): default | green | red | amber. */
  color?: "default" | "green" | "red" | "amber";
  icon?: ReactNode;
  /**
   * Variación vs. período anterior. Número = porcentaje (12.3 → "+12,3 %"),
   * o un objeto con texto propio. `goodWhen` define si subir es bueno ("up", default) o malo ("down", p. ej. deuda).
   */
  delta?: number | { value: number; label?: string; goodWhen?: "up" | "down" } | null;
  /** Texto que acompaña al delta, p. ej. "vs. mes anterior". */
  deltaLabel?: string;
  /** Fuerza la dirección de la flecha si no hay delta numérico. */
  trend?: "up" | "down" | "flat";
  loading?: boolean;
  /** Tooltip explicativo del indicador. */
  hint?: string;
  onClick?: () => void;
  className?: string;
}

const accent = {
  default: { bar: "bg-transparent", icon: "bg-brand-50 text-brand-600" },
  green: { bar: "bg-success", icon: "bg-success-soft text-success" },
  red: { bar: "bg-danger", icon: "bg-danger-soft text-danger" },
  amber: { bar: "bg-warning", icon: "bg-warning-soft text-warning" },
};

export default function KpiCard({
  label, value, sub, color = "default", icon, delta, deltaLabel, trend, loading, hint, onClick, className,
}: KpiCardProps) {
  const d = delta == null ? null : typeof delta === "number" ? { value: delta } : delta;
  const dir: "up" | "down" | "flat" | null = d
    ? d.value > 0.05 ? "up" : d.value < -0.05 ? "down" : "flat"
    : trend ?? null;
  const goodWhen = (d && "goodWhen" in d && d.goodWhen) || "up";
  const deltaTone =
    dir === "flat" || dir == null ? "text-muted bg-surface-sunken"
    : (dir === goodWhen) ? "text-success-ink bg-success-soft"
    : "text-danger-ink bg-danger-soft";
  const DirIcon = dir === "up" ? ArrowUpRight : dir === "down" ? ArrowDownRight : Minus;
  const Tag = onClick ? "button" : "div";

  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      title={hint}
      className={clsx(
        "relative overflow-hidden text-left w-full bg-white rounded-2xl border border-border shadow-card p-4 sm:p-5 min-w-0",
        onClick && "transition-shadow hover:shadow-card-hover cursor-pointer",
        className
      )}
    >
      <span aria-hidden className={clsx("absolute inset-x-0 top-0 h-0.5", accent[color].bar)} />
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium text-muted leading-5">{label}</p>
        {icon && (
          <span className={clsx("w-8 h-8 -mt-1 -mr-1 rounded-lg flex items-center justify-center shrink-0", accent[color].icon)}>
            {icon}
          </span>
        )}
      </div>
      {loading ? (
        <div aria-busy="true" aria-label="Cargando">
          <div className="h-7 w-2/3 mt-2 rounded-md bg-surface-sunken animate-pulse" />
          <div className="h-3 w-1/2 mt-2 rounded bg-surface-sunken animate-pulse" />
        </div>
      ) : (
        <>
          <p className="text-2xl font-bold text-ink mt-1.5 tracking-tight num truncate" title={value}>{value}</p>
          {(dir || sub) && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1.5">
              {dir && (
                <span className={clsx("inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-2xs font-semibold num", deltaTone)}>
                  <DirIcon size={12} aria-hidden />
                  {d ? (d.label ?? fmtPct(d.value, { signed: true })) : dir === "up" ? "Sube" : dir === "down" ? "Baja" : "Estable"}
                </span>
              )}
              {dir && deltaLabel && <span className="text-2xs text-subtle">{deltaLabel}</span>}
              {sub && <p className="text-xs text-muted">{sub}</p>}
            </div>
          )}
        </>
      )}
    </Tag>
  );
}
