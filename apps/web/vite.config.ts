import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // Relative addresses, so the same build works on GitHub Pages, Cloudflare or inside a native app.
  base: './',
  // While editing, online rooms come from `npm run rooms` in another window.
  server: { proxy: { '/api': { target: 'http://localhost:8787', ws: true } } },
});
