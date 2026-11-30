import { useMemo } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from "recharts";
import { Card } from "../../components/ui";
import { fmtCompact, fmtMonth, fmtPct } from "../../lib/format";
import { axisProps, gridProps, buildColorMap, CHART_PALETTE, OTHER_COLOR } from "../../lib/chartTheme";
import { num } from "./types";

interface MixRow {
  mes: string;
  linea_negocio: string;
  total_ars: string;
}

/** Composición porcentual por Nivel 1, mes a mes (barras apiladas al 100 %). */
export default function MixNivel1Card({ mixCC }: { mixCC: MixRow[] }) {
  const { allLineas, colorMap, chartData, leyenda, otros } = useMemo(() => {
    const totales = new Map<string, number>();
    mixCC.forEach((r) => totales.set(r.linea_negocio, (totales.get(r.linea_negocio) ?? 0) + num(r.total_ars)));
    // ordenar por total descendente
    const allLineas = Array.from(totales.keys()).sort((a, b) => (totales.get(b) ?? 0) - (totales.get(a) ?? 0));
    const colorMap = buildColorMap(allLineas);

    const mixMeses = Array.from(new Set(mixCC.map((r) => r.mes))).sort();
    const chartData = mixMeses.map((mes) => {
      const mesRows = mixCC.filter((r) => r.mes === mes);
      const total = mesRows.reduce((s, r) => s + num(r.total_ars), 0);
      const entry: Record<string, any> = { mes, _total: total };
      allLineas.forEach((l) => {
        const row = mesRows.find((r) => r.linea_negocio === l);
        const v = row ? num(row.total_ars) : 0;
        entry[l] = total > 0 ? parseFloat(((v / total) * 100).toFixed(1)) : 0;
        entry[`_abs_${l}`] = v;
      });
      return entry;
    });

    const grandTotal = Array.from(totales.values()).reduce((s, v) => s + v, 0);
    const pct = (v: number) => (grandTotal > 0 ? (v / grandTotal) * 100 : 0);
    const leyenda = allLineas.slice(0, CHART_PALETTE.length).map((l) => ({
      linea: l, color: colorMap[l], pct: pct(totales.get(l) ?? 0),
    }));
    const resto = allLineas.slice(CHART_PALETTE.length);
    const otros = resto.length
      ? { n: resto.length, pct: pct(resto.reduce((s, l) => s + (totales.get(l) ?? 0), 0)), nombres: resto }
      : null;
    return { allLineas, colorMap, chartData, leyenda, otros };
  }, [mixCC]);

  if (chartData.length === 0 || allLineas.length === 0) return null;

  return (
    <Card
      title="Composición por Nivel 1"
      subtitle="Participación de cada Nivel 1 en el total facturado mensual (ARS) · Pasá el mouse para ver montos"
      footer={
        <div className="flex flex-wrap gap-x-4 gap-y-1.5">
          {leyenda.map((l) => (
            <div key={l.linea} className="flex items-center gap-1.5 text-xs">
              <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: l.color }} aria-hidden />
              <span className="text-ink truncate max-w-[180px]" title={l.linea}>{l.linea}</span>
              <span className="text-muted num">{fmtPct(l.pct)}</span>
            </div>
          ))}
          {otros && (
            <div className="flex items-center gap-1.5 text-xs" title={otros.nombres.join(", ")}>
              <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: OTHER_COLOR }} aria-hidden />
              <span className="text-ink">Otros ({otros.n})</span>
              <span className="text-muted num">{fmtPct(otros.pct)}</span>
            </div>
          )}
        </div>
      }
    >
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={chartData} barCategoryGap="20%" stackOffset="none" margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis {...axisProps} dataKey="mes" tickFormatter={(m) => fmtMonth(m)} minTickGap={4} />
          <YAxis
            {...axisProps}
            tickFormatter={(v) => `${v}%`}
            domain={[0, 100]}
            ticks={[0, 25, 50, 75, 100]}
            width={40}
          />
          <Tooltip
            cursor={{ fill: "rgba(99, 102, 241, 0.06)" }}
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              const row = chartData.find((d) => d.mes === label);
              const total = row?._total ?? 0;
              const items = payload
                .filter((p) => (p.value as number) > 0)
                .sort((a, b) => (b.value as number) - (a.value as number));
              return (
                <div className="bg-white border border-border rounded-xl shadow-pop p-3 text-xs w-[260px]">
                  <p className="font-semibold text-ink mb-2 flex justify-between gap-3">
                    <span>{fmtMonth(label)}</span>
                    <span className="num">{fmtCompact(total)}</span>
                  </p>
                  <div className="space-y-1.5 max-h-56 overflow-y-auto num">
                    {items.map((p) => {
                      const abs = row?.[`_abs_${p.dataKey}`] ?? 0;
                      return (
                        <div key={p.dataKey as string} className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: p.fill as string }} aria-hidden />
                          <span className="flex-1 text-ink truncate">{p.dataKey as string}</span>
                          <span className="font-semibold text-ink shrink-0">{(p.value as number).toLocaleString("es-AR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%</span>
                          <span className="text-muted shrink-0 w-14 text-right">{fmtCompact(abs)}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            }}
          />
          {allLineas.map((linea) => (
            <Bar
              key={linea}
              dataKey={linea}
              stackId="cc"
              fill={colorMap[linea]}
              stroke="#ffffff"
              strokeWidth={1}
              maxBarSize={52}
              radius={linea === allLineas[allLineas.length - 1] ? [4, 4, 0, 0] : [0, 0, 0, 0]}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </Card>
  );
}
