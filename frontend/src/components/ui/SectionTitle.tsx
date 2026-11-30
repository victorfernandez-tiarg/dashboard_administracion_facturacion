import type { ReactNode } from "react";
import clsx from "clsx";

export interface SectionTitleProps {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

/** Título de bloque dentro de una página (separa grupos de cards). */
export function SectionTitle({ title, description, actions, className }: SectionTitleProps) {
  return (
    <div className={clsx("flex items-end justify-between gap-3 mb-3", className)}>
      <div className="min-w-0">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">{title}</h2>
        {description && <p className="text-xs text-subtle mt-0.5">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}
