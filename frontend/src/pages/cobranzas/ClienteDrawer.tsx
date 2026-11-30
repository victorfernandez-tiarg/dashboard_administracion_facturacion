import { useEffect, useState, useCallback } from "react";
import api from "../../api";
import {
  Drawer, Stat, ListSkeleton, ErrorState, EmptyState, TableContainer, Table, THead, TBody, TH, TR, TD, TotalRow,
} from "../../components/ui";
import { fmtDate, fmtMoney, fmtNumber } from "../../lib/format";
import { AgingChip } from "./AgingChip";
import type { ClienteCobranza, ComprobanteAbierto } from "./types";

interface Props {
  cliente: ClienteCobranza | null;
  params: Record<string, string>;
  fechaCorte: string;
  onClose: () => void;
}

/** Detalle de comprobantes abiertos de un cliente. */
export function ClienteDrawer({ cliente, params, fechaCorte, onClose }: Props) {
  const [items, setItems] = useState<ComprobanteAbierto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const nombre = cliente?.cliente ?? null;
  const paramsKey = JSON.stringify(params);

  const load = useCallback(async () => {
    if (!nombre) return;
    setLoading(true);
    setError(false);
    try {
      const { data } = await api.get("/data/cobranzas-cliente", { params: { ...params, cliente: nombre } });
      setItems(data);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nombre, paramsKey]);

  useEffect(() => { setItems([]); load(); }, [load]);

  const total = items.reduce((s, i) => s + i.saldo, 0);

  return (
    <Drawer
      open={!!cliente}
      onClose={onClose}
      eyebrow="Comprobantes abiertos"
      title={nombre ?? ""}
      subtitle={`Días calculados al ${fmtDate(fechaCorte)}`}
      width="lg"
    >
      {cliente && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-5">
          <Stat label="Saldo abierto" value={fmtMoney(cliente.total)} />
          <Stat label="Vencido" value={fmtMoney(cliente.vencido)} tone={cliente.vencido > 0 ? "danger" : "success"} />
          <Stat label="Vence en 30 días" value={fmtMoney(cliente.vence_30)} tone={cliente.vence_30 > 0 ? "warning" : "default"} />
          <Stat label="Comprobantes" value={fmtNumber(cliente.comprobantes)}
            sub={cliente.dias_max > 0 ? `Mora máx. ${fmtNumber(cliente.dias_max)} días` : "Sin mora"} />
        </div>
      )}

      {loading ? (
        <ListSkeleton rows={6} />
      ) : error ? (
        <ErrorState compact onRetry={load} />
      ) : items.length === 0 ? (
        <EmptyState compact title="Sin comprobantes abiertos" />
      ) : (
        <div className="rounded-xl border border-border overflow-hidden">
          <TableContainer>
            <Table>
              <THead>
                <tr>
                  <TH>Comprobante</TH>
                  <TH className="hidden sm:table-cell">Emisión</TH>
                  <TH>Vencimiento</TH>
                  <TH align="right">Saldo</TH>
                  <TH>Estado</TH>
                </tr>
              </THead>
              <TBody>
                {items.map((it, idx) => (
                  <TR key={`${it.documento_ref}-${idx}`}>
                    <TD className="whitespace-nowrap">
                      <span className="font-medium">{it.documento_ref || "-"}</span>
                      {it.centro_costo && it.centro_costo !== "Sin centro" && (
                        <span className="block text-2xs text-muted truncate max-w-[180px]">{it.centro_costo}</span>
                      )}
                    </TD>
                    <TD muted className="hidden sm:table-cell num whitespace-nowrap">{fmtDate(it.fecha_emision)}</TD>
                    <TD muted className="num whitespace-nowrap">{fmtDate(it.vencimiento)}</TD>
                    <TD numeric className="font-medium">{fmtMoney(it.saldo)}</TD>
                    <TD>
                      {it.dias > 0 ? (
                        <AgingChip tramo={it.tramo}>{fmtNumber(it.dias)} d vencido</AgingChip>
                      ) : it.dias_a_vencer != null ? (
                        <span className="text-2xs text-muted whitespace-nowrap">
                          {it.dias_a_vencer === 0 ? "Vence hoy" : `Vence en ${it.dias_a_vencer} d`}
                        </span>
                      ) : (
                        <AgingChip tramo="Al día" />
                      )}
                    </TD>
                  </TR>
                ))}
              </TBody>
              <tfoot>
                <TotalRow>
                  <TD colSpan={3} className="hidden sm:table-cell">Total</TD>
                  <TD colSpan={2} className="sm:hidden">Total</TD>
                  <TD numeric>{fmtMoney(total)}</TD>
                  <TD />
                </TotalRow>
              </tfoot>
            </Table>
          </TableContainer>
        </div>
      )}
    </Drawer>
  );
}
