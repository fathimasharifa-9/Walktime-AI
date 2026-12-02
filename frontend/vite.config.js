import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

const BACKEND = process.env.VITE_BACKEND_PROXY || 'http://127.0.0.1:8000'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  server: {
    port: 5173,
    // Proxy API + generated images to FastAPI so the frontend never hardcodes the backend host.
    proxy: {
      '/api': BACKEND,
      '/generated': BACKEND,
    },
  },
})
