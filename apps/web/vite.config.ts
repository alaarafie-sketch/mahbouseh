import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // Relative addresses, so the same build works on GitHub Pages, Cloudflare or inside a native app.
  base: './',
});
