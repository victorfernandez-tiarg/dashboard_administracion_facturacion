import clsx from "clsx";
import { X } from "lucide-react";
import { Card, Button } from "../../components/ui";
import { AGING_BUCKETS, AGING_COLORS } from "../../lib/chartTheme";
import { fmtCompact, fmtMoney, fmtNumber, fmtPct } from "../../lib/format";
import { AgingChip } from "./AgingChip";
import type { AgingRow, Tramo } from "./types";

interface Props {
  aging: AgingRow[];
  total: number;
  moraPromedio: number;
  selected: Tramo | null;
  onSelect: (t: Tramo | null) => void;
}

/** Antigüedad de toda la cartera: barra apilada + filas por tramo (clic = filtra la tabla de deudores). */
export function AgingCard({ aging, total, moraPromedio, selected, onSelect }: Props) {
  const rows = AGING_BUCKETS.map((t) => {
    const r = aging.find((a) => a.tramo === t);
    return { tramo: t as Tramo, total: r?.total ?? 0, clientes: r?.clientes ?? 0, comprobantes: r?.comprobantes ?? 0 };
  });
  const toggle = (t: Tramo) => onSelect(selected === t ? null : t);

  return (
    <Card
      title="Antigüedad de la cartera"
      subtitle={
        moraPromedio > 0
          ? `Mora promedio ponderada del vencido: ${fmtNumber(moraPromedio)} días`
          : "Saldo abierto por días de vencido al corte"
      }
      actions={
        selected ? (
          <Button size="xs" variant="ghost" leftIcon={<X size={12} />} onClick={() => onSelect(null)}>
            Quitar filtro
          </Button>
        ) : undefined
      }
      footer="Hacé clic en un tramo para ver sus clientes en la tabla de deudores."
    >
      {/* Barra apilada (100 %) */}
      <div className="flex h-4 w-full gap-[2px] overflow-hidden rounded-md bg-surface-sunken" role="img"
        aria-label={rows.map((r) => `${r.tramo}: ${fmtPct(total > 0 ? (r.total / total) * 100 : 0)}`).join(", ")}>
        {rows.filter((r) => r.total > 0).map((r) => (
          <button
            key={r.tramo}
            type="button"
            onClick={() => toggle(r.tramo)}
            title={`${r.tramo}: ${fmtMoney(r.total)} (${fmtPct(total > 0 ? (r.total / total) * 100 : 0)})`}
            className={clsx(
              "h-full transition-opacity first:rounded-l-md last:rounded-r-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand",
              selected && selected !== r.tramo && "opacity-30"
            )}
            style={{ width: `${(r.total / (total || 1)) * 100}%`, minWidth: 4, background: AGING_COLORS[r.tramo] }}
            aria-label={`Filtrar por ${r.tramo}`}
          />
        ))}
      </div>

      {/* Filas por tramo */}
      <ul className="mt-4 divide-y divide-border/70">
        {rows.map((r) => {
          const pct = total > 0 ? (r.total / total) * 100 : 0;
          const active = selected === r.tramo;
          return (
            <li key={r.tramo}>
              <button
                type="button"
                onClick={() => toggle(r.tramo)}
                disabled={r.total <= 0}
                aria-pressed={active}
                className={clsx(
                  "w-full grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[8rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-2 py-2 rounded-lg text-left transition-colors",
                  active ? "bg-brand-50" : "hover:bg-surface",
                  r.total <= 0 && "opacity-50 cursor-default hover:bg-transparent"
                )}
              >
                <span><AgingChip tramo={r.tramo} /></span>
                <span className="hidden sm:block h-1.5 rounded-full bg-surface-sunken overflow-hidden">
                  <span className="block h-full rounded-full" style={{ width: `${pct}%`, background: AGING_COLORS[r.tramo] }} />
                </span>
                <span className="text-right">
                  <span className="block text-sm font-semibold text-ink num">{fmtCompact(r.total)}</span>
                  <span className="block text-2xs text-muted num">
                    {fmtPct(pct)} · {r.clientes} {r.clientes === 1 ? "cliente" : "clientes"}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
