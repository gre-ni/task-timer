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
      },
      animation: {
        "fade-in": "fade-in 0.25s ease both",
        "toast-in": "toast-in 0.2s cubic-bezier(0.16, 1, 0.3, 1) both",
        "toast-out": "toast-out 0.15s ease both",
      },
    },
  },
  plugins: [],
};
