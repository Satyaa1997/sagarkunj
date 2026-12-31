import { existsSync } from 'node:fs';
import path from 'node:path';
import tailwind from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

// API_PROXY and WEB_PORT come from client/.env or the command line, for when ports 5000 or 5173 are already taken.
// They are read here only and never reach the browser.
const env = loadEnv('development', import.meta.dirname, ['API_PROXY', 'WEB_PORT']);
const api = env.API_PROXY ?? 'http://localhost:5000';
const proxy = { '/api': api, '/uploads': api };

/** `vite preview` answers like the Nginx setup: the prerendered file per page, the empty shell for /admin, 404.html otherwise. */
const previewLikeNginx: Plugin = {
  name: 'preview-like-nginx',
  configurePreviewServer(server) {
    const dist = path.resolve(import.meta.dirname, 'dist');
    server.middlewares.use((req, _res, next) => {
      const [page = '/', query] = (req.url ?? '/').split('?');
      if (!/^\/(api|uploads)\//.test(page) && !path.extname(page)) {
        const name = page.replace(/\/+$/, '');
        const file = /^\/admin(\/|$)/.test(name) ? '/app.html' : ['', '/about', '/gallery', '/contact', '/privacy-policy', '/terms-and-conditions', '/disclaimer'].includes(name) && existsSync(path.join(dist, name, 'index.html')) ? `${name}/index.html` : '/404.html';
        req.url = file + (query ? `?${query}` : '');
      }
      next();
    });
  },
};

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react(), tailwind(), previewLikeNginx],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
  server: { port: Number(env.WEB_PORT ?? 5173), strictPort: true, proxy },
  preview: { port: Number(env.WEB_PORT ?? 5173), strictPort: true, proxy },
  build: {
    chunkSizeWarningLimit: 950,
    copyPublicDir: !isSsrBuild,
    rollupOptions: isSsrBuild ? {} : {
      output: {
        manualChunks: (id) => {
          // Shared helpers belong with the code every page needs. Left alone, they pull Three.js into every page.
          if (/preload-helper|commonjsHelpers/.test(id)) return 'vendor';
          if (/node_modules[\\/](gsap|@gsap|motion|framer-motion|motion-dom|motion-utils)[\\/]/.test(id)) return 'animation';
          if (/node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom|@tanstack|axios)[\\/]/.test(id)) return 'vendor';
        },
      },
    },
  },
  ssr: { noExternal: ['gsap', '@gsap/react'] },
  test: { environment: 'jsdom', globals: true, setupFiles: ['./tests/setup.ts'], include: ['tests/**/*.test.tsx'], css: false },
}));
