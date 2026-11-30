import { useEffect, useRef, useId } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import clsx from "clsx";
import { X } from "lucide-react";

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  /** Texto chico arriba del título (p. ej. "Detalle mensual"). */
  eyebrow?: ReactNode;
  title?: ReactNode;
  subtitle?: ReactNode;
  /** Controles en el header, a la izquierda del botón cerrar. */
  actions?: ReactNode;
  /** sm 420px · md 520px (default) · lg 720px. */
  width?: "sm" | "md" | "lg";
  /** Pie fijo (botones). */
  footer?: ReactNode;
  children?: ReactNode;
  className?: string;
}

const widths = { sm: "max-w-[420px]", md: "max-w-[520px]", lg: "max-w-[720px]" };

/**
 * Panel lateral derecho con overlay. Cierra con Escape, clic en overlay o botón X.
 * role="dialog" + aria-modal, bloquea scroll del body y devuelve el foco al cerrar.
 */
export function Drawer({
  open, onClose, eyebrow, title, subtitle, actions, width = "md", footer, children, className,
}: DrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onCloseRef.current();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.({ preventScroll: true });
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-ink/30 backdrop-blur-[1px] animate-fade-in" onClick={onClose} aria-hidden />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        className={clsx(
          "absolute inset-y-0 right-0 w-full bg-white shadow-drawer border-l border-border flex flex-col animate-slide-in-right",
          widths[width],
          className
        )}
      >
        <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-4 border-b border-border shrink-0">
          <div className="min-w-0">
            {eyebrow && <p className="text-2xs text-muted uppercase tracking-wider font-semibold">{eyebrow}</p>}
            {title && <h3 id={titleId} className="text-lg font-bold text-ink mt-0.5 leading-snug">{title}</h3>}
            {subtitle && <div className="text-sm text-muted mt-0.5">{subtitle}</div>}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {actions}
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Cerrar panel"
              title="Cerrar (Esc)"
              className="text-muted hover:text-ink p-1.5 rounded-lg hover:bg-surface-sunken transition-colors"
            >
              <X size={18} />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
        {footer && <div className="px-5 py-3 border-t border-border shrink-0">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}
