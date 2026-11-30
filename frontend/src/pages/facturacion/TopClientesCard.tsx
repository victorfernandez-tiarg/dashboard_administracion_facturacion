import { useState } from "react";
import { ChevronRight } from "lucide-react";
import {
  Card, Badge, Button, TableContainer, Table, THead, TBody, TH, TR, TD,
} from "../../components/ui";
import { fmtMoney, fmtNumber } from "../../lib/format";
import { empresaColor } from "../../lib/chartTheme";
import { num } from "./types";

interface ClienteRow {
  cliente: string;
  razon_social: string;
  total_ars: string;
  total_usd: string;
  cantidad_facturas: string;
}

interface Props {
  rows: ClienteRow[];
  clienteActivo: string | null;
  onClienteClick: (cliente: string) => void;
}

const INICIAL = 20;

export const razonSocialColor = (razon: string) =>
  empresaColor(razon === "Internacional" ? "TIARG LLC" : "TIARG S.A.");

export default function TopClientesCard({ rows, clienteActivo, onClienteClick }: Props) {
  const [verTodos, setVerTodos] = useState(false);
  const visibles = verTodos ? rows : rows.slice(0, INICIAL);
  const maxArs = Math.max(0, ...rows.map((r) => num(r.total_ars)));

  return (
    <Card
      title="Top clientes"
      subtitle="Ordenados por facturación en ARS · Clic en un cliente para ver su ficha"
      padding="none"
      footer={
        rows.length > INICIAL ? (
          <div className="flex items-center justify-between gap-3">
            <span className="num">Mostrando {visibles.length} de {rows.length}</span>
            <Button size="xs" variant="ghost" onClick={() => setVerTodos((v) => !v)}>
              {verTodos ? `Ver solo los primeros ${INICIAL}` : `Ver los ${rows.length}`}
            </Button>
          </div>
        ) : undefined
      }
    >
      <TableContainer maxHeight={verTodos ? 560 : undefined}>
        <Table>
          <THead>
            <tr>
              <TH align="center" className="w-10">#</TH>
              <TH>Cliente</TH>
              <TH>Empresa</TH>
              <TH align="right">Total ARS</TH>
              <TH align="right">Total USD</TH>
              <TH align="right">Facturas</TH>
              <TH className="w-8" aria-label="Abrir ficha" />
            </tr>
          </THead>
          <TBody>
            {visibles.map((c, i) => {
              const isActive = clienteActivo === c.cliente;
              const ars = num(c.total_ars);
              const pct = maxArs > 0 ? Math.max(0, (ars / maxArs) * 100) : 0;
              return (
                <TR
                  key={c.cliente}
                  selected={isActive}
                  onClick={() => onClienteClick(c.cliente)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onClienteClick(c.cliente);
                    }
                  }}
                  tabIndex={0}
                  aria-selected={isActive}
                  className="focus-visible:outline-none focus-visible:bg-brand-50"
                >
                  <TD align="center" muted className="num">{i + 1}</TD>
                  <TD truncate className="max-w-[280px]">
                    <span className="inline-flex items-center gap-2 min-w-0 max-w-full">
                      {isActive && <span className="w-1.5 h-1.5 rounded-full bg-brand shrink-0" aria-hidden />}
                      <span className={`font-medium truncate ${isActive ? "text-brand-700" : "text-ink"}`} title={c.cliente}>
                        {c.cliente}
                      </span>
                    </span>
                  </TD>
                  <TD>
                    <Badge color={razonSocialColor(c.razon_social)}>{c.razon_social}</Badge>
                  </TD>
                  <TD numeric className="min-w-[150px]">
                    <div className="flex flex-col items-end gap-1">
                      <span>{fmtMoney(ars)}</span>
                      <span className="block h-1 w-24 rounded-full bg-surface-sunken overflow-hidden" aria-hidden>
                        <span className="block h-full rounded-full bg-brand/60" style={{ width: `${pct}%`, marginLeft: "auto" }} />
                      </span>
                    </div>
                  </TD>
                  <TD numeric><span className="text-ink-soft">{fmtMoney(c.total_usd, "USD")}</span></TD>
                  <TD numeric><span className="text-ink-soft">{fmtNumber(c.cantidad_facturas)}</span></TD>
                  <TD className="pl-0 pr-3">
                    <ChevronRight size={14} className="text-subtle group-hover:text-brand transition-colors" aria-hidden />
                  </TD>
                </TR>
              );
            })}
          </TBody>
        </Table>
      </TableContainer>
    </Card>
  );
}
