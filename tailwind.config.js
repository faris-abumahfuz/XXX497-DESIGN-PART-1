/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        botanical: {
          50: '#F8F9FA',
          100: '#dcfce7',
          400: '#52B788',
          500: '#52B788',
          600: '#2D6A4F',
          700: '#2D6A4F',
          800: '#1B4332',
          900: '#1B4332',
        },
        alert: {
          crimson: '#D90429',
        }
      }
    },
  },
  plugins: [],
}