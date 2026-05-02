import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#050505",
        paper: "#f5f2ea",
        bone: "#d9d2c3",
        line: "#272727",
        muted: "#8a877f",
        danger: "#d0473e",
        record: "#d8ff63"
      },
      fontFamily: {
        sans: ["var(--font-sans)", "Arial", "sans-serif"]
      },
      letterSpacing: {
        ledger: "0.22em"
      }
    }
  },
  plugins: []
};

export default config;
