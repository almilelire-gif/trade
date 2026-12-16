import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Paleta "Grafito": grises neutros, verde azulado / rojo de mercado y un único azul de acción.
        canvas: "#0F1116",
        surface: "#161A22",
        elevated: "#1C212B",
        hover: "#232836",
        line: "#262B36",
        "line-strong": "#2C3240",
        "line-soft": "#222733",
        fg: "#D7DAE0",
        strong: "#FFFFFF",
        soft: "#B4B9C4",
        muted: "#8B919E",
        dim: "#6E7583",
        bull: { DEFAULT: "#22AB94", strong: "#089981" },
        bear: { DEFAULT: "#F7525F", strong: "#F23645" },
        warn: "#F2A134",
        brand: { DEFAULT: "#2B63E8", hover: "#2457D1", text: "#6C95F5" },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      // Esquinas suaves, de red social: tarjetas 12-16 px, botones en píldora.
      borderRadius: {
        sm: "3px",
        DEFAULT: "5px",
        md: "8px",
        lg: "10px",
        xl: "12px",
        "2xl": "16px",
        "3xl": "22px",
      },
      fontSize: {
        "2xs": ["0.6875rem", { lineHeight: "1rem" }],
      },
      keyframes: {
        "flash-up": {
          "0%": { backgroundColor: "rgba(8,153,129,0.35)" },
          "100%": { backgroundColor: "transparent" },
        },
        "flash-down": {
          "0%": { backgroundColor: "rgba(242,54,69,0.35)" },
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
