import { useMemo, useState } from "react";
import { ChevronRight, X } from "lucide-react";
import {
  Card, Button, EmptyState, TableContainer, Table, THead, TBody, TH, TR, TD,
} from "../../components/ui";
import { AGING_COLORS } from "../../lib/chartTheme";
import { fmtMoney, fmtNumber, fmtPct } from "../../lib/format";
import { AgingChip } from "./AgingChip";
import { tramoDominante, type ClienteCobranza, type Tramo } from "./types";

interface Props {
  clientes: ClienteCobranza[];
  tramo: Tramo | null;
  onClearTramo: () => void;
  onOpenCliente: (c: string) => void;
}

const TOP = 10;

/** Principales deudores (o los clientes de un tramo, si se eligió uno en el aging). */
export function DeudoresCard({ clientes, tramo, onClearTramo, onOpenCliente }: Props) {
  const [verTodos, setVerTodos] = useState(false);

  const lista = useMemo(() => {
    if (!tramo) return [...clientes].sort((a, b) => b.total - a.total);
    return clientes.filter((c) => c.tramos[tramo] > 0).sort((a, b) => b.tramos[tramo] - a.tramos[tramo]);
  }, [clientes, tramo]);

  const visibles = verTodos ? lista : lista.slice(0, TOP);
  const totalCartera = clientes.reduce((s, c) => s + c.total, 0);
  const sumaVisibles = visibles.reduce((s, c) => s + (tramo ? c.tramos[tramo] : c.total), 0);

  const title = tramo ? (
    <span className="inline-flex items-center gap-2">Clientes en <AgingChip tramo={tramo} /></span>
  ) : verTodos ? "Deudores" : `Top ${TOP} deudores`;

  const subtitle = tramo
    ? `${lista.length} ${lista.length === 1 ? "cliente" : "clientes"} con saldo en este tramo`
    : `Concentran el ${fmtPct(totalCartera > 0 ? (sumaVisibles / totalCartera) * 100 : 0)} de la deuda abierta`;

  return (
    <Card
      title={title}
      subtitle={subtitle}
      padding="none"
      actions={
        <>
          {tramo && (
            <Button size="xs" variant="ghost" leftIcon={<X size={12} />} onClick={onClearTramo}>
              Ver todos los tramos
            </Button>
          )}
          {lista.length > TOP && (
            <Button size="xs" variant="secondary" onClick={() => setVerTodos((v) => !v)}>
              {verTodos ? `Ver top ${TOP}` : `Ver todos (${lista.length})`}
            </Button>
          )}
        </>
      }
    >
      {lista.length === 0 ? (
        <EmptyState compact title="Sin clientes para mostrar" />
      ) : (
        <TableContainer maxHeight={verTodos ? 520 : undefined}>
          <Table>
            <THead>
              <tr>
                <TH className="w-8 hidden sm:table-cell">#</TH>
                <TH>Cliente</TH>
                {tramo && <TH align="right">En el tramo</TH>}
                <TH align="right">Saldo</TH>
                <TH align="right" className="hidden md:table-cell">Vencido</TH>
                <TH className="hidden lg:table-cell">Tramo dominante</TH>
                <TH align="right" className="hidden md:table-cell">Días máx.</TH>
                <TH className="w-6"><span className="sr-only">Abrir</span></TH>
              </tr>
            </THead>
            <TBody>
              {visibles.map((c, i) => {
                const pctVenc = c.total > 0 ? (c.vencido / c.total) * 100 : 0;
                const dom = tramoDominante(c);
                return (
                  <TR key={c.cliente} onClick={() => onOpenCliente(c.cliente)} title="Ver comprobantes">
                    <TD muted className="hidden sm:table-cell num">{i + 1}</TD>
                    <TD truncate className="max-w-[180px] sm:max-w-[260px] font-medium">{c.cliente}</TD>
                    {tramo && <TD numeric className="font-semibold">{fmtMoney(c.tramos[tramo])}</TD>}
                    <TD numeric className={tramo ? "text-muted" : "font-semibold"}>{fmtMoney(c.total)}</TD>
                    <TD numeric className="hidden md:table-cell">
                      {c.vencido > 0 ? (
                        <span className="inline-flex flex-col items-end">
                          <span>{fmtMoney(c.vencido)}</span>
                          <span className="mt-0.5 flex items-center gap-1.5 text-2xs text-muted">
                            <span className="w-12 h-1 rounded-full bg-surface-sunken overflow-hidden" aria-hidden>
                              <span className="block h-full rounded-full" style={{ width: `${pctVenc}%`, background: AGING_COLORS["61–90 días"] }} />
                            </span>
                            {fmtPct(pctVenc, { decimals: 0 })}
                          </span>
                        </span>
                      ) : (
                        <span className="text-subtle">-</span>
                      )}
                    </TD>
                    <TD className="hidden lg:table-cell"><AgingChip tramo={dom} /></TD>
                    <TD numeric muted className="hidden md:table-cell">{c.dias_max > 0 ? fmtNumber(c.dias_max) : "-"}</TD>
                    <TD className="text-subtle group-hover:text-brand"><ChevronRight size={14} aria-hidden /></TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        </TableContainer>
      )}
    </Card>
  );
}
