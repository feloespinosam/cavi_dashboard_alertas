import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const LOCAL_API_PROXY = {
  '/api': {
    target: 'http://127.0.0.1:8000',
    changeOrigin: true,
  },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Lee el único .env del proyecto desde la raíz del repositorio.
  envDir: '..',
  server: {
    proxy: LOCAL_API_PROXY,
  },
  preview: {
    proxy: LOCAL_API_PROXY,
  },
})
