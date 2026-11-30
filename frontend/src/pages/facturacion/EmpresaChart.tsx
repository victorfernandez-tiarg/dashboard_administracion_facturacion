import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell,
} from "recharts";
import { MousePointerClick } from "lucide-react";
import { Card, Badge } from "../../components/ui";
import { fmtCompact, fmtMoney, fmtMonth, fmtNumber } from "../../lib/format";
import { axisProps, gridProps, barProps, empresaColor } from "../../lib/chartTheme";
import { esInternacional, type BarActiva, type MensualPoint } from "./types";

interface Props {
  empresa: string;
  data: MensualPoint[];
  barActiva: BarActiva | null;
  onBarClick: (chartData: any) => void;
}

export default function EmpresaChart({ empresa, data, barActiva, onBarClick }: Props) {
  const isUSD = esInternacional(empresa);
  const cur = isUSD ? "USD" : "ARS";
  const color = empresaColor(empresa);
  const total = data.reduce((s, r) => s + (isUSD ? r.facturado_usd : r.facturado_ars), 0);
  const conDatos = data.filter((r) => (isUSD ? r.facturado_usd : r.facturado_ars) !== 0).length;
  const promedio = conDatos > 0 ? total / conDatos : 0;

  return (
    <Card
      title={
        <span className="inline-flex items-center gap-2">
          <span className="w-2 h-2 rounded-full shrink-0" style={{ background: color }} aria-hidden />
          {empresa}
        </span>
      }
      subtitle={
        <>
          Total del período:{" "}
          <span className="font-semibold text-ink num">{fmtCompact(total, cur)}</span>
          {conDatos > 0 && (
            <span className="text-subtle"> · Prom. mensual {fmtCompact(promedio, cur)}</span>
          )}
        </>
      }
      actions={<Badge tone="neutral">{cur}</Badge>}
      footer={
        <span className="inline-flex items-center gap-1.5">
          <MousePointerClick size={12} aria-hidden />
          Hacé clic en una barra para ver el detalle del mes
        </span>
      }
    >
      <ResponsiveContainer width="100%" height={240}>
        <BarChart
          data={data}
          onClick={onBarClick}
          style={{ cursor: "pointer" }}
          barCategoryGap="25%"
          margin={{ top: 4, right: 4, left: 0, bottom: 0 }}
        >
          <CartesianGrid {...gridProps} />
          <XAxis {...axisProps} dataKey="mes" tickFormatter={(m) => fmtMonth(m)} minTickGap={4} />
          <YAxis {...axisProps} tickFormatter={(v) => fmtCompact(v, cur)} width={isUSD ? 72 : 62} />
          <Tooltip
            cursor={{ fill: color + "14" }}
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              const d = payload[0].payload as MensualPoint;
              return (
                <div className="bg-white border border-border rounded-xl shadow-pop p-3 text-xs min-w-[180px]">
                  <p className="font-semibold text-ink mb-2">{fmtMonth(label)}</p>
                  <div className="space-y-1 num">
                    <div className="flex justify-between gap-4">
                      <span className="text-muted inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-sm" style={{ background: color }} aria-hidden />
                        Facturado
                      </span>
                      <span className="font-semibold text-ink">
                        {isUSD ? fmtMoney(d.facturado_usd, "USD") : fmtMoney(d.facturado_ars)}
                      </span>
                    </div>
                    {d.nc_ars > 0 && (
                      <div className="flex justify-between gap-4">
                        <span className="text-muted">Notas de crédito</span>
                        <span className="font-medium text-warning-ink">{fmtMoney(d.nc_ars)}</span>
                      </div>
                    )}
                    <div className="flex justify-between gap-4">
                      <span className="text-muted">Facturas</span>
                      <span className="font-medium text-ink">{fmtNumber(d.cantidad_facturas)}</span>
                    </div>
                  </div>
                  <p className="text-2xs text-subtle mt-2 pt-2 border-t border-border">Clic para ver el detalle</p>
                </div>
              );
            }}
          />
          <Bar {...barProps} dataKey={isUSD ? "facturado_usd" : "facturado_ars"}>
            {data.map((entry) => {
              const isActive = barActiva?.mes === entry.mes && barActiva?.empresa === empresa;
              return (
                <Cell
                  key={entry.mes}
                  fill={color}
                  opacity={barActiva && !isActive ? 0.4 : 1}
                />
              );
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </Card>
  );
}
