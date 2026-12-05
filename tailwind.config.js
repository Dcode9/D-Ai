/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}", "./scripts/**/*.js"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        canvas: "#121211",
        surface: "#191817",
        "surface-2": "#22211F",
        "surface-3": "#2C2A27",
        accent: "#C89B54",
        "accent-hover": "#D6AD69",
        ink: "#121211",
        "ink-2": "#191817",
        cream: "#EAE6DF",
        muted: "#A6A095",
        gold: "#C89B54",
        "gold-2": "#D6AD69",
      },
      fontFamily: {
        sans: ['"Geist"', "-apple-system", "BlinkMacSystemFont", '"Segoe UI"', "sans-serif"],
        display: ['"Geist"', "-apple-system", "BlinkMacSystemFont", '"Segoe UI"', "sans-serif"],
        body: ['"Geist"', "-apple-system", "BlinkMacSystemFont", '"Segoe UI"', "sans-serif"],
        mono: ['"Geist Mono"', "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
    },
  },
  plugins: [],
};
