import { useRef, useEffect, useState } from "react";
import clsx from "clsx";
import { ChevronDown, X, Search, SlidersHorizontal, CalendarRange, RotateCcw } from "lucide-react";
import { useGlobalFilters, DEFAULT_DESDE, DEFAULT_HASTA } from "../hooks/useGlobalFilters";
import { fmtMonth } from "../lib/format";

type Modo = "excluir" | "incluir";

interface MultiFilterProps {
  id: string;
  label: string;
  /** Texto del botón cuando no hay selección. */
  allLabel: string;
  /** Sustantivo plural para "Solo 3 clientes". */
  plural?: string;
  options: string[];
  selected: string[];
  setSelected: (fn: (p: string[]) => string[]) => void;
  setSelectedDirect: (v: string[]) => void;
  modo: Modo;
  setModo: (m: Modo) => void;
  onOpen: () => void;
  searchable?: boolean;
  width?: string;
}

/** Dropdown multi-selección con modo Ocultar/Mostrar solo. Mismo comportamiento que la versión anterior. */
function MultiFilter({
  id, label, allLabel, plural, options, selected, setSelected, setSelectedDirect,
  modo, setModo, onOpen, searchable, width = "w-72",
}: MultiFilterProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", handler);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", handler);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const verbo = modo === "excluir" ? "Excluir" : "Solo";
  const btnLabel =
    selected.length === 0 ? allLabel
    : selected.length === 1 ? `${verbo}: ${selected[0]}`
    : `${verbo} ${selected.length}${plural ? ` ${plural}` : ""}`;

  const filtradas = searchable
    ? options.filter((c) => !search || c.toLowerCase().includes(search.toLowerCase()))
    : options;
  const todos = selected.length === options.length && options.length > 0;
  const toggle = (v: string) => setSelected((p) => (p.includes(v) ? p.filter((x) => x !== v) : [...p, v]));
  const toggleTodos = () => setSelectedDirect(todos ? [] : [...options]);
  const active = selected.length > 0;

  return (
    <div className="relative min-w-0" ref={ref}>
      <label htmlFor={`${id}-btn`} className="block text-2xs font-medium text-muted mb-1">{label}</label>
      <button
        id={`${id}-btn`}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => { const next = !open; setOpen(next); if (next) onOpen(); }}
        className={clsx(
          "flex items-center gap-2 h-8 w-full sm:w-auto sm:min-w-[170px] sm:max-w-[240px] border rounded-lg px-2.5 text-sm transition-colors",
          active
            ? "border-brand-300 bg-brand-50 text-brand-700 font-medium"
            : "border-border bg-white text-ink-soft hover:border-border-strong",
          open && "ring-2 ring-brand/20"
        )}
      >
        <span className="flex-1 text-left truncate">{btnLabel}</span>
        <ChevronDown size={14} className={clsx("shrink-0 transition-transform text-subtle", open && "rotate-180")} />
      </button>

      {open && (
        <div className={clsx("absolute left-0 top-full mt-1.5 z-50 bg-white border border-border rounded-xl shadow-pop max-w-[calc(100vw-2rem)] animate-pop-in", width)}>
          <div className="p-2 border-b border-border">
            <div className="grid grid-cols-2 gap-0.5 rounded-lg bg-surface-sunken p-0.5" role="radiogroup" aria-label="Modo de filtro">
              {(["excluir", "incluir"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={modo === m}
                  onClick={() => { setModo(m); setSelectedDirect([]); }}
                  className={clsx(
                    "h-7 rounded-md text-xs font-semibold transition-all",
                    modo === m ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink"
                  )}
                >
                  {m === "excluir" ? "Ocultar seleccionados" : "Mostrar solo estos"}
                </button>
              ))}
            </div>
            {searchable && (
              <div className="relative mt-2">
                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-subtle" />
                <input
                  type="text"
                  placeholder="Buscar cliente..."
                  value={search}
                  autoFocus
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full h-8 border border-border rounded-lg pl-8 pr-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand-300"
                />
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 px-3 py-2 border-b border-border/70">
            <input type="checkbox" id={`${id}-todos`} checked={todos} onChange={toggleTodos} className="accent-brand w-3.5 h-3.5 cursor-pointer" />
            <label htmlFor={`${id}-todos`} className="text-xs text-ink font-medium cursor-pointer select-none">
              {todos ? "Quitar todos" : "Seleccionar todos"}
            </label>
            <span className="ml-auto flex items-center gap-2">
              {active && <span className="text-2xs text-muted num">{selected.length} sel.</span>}
              {active && (
                <button type="button" onClick={() => setSelectedDirect([])} className="text-xs text-muted hover:text-brand font-medium">Limpiar</button>
              )}
            </span>
          </div>
          <div className="overflow-y-auto max-h-56 py-1" role="listbox" aria-multiselectable="true">
            {options.length === 0 ? (
              <p className="text-xs text-muted px-3 py-3">Sin datos — subí el Excel de facturación</p>
            ) : filtradas.length === 0 ? (
              <p className="text-xs text-muted px-3 py-3">Sin resultados</p>
            ) : filtradas.map((v) => (
              <label key={v} className="flex items-center gap-2.5 px-3 py-1.5 hover:bg-surface cursor-pointer select-none">
                <input type="checkbox" checked={selected.includes(v)} onChange={() => toggle(v)} className="accent-brand w-3.5 h-3.5 cursor-pointer shrink-0" />
                <span className="text-xs text-ink truncate" title={v}>{v}</span>
              </label>
            ))}
          </div>
          <div className="p-2 border-t border-border">
            <button
              type="button"
              onClick={() => { setOpen(false); setSearch(""); }}
              className="w-full h-8 text-xs bg-brand text-white rounded-lg font-semibold hover:bg-brand-600 transition-colors"
            >
              Aplicar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Chip({ children, onRemove, label }: { children: React.ReactNode; onRemove: () => void; label: string }) {
  return (
    <span className="inline-flex items-center gap-1 h-6 pl-2.5 pr-1 rounded-full bg-brand-50 border border-brand-100 text-2xs font-medium text-brand-700 max-w-full">
      <span className="truncate">{children}</span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Quitar filtro ${label}`}
        className="w-4 h-4 rounded-full flex items-center justify-center text-brand-400 hover:text-brand-700 hover:bg-brand-100 shrink-0"
      >
        <X size={11} />
      </button>
    </span>
  );
}

export default function GlobalFilterBar() {
  const {
    filtroDesde, filtroHasta, setFiltroDesde, setFiltroHasta,
    ccModo, setCcModo, ccSeleccionados, setCcSeleccionados, centrosCosto,
    dvModo, setDvModo, dvSeleccionados, setDvSeleccionados, dimValores,
    clientesModo, setClientesModo, clientesSeleccionados, setClientesSeleccionados, clientes,
    hasFilters, resetFilters, reloadOptions,
  } = useGlobalFilters();

  // Mobile: los controles se pliegan detrás de un botón "Filtros"
  const [mobileOpen, setMobileOpen] = useState(false);

  const periodoCambiado = filtroDesde !== DEFAULT_DESDE || filtroHasta !== DEFAULT_HASTA;
  const nActivos = [ccSeleccionados.length > 0, dvSeleccionados.length > 0, clientesSeleccionados.length > 0, periodoCambiado].filter(Boolean).length;

  const describe = (modo: Modo, sel: string[], plural: string) =>
    sel.length === 1 ? `${modo === "excluir" ? "Sin" : "Solo"} ${sel[0]}` : `${modo === "excluir" ? "Excluye" : "Solo"} ${sel.length} ${plural}`;

  const monthInput =
    "h-8 border border-border rounded-lg px-2 text-sm text-ink-soft bg-white hover:border-border-strong focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand-300 num w-full sm:w-[150px]";

  return (
    <div className="sticky top-0 z-20 border-b border-border bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85 shrink-0">
      <div className="px-4 lg:px-6 py-2.5">
        {/* Toggle mobile */}
        <div className="flex items-center gap-2 sm:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            className={clsx(
              "inline-flex items-center gap-2 h-8 px-3 rounded-lg border text-xs font-semibold",
              nActivos > 0 ? "border-brand-300 bg-brand-50 text-brand-700" : "border-border text-ink-soft bg-white"
            )}
          >
            <SlidersHorizontal size={14} />
            Filtros
            {nActivos > 0 && <span className="rounded-full bg-brand text-white px-1.5 text-2xs num">{nActivos}</span>}
            <ChevronDown size={14} className={clsx("transition-transform", mobileOpen && "rotate-180")} />
          </button>
          {hasFilters && (
            <button type="button" onClick={resetFilters} className="ml-auto inline-flex items-center gap-1 text-xs text-muted hover:text-brand font-medium">
              <RotateCcw size={12} /> Limpiar
            </button>
          )}
        </div>

        <div className={clsx("sm:flex flex-wrap items-end gap-x-3 gap-y-2", mobileOpen ? "grid grid-cols-1 gap-2 mt-2.5 sm:mt-0" : "hidden")}>
          {/* Período */}
          <div className="min-w-0">
            <span className="flex items-center gap-1 text-2xs font-medium text-muted mb-1">
              <CalendarRange size={11} /> Período
            </span>
            <div className="flex items-center gap-1.5">
              <input
                type="month"
                aria-label="Desde"
                value={filtroDesde}
                onChange={(e) => setFiltroDesde(e.target.value)}
                className={monthInput}
              />
              <span className="text-subtle text-xs">a</span>
              <input
                type="month"
                aria-label="Hasta"
                value={filtroHasta}
                onChange={(e) => setFiltroHasta(e.target.value)}
                className={monthInput}
              />
            </div>
          </div>

          <span aria-hidden className="hidden sm:block w-px h-8 bg-border self-end mx-0.5" />

          <MultiFilter
            id="gf-cc"
            label="Nivel 1"
            allLabel="Todos los niveles"
            options={centrosCosto}
            selected={ccSeleccionados}
            setSelected={setCcSeleccionados}
            setSelectedDirect={setCcSeleccionados}
            modo={ccModo}
            setModo={setCcModo}
            onOpen={reloadOptions}
          />
          <MultiFilter
            id="gf-dv"
            label="Centro de costo"
            allLabel="Todos los centros"
            options={dimValores}
            selected={dvSeleccionados}
            setSelected={setDvSeleccionados}
            setSelectedDirect={setDvSeleccionados}
            modo={dvModo}
            setModo={setDvModo}
            onOpen={reloadOptions}
          />
          <MultiFilter
            id="gf-cl"
            label="Cliente"
            allLabel="Todos los clientes"
            plural="clientes"
            options={clientes}
            selected={clientesSeleccionados}
            setSelected={setClientesSeleccionados}
            setSelectedDirect={setClientesSeleccionados}
            modo={clientesModo}
            setModo={setClientesModo}
            onOpen={reloadOptions}
            searchable
            width="w-80"
          />

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="hidden sm:inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold text-muted hover:text-brand-700 hover:bg-brand-50 transition-colors sm:ml-auto"
            >
              <RotateCcw size={13} />
              Limpiar filtros
            </button>
          )}
        </div>

        {/* Chips de filtros activos */}
        {nActivos > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 mt-2">
            <span className="text-2xs text-subtle mr-0.5">
              {nActivos} filtro{nActivos !== 1 ? "s" : ""} activo{nActivos !== 1 ? "s" : ""}:
            </span>
            {periodoCambiado && (
              <Chip label="período" onRemove={() => { setFiltroDesde(DEFAULT_DESDE); setFiltroHasta(DEFAULT_HASTA); }}>
                {filtroDesde ? fmtMonth(filtroDesde) : "…"} – {filtroHasta ? fmtMonth(filtroHasta) : "…"}
              </Chip>
            )}
            {ccSeleccionados.length > 0 && (
              <Chip label="Nivel 1" onRemove={() => setCcSeleccionados([])}>
                Nivel 1: {describe(ccModo, ccSeleccionados, "niveles")}
              </Chip>
            )}
            {dvSeleccionados.length > 0 && (
              <Chip label="centro de costo" onRemove={() => setDvSeleccionados([])}>
                Centro: {describe(dvModo, dvSeleccionados, "centros")}
              </Chip>
            )}
            {clientesSeleccionados.length > 0 && (
              <Chip label="cliente" onRemove={() => setClientesSeleccionados([])}>
                Cliente: {describe(clientesModo, clientesSeleccionados, "clientes")}
              </Chip>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
