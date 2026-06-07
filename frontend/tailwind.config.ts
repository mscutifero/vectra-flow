import type { Config } from "tailwindcss";

export default {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { 50:"var(--brand-50)",100:"var(--brand-100)",200:"var(--brand-200)",300:"var(--brand-300)",400:"var(--brand-400)",500:"var(--brand-500)",600:"var(--brand-600)",700:"var(--brand-700)",800:"var(--brand-800)",900:"var(--brand-900)" },
        mint: { 50:"var(--mint-50)",100:"var(--mint-100)",200:"var(--mint-200)",300:"var(--mint-300)",400:"var(--mint-400)",500:"var(--mint-500)",600:"var(--mint-600)" },
        canvas:"var(--bg-canvas)", surface:"var(--bg-surface)", subtle:"var(--bg-subtle)", muted:"var(--bg-muted)",
        fg:{ DEFAULT:"var(--fg-primary)", secondary:"var(--fg-secondary)", tertiary:"var(--fg-tertiary)", brand:"var(--fg-brand)" },
        border:{ subtle:"var(--border-subtle)", DEFAULT:"var(--border-default)", strong:"var(--border-strong)" },
        success:{ 50:"var(--success-50)",500:"var(--success-500)",600:"var(--success-600)" },
        warning:{ 50:"var(--warning-50)",500:"var(--warning-500)",600:"var(--warning-600)" },
        error:{ 50:"var(--error-50)",500:"var(--error-500)",600:"var(--error-600)" },
        info:{ 50:"var(--info-50)",500:"var(--info-500)",600:"var(--info-600)" },
      },
      fontFamily: { sans:["var(--font-sans)"], mono:["var(--font-mono)"] },
      borderRadius: { none:"0px", sm:"0px", md:"0px", lg:"0px", xl:"0px", "2xl":"0px", "3xl":"0px", full:"0px" },
      boxShadow: { xs:"var(--shadow-xs)", sm:"var(--shadow-sm)", md:"var(--shadow-md)", lg:"var(--shadow-lg)", focus:"var(--shadow-focus)" },
      maxWidth: { content:"1240px" },
    },
  },
  plugins: [],
} satisfies Config;
