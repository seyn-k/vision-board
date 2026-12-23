import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // Relative paths let the build run from any address, including a GitHub Pages subfolder.
  base: './',
  plugins: [react(), tailwindcss()],
  server: { port: 5199, strictPort: true },
  build: { chunkSizeWarningLimit: 900 },
})
