/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#e7f8ee',
          100: '#d1f2df',
          200: '#a7e4c1',
          500: '#16a34a',
          600: '#00a63e',
          700: '#008a34',
        },
      },
    },
  },
  plugins: [],
};
