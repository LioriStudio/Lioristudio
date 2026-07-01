import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        paper: "#F8F4EC",
        card: "#FFFDF8",
        ink: "#1E1A17",
        muted: "#7A7168",
        gold: "#C7A46B",
        charcoal: "#111111",
        blush: "#EADFD6"
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Cormorant Garamond", "Playfair Display", "Georgia", "serif"],
        sans: ["var(--font-sans)", "Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        script: ["var(--font-script)", "Great Vibes", "cursive"]
      },
      boxShadow: {
        soft: "0 18px 60px rgba(30, 26, 23, 0.08)",
        card: "0 10px 34px rgba(30, 26, 23, 0.06)"
      },
      opacity: {
        35: "0.35",
        45: "0.45",
        55: "0.55",
        72: "0.72",
        85: "0.85",
        86: "0.86",
        88: "0.88",
        92: "0.92"
      }
    }
  },
  plugins: []
};

export default config;
