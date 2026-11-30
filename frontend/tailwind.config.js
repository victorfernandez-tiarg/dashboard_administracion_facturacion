/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "Segoe UI", "system-ui", "Arial", "sans-serif"],
      },
      colors: {
        // Identidad: índigo. `brand` y `brand-dark` se mantienen por compatibilidad.
        brand: {
          DEFAULT: "#6366f1",
          dark: "#4f46e5",
          50: "#eef2ff",
          100: "#e0e7ff",
          200: "#c7d2fe",
          300: "#a5b4fc",
          400: "#818cf8",
          500: "#6366f1",
          600: "#4f46e5",
          700: "#4338ca",
          800: "#3730a3",
          900: "#312e81",
        },
        // Superficies
        surface: {
          DEFAULT: "#f6f8fb", // fondo de página
          raised: "#ffffff", // cards
          sunken: "#eef2f7", // celdas/zonas hundidas
        },
        sidebar: { DEFAULT: "#0f172a", hover: "#1e293b", line: "#1e293b" },
        // Bordes
        border: { DEFAULT: "#e2e8f0", strong: "#cbd5e1" },
        // Texto
        ink: { DEFAULT: "#0f172a", soft: "#334155" },
        muted: "#64748b",
        subtle: "#94a3b8",
        // Estados (siempre con ícono/etiqueta, nunca solo color)
        success: { DEFAULT: "#059669", soft: "#ecfdf5", line: "#a7f3d0", ink: "#047857" },
        warning: { DEFAULT: "#d97706", soft: "#fffbeb", line: "#fde68a", ink: "#b45309" },
        danger: { DEFAULT: "#dc2626", soft: "#fef2f2", line: "#fecaca", ink: "#b91c1c" },
        info: { DEFAULT: "#2563eb", soft: "#eff6ff", line: "#bfdbfe", ink: "#1d4ed8" },
      },
      opacity: { 8: "0.08", 15: "0.15", 35: "0.35", 65: "0.65" },
      borderRadius: { xl: "0.75rem", "2xl": "1rem" },
      boxShadow: {
        card: "0 1px 2px 0 rgb(15 23 42 / 0.04), 0 1px 3px 0 rgb(15 23 42 / 0.04)",
        "card-hover": "0 4px 12px -2px rgb(15 23 42 / 0.08), 0 2px 4px -2px rgb(15 23 42 / 0.05)",
        pop: "0 12px 32px -8px rgb(15 23 42 / 0.18), 0 4px 8px -4px rgb(15 23 42 / 0.08)",
        drawer: "-12px 0 40px -12px rgb(15 23 42 / 0.25)",
      },
      fontSize: { "2xs": ["0.6875rem", { lineHeight: "1rem" }] },
      keyframes: {
        "slide-in-right": { from: { transform: "translateX(100%)" }, to: { transform: "translateX(0)" } },
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "pop-in": { from: { opacity: "0", transform: "translateY(-4px) scale(0.98)" }, to: { opacity: "1", transform: "none" } },
      },
      animation: {
        "slide-in-right": "slide-in-right 220ms cubic-bezier(0.22, 1, 0.36, 1)",
        "fade-in": "fade-in 150ms ease-out",
        "pop-in": "pop-in 140ms ease-out",
      },
    },
  },
  plugins: [],
};
