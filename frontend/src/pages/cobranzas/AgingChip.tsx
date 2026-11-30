import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { AGING_COLORS, AGING_SOFT, AGING_TEXT } from "../../lib/chartTheme";

/** Chip de tramo: punto con el color del tramo, texto en tinta legible e ícono (nunca solo color). */
export function AgingChip({ tramo, children }: { tramo: string; children?: ReactNode }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-2xs font-semibold whitespace-nowrap border"
      style={{ background: AGING_SOFT[tramo], color: AGING_TEXT[tramo], borderColor: AGING_COLORS[tramo] + "66" }}
    >
      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: AGING_COLORS[tramo] }} aria-hidden />
      {tramo === "Al día" && <CheckCircle2 size={11} aria-hidden />}
      {tramo === "+90 días" && <AlertTriangle size={11} aria-hidden />}
      {children ?? tramo}
    </span>
  );
}
