import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        fondo: "#0a0a0a",
        crema: "#e8dcc8",
        dorado: "#c4a35a",
        celeste: "#74acdf",
        tierra: "#a0522d",
        "fondo-card": "#151515",
        "fondo-hover": "#1a1a1a",
        borde: "#2a2a2a",
      },
      fontFamily: {
        display: ["Playfair Display", "Georgia", "serif"],
        body: ["Source Sans 3", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
