/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#0F172A',
        card: '#1E293B',
        profit: '#22C55E',
        loss: '#EF4444',
        primary: '#3B82F6',
      },
      borderRadius: {
        DEFAULT: '12px',
      }
    },
  },
  plugins: [],
}