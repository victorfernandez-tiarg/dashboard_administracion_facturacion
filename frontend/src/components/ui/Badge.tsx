import clsx from "clsx";
import type { ReactNode } from "react";

export type BadgeTone = "neutral" | "brand" | "success" | "warning" | "danger" | "info";

export interface BadgeProps {
  tone?: BadgeTone;
  size?: "sm" | "md";
  /** Punto de color a la izquierda (color del tono). */
  dot?: boolean;
  /** Color de entidad (hex: empresa, tramo de aging). Se usa sólo en el punto; el texto queda en tinta. */
  color?: string;
  icon?: ReactNode;
  className?: string;
  title?: string;
  children: ReactNode;
}

const tones: Record<BadgeTone, string> = {
  neutral: "bg-surface-sunken text-ink-soft border-border",
  brand: "bg-brand-50 text-brand-700 border-brand-100",
  success: "bg-success-soft text-success-ink border-success-line",
  warning: "bg-warning-soft text-warning-ink border-warning-line",
  danger: "bg-danger-soft text-danger-ink border-danger-line",
  info: "bg-info-soft text-info-ink border-info-line",
};
const dots: Record<BadgeTone, string> = {
  neutral: "bg-subtle",
  brand: "bg-brand",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  info: "bg-info",
};

export function Badge({ tone = "neutral", size = "sm", dot, color, icon, className, title, children }: BadgeProps) {
  return (
    <span
      title={title}
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap",
        size === "sm" ? "px-2 py-0.5 text-2xs" : "px-2.5 py-1 text-xs",
        color ? "bg-white text-ink-soft border-border" : tones[tone],
        className
      )}
    >
      {(dot || color) && (
        <span
          className={clsx("w-1.5 h-1.5 rounded-full shrink-0", !color && dots[tone])}
          style={color ? { background: color } : undefined}
        />
      )}
      {icon}
      {children}
    </span>
  );
}
