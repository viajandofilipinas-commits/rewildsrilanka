import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function getCarouselImages() {
  const dir = path.resolve(process.cwd(), 'public/uploads/carousel');
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((file) => /\.(jpe?g|png|webp)$/i.test(file))
    .sort()
    .map((file) => `/uploads/carousel/${encodeURIComponent(file)}`);
}

export default defineConfig({
  plugins: [react()],
  define: {
    __HERO_CAROUSEL_FILES__: JSON.stringify(getCarouselImages()),
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:4000',
        changeOrigin: true,
        bypass(req) {
          if (req.url?.startsWith('/uploads/carousel/')) return req.url;
        },
      },
    },
  },
});
