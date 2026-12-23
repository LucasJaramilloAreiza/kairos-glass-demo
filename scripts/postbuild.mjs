// Ajustes después del prerender:
// 1. charset y viewport van primero en <head>. vite-react-ssg pone antes las etiquetas de <Head>,
//    y el navegador calculaba el preload del hero con el viewport de 980 px (bajaba la imagen de 960
//    además de la de 720). El charset además debe estar en los primeros 1024 bytes.
// 2. En páginas con foto de portada, el JavaScript se pide cuando esa foto termina de cargar (o a los
//    2,5 s). El HTML ya viene completo y funciona sin JS, así que la foto (el LCP) no compite por la
//    red del celular con ~115 KB de JavaScript. Medido con Lighthouse móvil: LCP de 2,0–2,5 s a ~1,5 s.
// 3. dist/404.html, que es la que leen Cloudflare Pages, Vercel y Hostinger.
// 4. sitemap.xml con las páginas indexables (sin /admin ni la 404).
import { copyFileSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const URL_SITIO = 'https://kairosglass.com';
const SERVICIOS = ['banos', 'ventaneria', 'fachadas', 'espejos', 'pasamanos', 'techos'];
// Un servicio oculto desde el panel no va en el sitemap: su página responde «no encontrada».
const { servicios: editados = {} } = JSON.parse(readFileSync('src/content/contenido.json', 'utf8'));
const INDEXABLES = ['/', ...SERVICIOS.filter((s) => editados[s]?.visible !== false).map((s) => `/servicios/${s}/`), '/politica-de-datos/'];

function htmls(dir) {
  return readdirSync(dir).flatMap((n) => {
    const r = join(dir, n);
    return statSync(r).isDirectory() ? htmls(r) : n.endsWith('.html') ? [r] : [];
  });
}

/** Importa el JS después de pintar la foto de portada (o si falla), con un tope de 2,5 s. */
const cargarDespuesDelHero = (src) =>
  `let h=0;const c=()=>{if(!h){h=1;import(${JSON.stringify(src)})}};` +
  `const p=()=>requestAnimationFrame(()=>setTimeout(c,0));` +
  `const f=document.querySelector('.hero img[fetchpriority="high"]');` +
  `if(!f||f.complete)p();else{f.addEventListener('load',p,{once:true});f.addEventListener('error',c,{once:true})}setTimeout(c,2500)`;

const CHARSET = /\s*<meta charset="[^"]*">/i;
const VIEWPORT = /\s*<meta name="viewport"[^>]*>/i;
for (const archivo of htmls('dist')) {
  let html = readFileSync(archivo, 'utf8');
  const charset = html.match(CHARSET)?.[0].trim();
  const viewport = html.match(VIEWPORT)?.[0].trim();
  if (!charset || !viewport) continue;
  html = html.replace(CHARSET, '').replace(VIEWPORT, '').replace(/<head>/i, `<head>${charset}${viewport}`);
  if (html.includes('fetchpriority="high"') && html.includes('class="hero')) {
    html = html.replace(/<script type="module" crossorigin="" src="([^"]+)"><\/script>/, (_, src) =>
      `<script type="module">${cargarDespuesDelHero(src)}</script>`);
  }
  writeFileSync(archivo, html);
}
console.log('postbuild: charset y viewport al inicio de <head>');

copyFileSync('dist/404/index.html', 'dist/404.html');
console.log('postbuild: dist/404.html listo');

const hoy = new Date().toISOString().slice(0, 10);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${INDEXABLES.map((p) => `  <url><loc>${URL_SITIO}${p}</loc><lastmod>${hoy}</lastmod></url>`).join('\n')}
</urlset>
`;
writeFileSync('dist/sitemap.xml', sitemap);
console.log(`postbuild: sitemap.xml con ${INDEXABLES.length} páginas`);
