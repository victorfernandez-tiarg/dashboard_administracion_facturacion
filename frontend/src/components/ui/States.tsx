import clsx from "clsx";
import type { ReactNode } from "react";
import { Inbox, AlertCircle, RotateCw } from "lucide-react";
import { Button } from "./Button";

export interface EmptyStateProps {
  icon?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** Botón o link de acción. */
  action?: ReactNode;
  /** Versión compacta para listas/paneles chicos. */
  compact?: boolean;
  className?: string;
}

/** Estado vacío: sin datos / sin resultados / nada seleccionado. */
export function EmptyState({ icon, title, description, action, compact, className }: EmptyStateProps) {
  return (
    <div
      className={clsx(
        "flex flex-col items-center justify-center text-center",
        compact ? "gap-1.5 py-6 px-4" : "gap-2 py-12 px-6",
        className
      )}
    >
      <div
        className={clsx(
          "rounded-full bg-surface-sunken text-subtle flex items-center justify-center",
          compact ? "w-9 h-9 mb-0.5" : "w-12 h-12 mb-1"
        )}
      >
        {icon ?? <Inbox size={compact ? 16 : 22} />}
      </div>
      <p className={clsx("font-semibold text-ink", compact ? "text-xs" : "text-sm")}>{title}</p>
      {description && <p className={clsx("text-muted max-w-sm", compact ? "text-2xs" : "text-xs")}>{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export interface ErrorStateProps {
  title?: ReactNode;
  description?: ReactNode;
  onRetry?: () => void;
  compact?: boolean;
  className?: string;
}

/** Estado de error con reintento opcional. */
export function ErrorState({
  title = "No pudimos cargar los datos",
  description = "Revisá la conexión e intentá de nuevo.",
  onRetry,
  compact,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={clsx(
        "flex flex-col items-center justify-center text-center",
        compact ? "gap-1.5 py-6 px-4" : "gap-2 py-12 px-6",
        className
      )}
    >
      <div className={clsx("rounded-full bg-danger-soft text-danger flex items-center justify-center", compact ? "w-9 h-9" : "w-12 h-12 mb-1")}>
        <AlertCircle size={compact ? 16 : 22} />
      </div>
      <p className={clsx("font-semibold text-ink", compact ? "text-xs" : "text-sm")}>{title}</p>
      {description && <p className={clsx("text-muted max-w-sm", compact ? "text-2xs" : "text-xs")}>{description}</p>}
      {onRetry && (
        <Button size="sm" variant="secondary" leftIcon={<RotateCw size={13} />} onClick={onRetry} className="mt-2">
          Reintentar
        </Button>
      )}
    </div>
  );
}
