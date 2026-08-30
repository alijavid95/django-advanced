import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Anything the app requests at /api/... is forwarded to Django in dev,
    // so the browser never sees a cross-origin request (no CORS headaches).
    proxy: {
      '/api': {
        target: process.env.VITE_DJANGO_ORIGIN || 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    // Django will serve these files, so emit predictable asset paths.
    assetsDir: 'assets',
    rollupOptions: {
      output: {
        // three.js barely changes; splitting it out means a code edit only
        // invalidates the small app chunk in the browser cache.
        manualChunks: {
          three: ['three'],
          react: ['react', 'react-dom'],
        },
      },
    },
  },
})
