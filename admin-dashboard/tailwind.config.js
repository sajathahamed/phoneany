/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#10B981',
        secondary: '#3B82F6',
        background: '#0D1117',
        surface: '#1F2937',
        surfaceLight: '#374151',
      },
    },
  },
  plugins: [],
}
