import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["selector", '[data-theme="dark"]'],
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        bg: "var(--bg)",
        panel: "var(--panel)",
        hero: "var(--hero)",
        card: "var(--card)",
        line: "var(--line)",
        fg: "var(--fg)",
        muted: "var(--muted)",
        accent: "var(--accent)",
        "accent-fg": "var(--accent-fg)",
        "accent-soft": "var(--accent-soft)",
        seg: "var(--seg)",
        thumb: "var(--thumb)",
        danger: "var(--danger)",
        up: "var(--up)",
        down: "var(--down)",
        field: "var(--field)",
        c2: "var(--c2)",
        c3: "var(--c3)",
        c4: "var(--c4)",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-space-grotesk)", "var(--font-inter)", "sans-serif"],
      },
      boxShadow: {
        pf: "var(--shadow)",
      },
    },
  },
  plugins: [],
};

export default config;
