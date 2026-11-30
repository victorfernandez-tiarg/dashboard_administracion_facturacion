import clsx from "clsx";
import type { ReactNode } from "react";

export interface StatProps {
  label: ReactNode;
  value: ReactNode;
  sub?: ReactNode;
  /** Tono del valor. */
  tone?: "default" | "success" | "warning" | "danger" | "brand";
  className?: string;
}

const toneCls = {
  default: "text-ink",
  success: "text-success-ink",
  warning: "text-warning-ink",
  danger: "text-danger-ink",
  brand: "text-brand-700",
};

/** Mini cifra sobre fondo hundido; para resúmenes dentro de drawers o cards. */
export function Stat({ label, value, sub, tone = "default", className }: StatProps) {
  return (
    <div className={clsx("rounded-xl bg-surface border border-border/60 px-3 py-2.5 min-w-0", className)}>
      <p className="text-2xs text-muted font-medium truncate">{label}</p>
      <p className={clsx("text-sm font-bold num mt-0.5 truncate", toneCls[tone])}>{value}</p>
      {sub && <p className="text-2xs text-subtle mt-0.5 truncate">{sub}</p>}
    </div>
  );
}
