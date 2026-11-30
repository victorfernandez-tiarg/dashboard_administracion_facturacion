import { fmtCompact, fmtPct } from "../../lib/format";
import { num } from "./types";

/** Barras horizontales de participación por Nivel 1 (dentro de drawers). */
export default function MixBars({
  items, color,
}: {
  items: Array<{ linea_negocio: string; ars: string }>;
  color: string;
}) {
  const total = items.reduce((s, l) => s + num(l.ars), 0);
  return (
    <div className="space-y-3">
      {items.map((l) => {
        const v = num(l.ars);
        const pct = total > 0 ? (v / total) * 100 : 0;
        return (
          <div key={l.linea_negocio}>
            <div className="flex justify-between items-baseline gap-2 text-xs mb-1">
              <span className="font-medium text-ink truncate" title={l.linea_negocio}>{l.linea_negocio}</span>
              <span className="text-muted shrink-0 num">
                {fmtCompact(v)} · <span className="text-ink-soft font-medium">{fmtPct(pct, { decimals: 0 })}</span>
              </span>
            </div>
            <div className="h-1.5 bg-surface-sunken rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.max(0, Math.min(100, pct))}%`, backgroundColor: color }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
