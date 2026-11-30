import clsx from "clsx";
import type { ReactNode, KeyboardEvent } from "react";

export interface TabItem<T extends string = string> {
  value: T;
  label: ReactNode;
  icon?: ReactNode;
  /** Contador opcional al lado del label. */
  count?: number;
  disabled?: boolean;
}

export interface TabsProps<T extends string = string> {
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  /** underline: pestañas de sección. segmented: control compacto (ARS/USD, Mensual/Anual). */
  variant?: "underline" | "segmented";
  size?: "sm" | "md";
  className?: string;
  /** aria-label del grupo. */
  label?: string;
}

/** Pestañas accesibles (role=tablist, flechas izquierda/derecha). */
export function Tabs<T extends string = string>({
  items, value, onChange, variant = "underline", size = "md", className, label,
}: TabsProps<T>) {
  const enabled = items.filter((i) => !i.disabled);
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const idx = enabled.findIndex((i) => i.value === value);
    const next = enabled[(idx + (e.key === "ArrowRight" ? 1 : -1) + enabled.length) % enabled.length];
    if (next) onChange(next.value);
  };

  if (variant === "segmented") {
    return (
      <div
        role="tablist"
        aria-label={label}
        onKeyDown={onKey}
        className={clsx("inline-flex items-center gap-0.5 rounded-lg bg-surface-sunken p-0.5", className)}
      >
        {items.map((it) => {
          const active = it.value === value;
          return (
            <button
              key={it.value}
              type="button"
              role="tab"
              aria-selected={active}
              tabIndex={active ? 0 : -1}
              disabled={it.disabled}
              onClick={() => onChange(it.value)}
              className={clsx(
                "inline-flex items-center gap-1.5 rounded-md font-semibold transition-all whitespace-nowrap disabled:opacity-40",
                size === "sm" ? "px-2.5 h-6 text-2xs" : "px-3 h-7 text-xs",
                active ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink"
              )}
            >
              {it.icon}
              {it.label}
              {it.count != null && <span className="text-subtle font-medium num">{it.count}</span>}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      aria-label={label}
      onKeyDown={onKey}
      className={clsx("flex items-center gap-1 border-b border-border overflow-x-auto scrollbar-none", className)}
    >
      {items.map((it) => {
        const active = it.value === value;
        return (
          <button
            key={it.value}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            disabled={it.disabled}
            onClick={() => onChange(it.value)}
            className={clsx(
              "relative inline-flex items-center gap-1.5 font-medium transition-colors whitespace-nowrap -mb-px border-b-2 disabled:opacity-40",
              size === "sm" ? "px-2.5 py-2 text-xs" : "px-3 py-2.5 text-sm",
              active ? "border-brand text-brand-700" : "border-transparent text-muted hover:text-ink hover:border-border-strong"
            )}
          >
            {it.icon}
            {it.label}
            {it.count != null && (
              <span
                className={clsx(
                  "rounded-full px-1.5 text-2xs font-semibold num",
                  active ? "bg-brand-50 text-brand-700" : "bg-surface-sunken text-muted"
                )}
              >
                {it.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Atajo: control segmentado. */
export function SegmentedControl<T extends string = string>(props: Omit<TabsProps<T>, "variant">) {
  return <Tabs {...props} variant="segmented" />;
}
