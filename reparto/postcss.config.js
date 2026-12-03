import tailwindcss from 'tailwindcss'
import autoprefixer from 'autoprefixer'

/** PostCSS para que Vite procese index.css con Tailwind 3.x */
export default {
  plugins: [tailwindcss, autoprefixer],
}