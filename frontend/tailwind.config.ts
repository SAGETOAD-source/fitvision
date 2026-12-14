import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        "bg-base": "#000000",
        surface: "#0B0B0C",
        "surface-elevated": "#131314",
        brand: "#6D001A",
        "brand-hover": "#851630",
        accent: "#FF4D6D",
        "text-muted": "#C1BEC2",
        "border-subtle": "#29282C",
        "primary-container": "#6D001A",
        "primary-container-hover": "#851630",
        "signal-rose": "#FF4D6D",
        "surface-dark": "#0B0B0C",
        "surface-card": "#131314",
        "surface-container": "#201F20",
        "card-border": "#29282C",
        "on-surface-variant": "#C1BEC2",
      },
      borderRadius: {
        panel: "1.25rem",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "Inter", "-apple-system", "sans-serif"],
        headline: ["var(--font-montserrat)", "Montserrat", "sans-serif"],
        display: [
          "var(--font-display)",
          "var(--font-montserrat)",
          "Montserrat",
          "sans-serif",
        ],
        serif: ["var(--font-lora)", "Lora", "serif"],
      },
    },
  },
  plugins: [],
};
export default config;


