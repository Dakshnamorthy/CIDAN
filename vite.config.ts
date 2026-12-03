import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/cidan-agent': {
        target: 'https://virtusa-agent.onrender.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/cidan-agent/, ''),
      },
    },
  },
})
