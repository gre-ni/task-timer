/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "var(--canvas)",
        surface: "var(--surface)",
        raised: "var(--raised)",
        line: "var(--line)",
        "line-strong": "var(--line-strong)",
        ink: "var(--ink)",
        muted: "var(--muted)",
        faint: "var(--faint)",
        primary: "var(--primary)",
        "primary-fg": "var(--primary-fg)",
        danger: "var(--danger)",
        "danger-hover": "var(--danger-hover)",
        "danger-on-ink": "var(--danger-on-ink)",
      },
      fontFamily: {
        sans: [
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Helvetica",
          "Arial",
          "sans-serif",
        ],
        mono: ["'SF Mono'", "ui-monospace", "Menlo", "monospace"],
      },
      borderRadius: {
        lg: "12px",
        xl: "16px",
        "2xl": "20px",
      },
      boxShadow: {
        soft: "0 1px 2px rgba(30,27,24,0.04), 0 6px 20px rgba(30,27,24,0.05)",
        lift: "0 2px 4px rgba(30,27,24,0.05), 0 12px 32px rgba(30,27,24,0.08)",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0", transform: "translateY(4px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "toast-in": {
          from: { opacity: "0", transform: "translateY(8px) scale(0.98)" },
          to: { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "toast-out": {
          from: { opacity: "1" },
          to: { opacity: "0", transform: "translateY(4px)" },
        },
        "overlay-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "overlay-out": {
          from: { opacity: "1" },
          to: { opacity: "0" },
        },
        // The centring translate has to be carried through every frame —
        // animating `transform` would otherwise drop it and the dialog would
        // fly in from the bottom-right corner.
        "dialog-in": {
          from: { opacity: "0", transform: "translate(-50%, -48%) scale(0.97)" },
          to: { opacity: "1", transform: "translate(-50%, -50%) scale(1)" },
        },
        "dialog-out": {
          from: { opacity: "1", transform: "translate(-50%, -50%) scale(1)" },
          to: { opacity: "0", transform: "translate(-50%, -49%) scale(0.98)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.25s ease both",
        "toast-in": "toast-in 0.2s cubic-bezier(0.16, 1, 0.3, 1) both",
        "toast-out": "toast-out 0.15s ease both",
        "overlay-in": "overlay-in 0.18s ease both",
        "overlay-out": "overlay-out 0.14s ease both",
        "dialog-in": "dialog-in 0.18s cubic-bezier(0.16, 1, 0.3, 1) both",
        "dialog-out": "dialog-out 0.14s ease both",
      },
    },
  },
  plugins: [],
};
