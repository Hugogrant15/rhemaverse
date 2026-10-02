/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        studio: {
          950: '#0a0b0e',
          900: '#101217',
          850: '#14171f',
          800: '#1a1e28',
          700: '#262c3a',
          600: '#384256',
        },
        brand: {
          gold: '#eab308',
          amber: '#f59e0b',
          cyan: '#06b6d4',
          emerald: '#10b981',
          rose: '#f43f5e'
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        cinzel: ['Cinzel', 'serif'],
        display: ['Outfit', 'sans-serif']
      }
    },
  },
  plugins: [],
}
