import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
  server: {
    proxy: {
      '/api/catalog': {
        target: 'https://musicbrainz.org/ws/2',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/catalog/, ''),
        headers: {
          'User-Agent': 'ReleaseDesk/1.0 (https://musicbrainz.org)',
          Accept: 'application/json',
        },
      },
    },
  },
  preview: {
    proxy: {
      '/api/catalog': {
        target: 'https://musicbrainz.org/ws/2',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/catalog/, ''),
        headers: {
          'User-Agent': 'ReleaseDesk/1.0 (https://musicbrainz.org)',
          Accept: 'application/json',
        },
      },
    },
  },
});
