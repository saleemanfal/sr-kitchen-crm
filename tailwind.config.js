/** @type {import('tailwindcss').Config} */
const v = (n) => `rgb(var(--${n}) / <alpha-value>)`
export default {
  darkMode: ['class', '.never-dark'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: v('bg'), card: v('card'), sunk: v('sunk'), ink: v('ink'), muted: v('muted'), line: v('line'),
        brand: v('brand'), accent: v('accent'), ok: v('ok'), warn: v('warn'), bad: v('bad'), violet: v('violet'),
        wa: v('wa'), fb: v('fb'),
      },
      fontFamily: {
        sans: ['Manrope', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'],
        num: ['"Bricolage Grotesque"', 'Manrope', 'sans-serif'],
      },
      opacity: { 12: '0.12' },
    },
  },
  plugins: [],
}
