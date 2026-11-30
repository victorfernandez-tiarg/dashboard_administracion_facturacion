import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from "recharts";
import { Card } from "../../components/ui";
import { axisProps, gridProps, tooltipProps, barProps, CHART_PALETTE, AGING_COLORS, OTHER_COLOR } from "../../lib/chartTheme";
import { fmtCompact, fmtMoney } from "../../lib/format";
import { addDays, fmtDiaMes, type ProyeccionRow } from "./types";

interface Props {
  proyeccion: ProyeccionRow[];
  fechaCorte: string;
}

const VENCIDO_COLOR = AGING_COLORS["61–90 días"];
const POR_VENCER_COLOR = CHART_PALETTE[0];

interface Punto {
  key: string;
  label: string;
  rango: string;
  total: number;
  comprobantes: number;
  color: string;
}

/** Saldo abierto agrupado por semana de vencimiento desde la fecha de corte. */
export function ProyeccionCard({ proyeccion, fechaCorte }: Props) {
  const get = (s: number) => proyeccion.find((p) => p.semana === s);
  const data: Punto[] = [];
  const vencido = get(-1);
  data.push({
    key: "v", label: "Vencido", rango: "Vencido al corte",
    total: vencido?.total ?? 0, comprobantes: vencido?.comprobantes ?? 0, color: VENCIDO_COLOR,
  });
  for (let w = 0; w < 12; w++) {
    const p = get(w);
    const ini = addDays(fechaCorte, w * 7);
    const fin = addDays(fechaCorte, w * 7 + 6);
    data.push({
      key: `w${w}`, label: fmtDiaMes(ini), rango: `Semana del ${fmtDiaMes(ini)} al ${fmtDiaMes(fin)}`,
      total: p?.total ?? 0, comprobantes: p?.comprobantes ?? 0, color: POR_VENCER_COLOR,
    });
  }
  const despues = get(12);
  if (despues && despues.total > 0) {
    data.push({
      key: "m", label: "Después", rango: `Vence desde el ${fmtDiaMes(addDays(fechaCorte, 84))}`,
      total: despues.total, comprobantes: despues.comprobantes, color: OTHER_COLOR,
    });
  }
  const sinFecha = get(-2);
  const porVencer12 = data.filter((d) => d.key.startsWith("w")).reduce((s, d) => s + d.total, 0);

  return (
    <Card
      title="Proyección de cobranza"
      subtitle={`Por vencer en las próximas 12 semanas: ${fmtCompact(porVencer12)}`}
      footer={
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm" style={{ background: VENCIDO_COLOR }} aria-hidden /> Vencido (cobro atrasado)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm" style={{ background: POR_VENCER_COLOR }} aria-hidden /> Por vencer, semana que empieza el
          </span>
          {sinFecha && sinFecha.total > 0 && (
            <span className="text-subtle">Sin fecha de vencimiento: {fmtMoney(sinFecha.total)}</span>
          )}
        </div>
      }
    >
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis {...axisProps} dataKey="label" interval="preserveStartEnd" minTickGap={4} />
          <YAxis {...axisProps} width={56} tickFormatter={(v) => fmtCompact(v)} />
          <Tooltip
            {...tooltipProps}
            labelFormatter={(_l, payload) => (payload?.[0]?.payload as Punto | undefined)?.rango ?? ""}
            formatter={(v: number, _n, item) => [
              `${fmtMoney(v)} · ${(item?.payload as Punto).comprobantes} comp.`,
              "Saldo",
            ]}
          />
          <Bar {...barProps} dataKey="total" isAnimationActive={false}>
            {data.map((d) => <Cell key={d.key} fill={d.color} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </Card>
  );
}
