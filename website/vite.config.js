import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // App.jsx imports the spec from the repo root
  server: { fs: { allow: ['..'] } },
})
