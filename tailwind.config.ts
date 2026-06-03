import type { Config } from "tailwindcss";
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: { extend: {
    colors: {
      ink: { DEFAULT: "#07100E", 200: "#0B1715", 100: "#0F201C", 50: "#142824" },
      paper: { DEFAULT: "#F2EFE6", 2: "#9AA6A2", 3: "#5E6B68" },
      teal: "#00E5C3", warn: "#F2C14E", neg: "#E26D6D",
    },
    fontFamily: {
      sans: ['"DM Sans"', "system-ui", "sans-serif"],
      serif: ['"DM Serif Display"', "Georgia", "serif"],
      mono: ['"DM Mono"', "monospace"],
    },
  } },
  plugins: [],
} satisfies Config;
