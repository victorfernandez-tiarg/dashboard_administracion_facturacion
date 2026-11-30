import { useMemo, useState } from "react";
import { CalendarClock } from "lucide-react";
import {
  Card, SegmentedControl, EmptyState, TableContainer, Table, THead, TBody, TH, TR, TD,
} from "../../components/ui";
import { fmtCompact, fmtDate, fmtMoney } from "../../lib/format";
import { addDays, fmtDiaMes, type ClienteCobranza } from "./types";

type Horizonte = "7" | "15" | "30";
const campo: Record<Horizonte, "vence_7" | "vence_15" | "vence_30"> = { "7": "vence_7", "15": "vence_15", "30": "vence_30" };

interface Props {
  clientes: ClienteCobranza[];
  fechaCorte: string;
  onOpenCliente: (c: string) => void;
}

/** Lo que vence en los próximos 7 / 15 / 30 días desde el corte, por cliente. */
export function VencimientosCard({ clientes, fechaCorte, onOpenCliente }: Props) {
  const [h, setH] = useState<Horizonte>("15");
  const f = campo[h];
  const rows = useMemo(
    () => clientes.filter((c) => c[f] > 0).sort((a, b) => b[f] - a[f]),
    [clientes, f]
  );
  const total = rows.reduce((s, r) => s + r[f], 0);
  const hasta = addDays(fechaCorte, Number(h));

  return (
    <Card
      title="Próximos vencimientos"
      subtitle={`${fmtCompact(total)} vence hasta el ${fmtDiaMes(hasta)} · ${rows.length} ${rows.length === 1 ? "cliente" : "clientes"}`}
      padding="none"
      actions={
        <SegmentedControl<Horizonte>
          size="sm"
          label="Horizonte de vencimiento"
          value={h}
          onChange={setH}
          items={[
            { value: "7", label: "7 días" },
            { value: "15", label: "15 días" },
            { value: "30", label: "30 días" },
          ]}
        />
      }
    >
      {rows.length === 0 ? (
        <EmptyState
          compact
          icon={<CalendarClock size={16} />}
          title={`Nada vence en los próximos ${h} días`}
          description="Probá con un horizonte más largo."
        />
      ) : (
        <TableContainer maxHeight={300}>
          <Table>
            <THead>
              <tr>
                <TH>Cliente</TH>
                <TH align="right">Vence</TH>
                <TH align="right" className="hidden sm:table-cell">Próximo vto.</TH>
              </tr>
            </THead>
            <TBody>
              {rows.map((r) => (
                <TR key={r.cliente} onClick={() => onOpenCliente(r.cliente)} title="Ver comprobantes">
                  <TD truncate className="max-w-[220px] sm:max-w-[280px]">{r.cliente}</TD>
                  <TD numeric className="font-medium">{fmtMoney(r[f])}</TD>
                  <TD numeric muted className="hidden sm:table-cell">{fmtDate(r.proximo_venc)}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </TableContainer>
      )}
    </Card>
  );
}
