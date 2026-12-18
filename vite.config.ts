import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const env = process.env;
// Dónde vive esta copia: la imagen para compartir debe abrir aunque kairosglass.com aún no apunte aquí
// (la demo de Vercel o una rama de Cloudflare). El canonical sigue siendo kairosglass.com.
const urlPublica = env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`
  : env.CF_PAGES && env.CF_PAGES_BRANCH !== 'main' && env.CF_PAGES_URL ? env.CF_PAGES_URL
  : env.URL_PUBLICA || '';
// Panel con servidor (eventos en Upstash + inicio de sesión con Google) en todo build publicado.
// En local y en las pruebas, sin servidor, el panel lee solo este navegador.
const panelRemoto = env.VERCEL === '1' || !!env.CF_PAGES || env.PANEL_REMOTO === '1';
// Vistas previas fuera del índice de Google: la demo de Vercel y las ramas que no son main en Cloudflare Pages.
// En local, en Lighthouse y en producción la página es indexable.
const noIndexar = env.VERCEL === '1' || (!!env.CF_PAGES && env.CF_PAGES_BRANCH !== 'main') || env.NO_INDEXAR === '1';

export default defineConfig({
  plugins: [react()],
  define: { __NO_INDEXAR__: JSON.stringify(noIndexar), __URL_PUBLICA__: JSON.stringify(urlPublica), __PANEL_REMOTO__: JSON.stringify(panelRemoto) },
  ssgOptions: {
    dirStyle: 'nested',
    formatting: 'none',
  },
});
