/** @type {import('tailwindcss').Config} */
const v = (n) => `rgb(var(--${n}) / <alpha-value>)`
export default {
  darkMode: ['class', '.never-dark'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: v('bg'), card: v('card'), sunk: v('sunk'), ink: v('ink'), muted: v('muted'), line: v('line'),
        brand: v('brand'), navy: v('navy'), sr: v('sr'), accent: v('accent'), ok: v('ok'), warn: v('warn'), bad: v('bad'), violet: v('violet'),
        wa: v('wa'), fb: v('fb'),
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'],
        num: ['Inter', 'system-ui', 'sans-serif'],
      },
      opacity: { 12: '0.12' },
      boxShadow: { soft: '0 1px 2px rgba(16,24,40,.04), 0 1px 3px rgba(16,24,40,.06)', lift: '0 4px 12px -2px rgba(16,24,40,.08), 0 2px 4px -2px rgba(16,24,40,.05)', pop: '0 20px 40px -12px rgba(13,27,46,.28)' },
      keyframes: {
        rise: { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'none' } },
        pop: { from: { opacity: '0', transform: 'scale(.97)' }, to: { opacity: '1', transform: 'none' } },
        slidein: { from: { opacity: '0', transform: 'translateX(16px)' }, to: { opacity: '1', transform: 'none' } },
        sheet: { from: { transform: 'translateY(24px)', opacity: '0' }, to: { transform: 'none', opacity: '1' } },
        drawer: { from: { transform: 'translateX(-100%)' }, to: { transform: 'none' } },
        fade: { from: { opacity: '0' }, to: { opacity: '1' } },
      },
      animation: { rise: 'rise .35s ease-out both', pop: 'pop .18s ease-out both', slidein: 'slidein .3s ease-out both', sheet: 'sheet .22s ease-out both', drawer: 'drawer .22s ease-out both', fade: 'fade .2s ease-out both' },
    },
  },
  plugins: [],
}
