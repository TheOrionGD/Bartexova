/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#f9f9f9',
        surface: {
          DEFAULT: '#ffffff',
          dim: '#dadada',
          container: '#eeeeee',
          high: '#e8e8e8',
          highest: '#e2e2e2'
        },
        'on-surface': '#1b1b1b',
        primary: {
          DEFAULT: '#b60100',
          container: '#e50000',
          hover: '#930100'
        },
        secondary: {
          DEFAULT: '#5e604d',
          container: '#e1e1c9'
        },
        tertiary: {
          DEFAULT: '#0051c6',
          container: '#0068f8'
        },
        outline: '#946e68',
        'outline-variant': '#e9bcb5'
      },
      fontFamily: {
        headline: ['"Plus Jakarta Sans"', 'sans-serif'],
        body: ['"Work Sans"', 'sans-serif'],
        label: ['"Space Grotesk"', 'sans-serif']
      },
      borderRadius: {
        'card': '0.75rem',
        'btn': '0.5rem',
        'container': '1rem'
      }
    },
  },
  plugins: [],
}
