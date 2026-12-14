import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#090A0F",
        surface: "#11131A",
        elevated: "#181B26",
        line: "#1E2230",
        "line-strong": "#2A3042",
        fg: "#F1F5F9",
        muted: "#94A3B8",
        dim: "#64748B",
        bull: { DEFAULT: "#10B981", strong: "#059669" },
        bear: { DEFAULT: "#EF4444", strong: "#DC2626" },
        warn: "#F59E0B",
        brand: "#3B82F6",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      fontSize: {
        "2xs": ["0.6875rem", { lineHeight: "1rem" }],
      },
      keyframes: {
        "flash-up": {
          "0%": { backgroundColor: "rgba(16,185,129,0.35)" },
          "100%": { backgroundColor: "transparent" },
        },
        "flash-down": {
          "0%": { backgroundColor: "rgba(239,68,68,0.35)" },
          "100%": { backgroundColor: "transparent" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
        "slide-in-right": {
          "0%": { transform: "translateX(100%)" },
          "100%": { transform: "translateX(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0", transform: "translateY(-4px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
      },
      animation: {
        "flash-up": "flash-up 600ms ease-out",
        "flash-down": "flash-down 600ms ease-out",
        shimmer: "shimmer 1.6s infinite",
        "slide-in-right": "slide-in-right 220ms cubic-bezier(0.32,0.72,0,1)",
        "fade-in": "fade-in 240ms ease-out",
        marquee: "marquee 60s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
