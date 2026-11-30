import clsx from "clsx";
import type { ReactNode, HTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from "react";

/** Contenedor con scroll (horizontal siempre; vertical si se pasa maxHeight → thead sticky). */
export function TableContainer({
  children, maxHeight, className,
}: { children: ReactNode; maxHeight?: number | string; className?: string }) {
  return (
    <div className={clsx("overflow-auto", className)} style={maxHeight != null ? { maxHeight } : undefined}>
      {children}
    </div>
  );
}

export function Table({ className, ...rest }: HTMLAttributes<HTMLTableElement>) {
  return <table className={clsx("w-full text-sm border-separate border-spacing-0 num", className)} {...rest} />;
}

/** thead sticky (funciona dentro de TableContainer con maxHeight). */
export function THead({ className, ...rest }: HTMLAttributes<HTMLTableSectionElement>) {
  return <thead className={clsx("sticky top-0 z-10 bg-surface", className)} {...rest} />;
}

export function TBody(props: HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody {...props} />;
}

type Align = "left" | "right" | "center";
const alignCls: Record<Align, string> = { left: "text-left", right: "text-right", center: "text-center" };

export interface THProps extends ThHTMLAttributes<HTMLTableCellElement> {
  align?: Align;
}
export function TH({ align = "left", className, ...rest }: THProps) {
  return (
    <th
      scope="col"
      className={clsx(
        "px-4 py-2.5 text-2xs font-semibold uppercase tracking-wider text-muted border-b border-border whitespace-nowrap",
        alignCls[align],
        className
      )}
      {...rest}
    />
  );
}

export interface TRProps extends HTMLAttributes<HTMLTableRowElement> {
  /** Fila seleccionada (resaltada en índigo). */
  selected?: boolean;
  /** Fila clickeable: hover + cursor. Se activa sola si hay onClick. */
  interactive?: boolean;
}
export function TR({ selected, interactive, className, onClick, ...rest }: TRProps) {
  const clickable = interactive ?? !!onClick;
  return (
    <tr
      onClick={onClick}
      className={clsx(
        "group transition-colors",
        selected ? "bg-brand-50" : clickable ? "hover:bg-surface cursor-pointer" : "hover:bg-surface/60",
        className
      )}
      {...rest}
    />
  );
}

export interface TDProps extends TdHTMLAttributes<HTMLTableCellElement> {
  align?: Align;
  /** Cifra: alinea a la derecha, tabular-nums, sin cortes. */
  numeric?: boolean;
  /** Texto secundario (gris). */
  muted?: boolean;
  /** Recorta con "…" (setear un max-w por className). */
  truncate?: boolean;
}
export function TD({ align, numeric, muted, truncate, className, ...rest }: TDProps) {
  const a: Align = align ?? (numeric ? "right" : "left");
  return (
    <td
      className={clsx(
        "px-4 py-2 border-b border-border/70",
        alignCls[a],
        numeric && "num whitespace-nowrap",
        muted ? "text-muted text-xs" : "text-ink",
        truncate && "truncate",
        className
      )}
      {...rest}
    />
  );
}

/** Fila de total (al pie). */
export function TotalRow({ children, className }: { children: ReactNode; className?: string }) {
  return <tr className={clsx("bg-surface font-semibold [&>td]:border-b-0 [&>td]:border-t [&>td]:border-border", className)}>{children}</tr>;
}
