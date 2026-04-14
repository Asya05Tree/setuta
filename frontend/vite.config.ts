import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api/vseazs': {
        target: 'https://vseazs.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/vseazs/, ''),
        headers: {
          Referer: 'https://vseazs.com/',
        },
      },
    },
  },
})
