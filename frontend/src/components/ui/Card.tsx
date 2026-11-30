import clsx from "clsx";
import type { ReactNode, HTMLAttributes } from "react";

export interface CardProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  /** Título del header (opcional). Si no hay title/subtitle/actions no se dibuja header. */
  title?: ReactNode;
  subtitle?: ReactNode;
  /** Botones/controles a la derecha del header. */
  actions?: ReactNode;
  /** Ícono a la izquierda del título. */
  icon?: ReactNode;
  /** Padding del cuerpo: none (tablas a sangre; el header lleva borde inferior), sm, md (default). */
  padding?: "none" | "sm" | "md";
  /** Clases extra para el cuerpo. */
  bodyClassName?: string;
  /** Pie opcional (con borde superior). */
  footer?: ReactNode;
  /** Agrega hover/cursor (cards clickeables). */
  interactive?: boolean;
}

const pad = { none: "", sm: "p-4", md: "p-5" };

export function Card({
  title, subtitle, actions, icon, padding = "md", bodyClassName, footer, interactive,
  className, children, ...rest
}: CardProps) {
  const hasHeader = title != null || subtitle != null || actions != null;
  return (
    <div
      className={clsx(
        "bg-white border border-border rounded-2xl shadow-card min-w-0",
        interactive && "transition-shadow hover:shadow-card-hover cursor-pointer",
        className
      )}
      {...rest}
    >
      {hasHeader && (
        <div
          className={clsx(
            "flex items-start justify-between gap-3",
            padding === "none" ? "px-5 pt-4 pb-3 border-b border-border" : padding === "sm" ? "px-4 pt-4" : "px-5 pt-4"
          )}
        >
          <div className="flex items-start gap-2.5 min-w-0">
            {icon && <span className="mt-0.5 text-muted shrink-0">{icon}</span>}
            <div className="min-w-0">
              {title != null && <h2 className="text-sm font-semibold text-ink leading-5">{title}</h2>}
              {subtitle != null && <p className="text-xs text-muted mt-0.5">{subtitle}</p>}
            </div>
          </div>
          {actions && <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">{actions}</div>}
        </div>
      )}
      <div className={clsx(pad[padding], hasHeader && padding !== "none" && "pt-3", bodyClassName)}>{children}</div>
      {footer && <div className="px-5 py-3 border-t border-border text-xs text-muted">{footer}</div>}
    </div>
  );
}
