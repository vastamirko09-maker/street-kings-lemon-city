import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: { ink: "#070709", ink2: "#0D0D12", volt: "#8B5CF6", neon: "#A855F7", bone: "#E9E7EE", steel: "#8E8C9A" },
      fontFamily: { display: ["var(--font-display)", "Impact", "sans-serif"], body: ["var(--font-body)", "system-ui", "sans-serif"] },
      boxShadow: { glow: "0 0 40px -8px rgba(168,85,247,.55)" },
    },
  },
  plugins: [],
};
export default config;
