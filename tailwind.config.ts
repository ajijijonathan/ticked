import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          '"SF Pro Display"',
          '"SF Pro Text"',
          '"Segoe UI"',
          "Inter",
          "Roboto",
          "sans-serif",
        ],
        serif: [
          '"Iowan Old Style"',
          '"Apple Garamond"',
          '"Palatino Linotype"',
          "Georgia",
          "serif",
        ],
        mono: [
          '"SF Mono"',
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Monaco",
          "Consolas",
          "monospace",
        ],
      },
      colors: {
        paper: {
          DEFAULT: "#F5F2EB",
          elevated: "#FCFBF8",
          muted: "#EAE5DA",
        },
        obsidian: {
          DEFAULT: "#0C0B0A",
          elevated: "#141311",
          card: "#191715",
          border: "#272420",
        },
        ink: {
          DEFAULT: "#171614",
          soft: "#57534E",
          muted: "#8C857B",
        },
        ember: {
          50: "#FDF3EF",
          100: "#FAE3D9",
          200: "#F4C2AE",
          400: "#E8734A",
          500: "#D95D39",
          600: "#C24A28",
          700: "#9E391D",
        },
        sage: {
          50: "#EFF6F2",
          500: "#2E7D63",
          400: "#4EA688",
        },
      },
      boxShadow: {
        "atelier-xs": "0 1px 2px rgba(23, 22, 20, 0.05)",
        "atelier-sm":
          "0 1px 2px rgba(23, 22, 20, 0.04), 0 6px 20px -6px rgba(23, 22, 20, 0.07)",
        "atelier-md":
          "0 2px 4px rgba(23, 22, 20, 0.04), 0 18px 40px -12px rgba(23, 22, 20, 0.11)",
        "atelier-lg":
          "0 4px 10px rgba(23, 22, 20, 0.05), 0 32px 64px -16px rgba(23, 22, 20, 0.16)",
        "obsidian-card":
          "inset 0 1px 0 rgba(250, 246, 240, 0.07), 0 16px 40px -14px rgba(0, 0, 0, 0.65)",
        "ember-glow":
          "0 2px 6px rgba(217, 93, 57, 0.28), 0 12px 28px -6px rgba(217, 93, 57, 0.42)",
      },
      keyframes: {
        "aurora-drift-1": {
          "0%, 100%": {
            transform: "translate3d(0%, 0%, 0) scale(1) rotate(0deg)",
          },
          "33%": {
            transform: "translate3d(8%, -6%, 0) scale(1.08) rotate(8deg)",
          },
          "66%": {
            transform: "translate3d(-5%, 7%, 0) scale(0.95) rotate(-6deg)",
          },
        },
        "aurora-drift-2": {
          "0%, 100%": {
            transform: "translate3d(0%, 0%, 0) scale(1) rotate(0deg)",
          },
          "33%": {
            transform: "translate3d(-9%, 8%, 0) scale(1.1) rotate(-10deg)",
          },
          "66%": {
            transform: "translate3d(6%, -5%, 0) scale(0.94) rotate(7deg)",
          },
        },
        "aurora-drift-3": {
          "0%, 100%": {
            transform: "translate3d(0%, 0%, 0) scale(1)",
          },
          "50%": {
            transform: "translate3d(6%, 6%, 0) scale(1.12)",
          },
        },
        "rise-in": {
          "0%": { opacity: "0", transform: "translateY(10px) scale(0.985)" },
          "100%": { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "slide-in-right": {
          "0%": { opacity: "0", transform: "translateX(1.25rem) scale(0.97)" },
          "100%": { opacity: "1", transform: "translateX(0) scale(1)" },
        },
        "fade-in": {
          "0%": { opacity: "0", transform: "scale(0.975) translateY(4px)" },
          "100%": { opacity: "1", transform: "scale(1) translateY(0)" },
        },
        "check-draw": {
          "0%": { strokeDashoffset: "24" },
          "100%": { strokeDashoffset: "0" },
        },
        "ring-burst": {
          "0%": { transform: "scale(0.85)", opacity: "0.7" },
          "100%": { transform: "scale(1.85)", opacity: "0" },
        },
        "shimmer-sweep": {
          "0%": { transform: "translateX(-120%) skewX(-18deg)" },
          "100%": { transform: "translateX(220%) skewX(-18deg)" },
        },
        "cursor-blink": {
          "0%, 18%": { opacity: "1", transform: "translateY(0.08em) scaleY(1)" },
          "50%, 62%": {
            opacity: "0.08",
            transform: "translateY(0.08em) scaleY(0.92)",
          },
          "88%, 100%": {
            opacity: "1",
            transform: "translateY(0.08em) scaleY(1)",
          },
        },
        "float-slow": {
          "0%, 100%": { transform: "translate3d(0, 0, 0)" },
          "50%": { transform: "translate3d(0, -6px, 0)" },
        },
      },
      animation: {
        "aurora-1": "aurora-drift-1 22s ease-in-out infinite",
        "aurora-2": "aurora-drift-2 27s ease-in-out infinite",
        "aurora-3": "aurora-drift-3 19s ease-in-out infinite",
        "rise-in": "rise-in 0.42s cubic-bezier(0.22, 1, 0.36, 1) both",
        "slide-in-right":
          "slide-in-right 0.28s cubic-bezier(0.22, 1, 0.36, 1) both",
        "fade-in": "fade-in 0.24s cubic-bezier(0.22, 1, 0.36, 1) both",
        "check-draw": "check-draw 0.28s cubic-bezier(0.65, 0, 0.35, 1) forwards",
        "ring-burst": "ring-burst 0.45s cubic-bezier(0.22, 1, 0.36, 1) forwards",
        "cursor-blink": "cursor-blink 1.15s cubic-bezier(0.4, 0, 0.2, 1) infinite",
        "float-slow": "float-slow 7s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
