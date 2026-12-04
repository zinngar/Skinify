import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: '/Skinify/',
  // three.js (the 3D preview) is one ~520 kB chunk on its own; it loads after the editor
  build: { chunkSizeWarningLimit: 600 },
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: ['.com'],
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: ['.com'],
  }
})
