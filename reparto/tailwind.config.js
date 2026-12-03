/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        teal: {
          DEFAULT: '#008080',
          deep: '#006666',
          500: '#008080',
        },
        coral: {
          DEFAULT: '#FF7F50',
          deep: '#E86A3C',
          500: '#FF7F50',
          600: '#E86A3C',
        },
        orange: {
          DEFAULT: '#FFA500',
          500: '#FFA500',
        },
        naranja: {
          DEFAULT: '#FFA500',
          500: '#FFA500',
        },
        green: {
          DEFAULT: '#3CB371',
        },
        navy: '#0B1F2A',
        ink: {
          DEFAULT: '#14242C',
          soft: '#3A4F58',
        },
        muted: '#6B7F86',
        paper: {
          DEFAULT: '#F4F8F8',
          2: '#E4EEEF',
        },
        surface: {
          DEFAULT: 'rgba(255, 255, 255, 0.82)',
          solid: '#FFFFFF',
        },
        line: 'rgba(11, 31, 42, 0.1)',
        forest: {
          DEFAULT: '#008080',
          deep: '#006666',
        },
        sage: '#5AA8A8',
        mint: '#C5E6E4',
        amber: {
          DEFAULT: '#FFA500',
          soft: '#FFE8CC',
        },
        rose: '#D64545',
        ok: '#3CB371',
        brand: {
          teal: '#008080',
          coral: '#FF7F50',
          orange: '#FFA500',
          green: '#3CB371',
        },
      },
      fontFamily: {
        display: ['Outfit', 'system-ui', 'sans-serif'],
        body: ['Outfit', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        brand: '18px',
        'brand-sm': '12px',
      },
      boxShadow: {
        brand: '0 18px 50px rgba(11, 31, 42, 0.1)',
      },
      spacing: {
        dock: '4.65rem',
      },
      transitionTimingFunction: {
        brand: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
}