// The palette of the guest page at /menu: the website's paper, green and brass
// (site/src/listing.css). The staff screen at /admin keeps tailwind.config.js.
// The class names in src/qr/menu/ stay as they were, so "ink" is the ground a
// thing stands on, "cream" what is written on it and "gold" the accent.
import base from "./tailwind.config.js";

const tone = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./menu/index.html", "./src/qr/menu/**/*.jsx", "./src/qr/shared/**/*.jsx"],
  theme: {
    // Faint text and thin lines need more ink on paper than they did on black.
    opacity: { 0: "0", 5: ".1", 10: ".24", 15: ".32", 20: ".38", 25: ".44", 30: ".55", 40: ".72", 45: ".76", 50: ".78", 55: ".8", 60: ".82", 70: ".88", 80: ".94", 90: ".97", 95: ".98", 100: "1" },
    extend: {
      ...base.theme.extend,
      colors: {
        ink: { 950: tone("ground"), 900: tone("sheet") },
        cream: { 50: tone("text"), 100: tone("text") },
        gold: { 100: tone("brass"), 200: tone("brass"), 300: tone("line") },
        sage: { 100: tone("good"), 200: tone("good"), 300: tone("good"), 500: tone("good") },
        red: { 300: tone("bad"), 950: tone("bad-ground") },
      },
      fontFamily: {
        display: ["Cormorant", "Georgia", "serif"],
        sans: ["Manrope", "Arial", "sans-serif"],
      },
    },
  },
  plugins: [],
};
