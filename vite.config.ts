import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages serves the site from /mart-mela/
export default defineConfig({
  base: './',
  plugins: [react()],
})
