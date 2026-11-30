import type { ReactNode } from "react";
import clsx from "clsx";
import { CalendarClock, AlertTriangle } from "lucide-react";
import { fmtDate, daysSince } from "../../lib/format";

export interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  /** Botones a la derecha (export, toggles, etc.). */
  actions?: ReactNode;
  /** Fecha de corte de los datos (ISO, "YYYY-MM-DD" o Date). Muestra "Datos al dd/mm/aaaa". */
  dataDate?: string | Date | null;
  /** Texto previo a la fecha. Default "Datos al". */
  dataLabel?: string;
  /** Si los datos tienen más de N días se marca en ámbar. Default 7. 0 = no avisar. */
  staleAfterDays?: number;
  /** Contenido debajo del título (p. ej. Tabs o chips). */
  children?: ReactNode;
}

export function PageHeader({
  title, description, actions, dataDate, dataLabel = "Datos al", staleAfterDays = 7, children,
}: PageHeaderProps) {
  const age = dataDate ? daysSince(dataDate) : null;
  const stale = staleAfterDays > 0 && age != null && age > staleAfterDays;
  return (
    <header className="mb-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-ink tracking-tight">{title}</h1>
          {description && <p className="text-sm text-muted mt-1 max-w-3xl">{description}</p>}
        </div>
        {(actions || dataDate) && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {dataDate && (
              <span
                className={clsx(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium num",
                  stale ? "border-warning-line bg-warning-soft text-warning-ink" : "border-border bg-white text-muted"
                )}
                title={stale ? `Los datos tienen ${age} días de antigüedad` : undefined}
              >
                {stale ? <AlertTriangle size={12} /> : <CalendarClock size={12} />}
                {dataLabel} {fmtDate(dataDate)}
              </span>
            )}
            {actions}
          </div>
        )}
      </div>
      {children && <div className="mt-4">{children}</div>}
    </header>
  );
}
