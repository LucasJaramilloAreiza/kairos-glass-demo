import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vistas previas fuera del índice de Google: la demo de Vercel y las ramas que no son main en Cloudflare Pages.
// En local, en Lighthouse y en producción la página es indexable.
const env = process.env;
const noIndexar = env.VERCEL === '1' || (!!env.CF_PAGES && env.CF_PAGES_BRANCH !== 'main') || env.NO_INDEXAR === '1';

export default defineConfig({
  plugins: [react()],
  define: { __NO_INDEXAR__: JSON.stringify(noIndexar) },
  ssgOptions: {
    dirStyle: 'nested',
    formatting: 'none',
  },
});
