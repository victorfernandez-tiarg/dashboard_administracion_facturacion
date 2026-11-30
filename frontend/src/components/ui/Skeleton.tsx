import clsx from "clsx";

/** Bloque gris animado. Uso: <Skeleton className="h-4 w-1/3" /> */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={clsx("animate-pulse rounded-md bg-surface-sunken", className)} />;
}

/** Varias líneas de texto. */
export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={clsx("space-y-2", className)} aria-hidden>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className={clsx("h-3", i === lines - 1 ? "w-2/3" : "w-full")} />
      ))}
    </div>
  );
}

const BAR_HEIGHTS = [45, 70, 55, 85, 60, 75, 50, 90, 65, 80, 58, 72];

/** Placeholder de card con gráfico de barras. */
export function ChartSkeleton({ height = 240, className }: { height?: number; className?: string }) {
  return (
    <div
      className={clsx("bg-white border border-border rounded-2xl shadow-card p-5", className)}
      aria-busy="true"
      aria-label="Cargando gráfico"
    >
      <Skeleton className="h-4 w-1/4 mb-2" />
      <Skeleton className="h-3 w-1/6 mb-5" />
      <div className="flex items-end gap-2" style={{ height }}>
        {BAR_HEIGHTS.map((h, i) => (
          <div key={i} className="flex-1 animate-pulse rounded-t-md bg-surface-sunken" style={{ height: `${h}%` }} />
        ))}
      </div>
    </div>
  );
}

/** Filas de lista/tabla. */
export function ListSkeleton({ rows = 6, className }: { rows?: number; className?: string }) {
  return (
    <div className={clsx("space-y-3", className)} aria-busy="true" aria-label="Cargando">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="h-3.5 flex-1" />
          <Skeleton className="h-3.5 w-20" />
        </div>
      ))}
    </div>
  );
}
