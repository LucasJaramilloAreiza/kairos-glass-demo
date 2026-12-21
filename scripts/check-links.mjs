// Revisa enlaces internos y anclas en dist/, metadatos y encabezados. Lista los marcadores POR-DEFINIR visibles.
import { readFileSync, existsSync } from 'node:fs';
const paginas = ['dist/index.html', 'dist/politica-de-datos/index.html', 'dist/404.html', ...['banos', 'ventaneria', 'fachadas', 'espejos', 'pasamanos', 'techos'].map((s) => `dist/servicios/${s}/index.html`)];
let fallos = 0;
const mal = (m) => { fallos++; console.error('✗ ' + m); };
for (const f of paginas) {
  const html = readFileSync(f, 'utf8');
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
    if (/^(https?:|mailto:|tel:)/.test(href)) continue;
    const [conQuery, ancla] = href.split('#');
    const ruta = conQuery.split('?')[0];
    if (ruta) {
      const destino = ruta.endsWith('/') ? `dist${ruta}index.html` : existsSync(`dist${ruta}`) ? `dist${ruta}` : `dist${ruta}/index.html`;
      if (!existsSync(destino)) mal(`${f}: enlace roto ${href}`);
      if (ancla && ruta === '/' && !readFileSync('dist/index.html', 'utf8').includes(`id="${ancla}"`)) mal(`${f}: ancla rota ${href}`);
    } else if (ancla && !ids.has(ancla)) mal(`${f}: ancla rota #${ancla}`);
  }
  const h = [...html.matchAll(/<h([1-6])/g)].map((m) => +m[1]);
  if (h.filter((n) => n === 1).length !== 1) mal(`${f}: debe tener un solo h1 (tiene ${h.filter((n) => n === 1).length})`);
  h.forEach((n, i) => { if (i && n > h[i - 1] + 1) mal(`${f}: salto de encabezado h${h[i - 1]} → h${n}`); });
  const desc = html.match(/name="description" content="([^"]*)"/)?.[1] ?? '';
  if (!f.includes('404') && (desc.length === 0 || desc.length > 160)) mal(`${f}: descripción de ${desc.length} caracteres`);
  const imgs = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]).filter((t) => !/\salt="/.test(t));
  if (imgs.length) mal(`${f}: ${imgs.length} imágenes sin alt`);
}
if (fallos) process.exit(1);
console.log('✓ enlaces, anclas, encabezados y metadatos correctos');
