/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#050c0d",
          900: "#081416",
          800: "#061217",
          700: "#0b191b",
          600: "#0e1f22",
          500: "#112529",
          400: "#1a3439",
        },
        mint: {
          50: "#dcffe5",
          100: "#c8ffd9",
          200: "#98feb8",
          500: "#5eff88",
          600: "#55e57a",
          700: "#2fbf5a",
        },
        fog: {
          300: "#8fa59b",
          400: "#6b8176",
          500: "#536f74",
          600: "#3a6063",
        },
        alert: "#ff3b4a",
        warn: "#fbbf24",
      },
      fontFamily: {
        sans: ['"Inter Tight Variable"', "Inter Tight", "system-ui", "sans-serif"],
        display: ['"Inter Tight Variable"', "Inter Tight", "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono Variable"', "JetBrains Mono", "ui-monospace", "monospace"],
      },
      fontSize: {
        eyebrow: ["11px", { lineHeight: "1.1", letterSpacing: "0.08em" }],
        "display-xl": ["clamp(44px, 6.4vw, 104px)", { lineHeight: "0.92", letterSpacing: "-0.045em" }],
        "display-lg": ["clamp(36px, 4.4vw, 68px)", { lineHeight: "0.95", letterSpacing: "-0.04em" }],
        "display-md": ["clamp(28px, 3.2vw, 48px)", { lineHeight: "1", letterSpacing: "-0.035em" }],
        "display-sm": ["clamp(22px, 2.2vw, 32px)", { lineHeight: "1.05", letterSpacing: "-0.03em" }],
        stat: ["clamp(48px, 6vw, 96px)", { lineHeight: "0.9", letterSpacing: "-0.06em" }],
      },
      borderRadius: {
        btn: "12px",
        card: "24px",
      },
      borderColor: {
        line: "rgba(152, 254, 184, 0.1)",
        "line-strong": "rgba(152, 254, 184, 0.22)",
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(94,255,136,0.35), 0 0 32px -4px rgba(94,255,136,0.45)",
        "glow-sm": "0 0 18px -4px rgba(94,255,136,0.55)",
        card: "0 1px 0 0 rgba(255,255,255,0.04) inset, 0 24px 48px -24px rgba(0,0,0,0.6)",
      },
      transitionTimingFunction: {
        "out-expo": "cubic-bezier(.23,1,.32,1)",
      },
      keyframes: {
        marquee: { from: { transform: "translateX(0)" }, to: { transform: "translateX(-50%)" } },
        blink: { "0%,49%": { opacity: "1" }, "50%,100%": { opacity: "0.15" } },
        caret: { "0%,49%": { opacity: "1" }, "50%,100%": { opacity: "0" } },
        scan: { from: { transform: "translateY(-100%)" }, to: { transform: "translateY(100%)" } },
      },
      animation: {
        marquee: "marquee 40s linear infinite",
        blink: "blink 1.2s steps(1) infinite",
        caret: "caret 1s steps(1) infinite",
        scan: "scan 6s linear infinite",
      },
    },
  },
  plugins: [],
};
