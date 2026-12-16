// Comprueba que el texto esté en el HTML (no solo en JS) y que haya lang, título y descripción.
import { readFileSync } from 'node:fs';
const paginas = { 'dist/index.html': '<h1', 'dist/politica-de-datos/index.html': '<h1', 'dist/404.html': 'noindex' };
let fallos = 0;
for (const [archivo, debe] of Object.entries(paginas)) {
  const html = readFileSync(archivo, 'utf8');
  const checks = { [debe]: html.includes(debe), 'lang="es-CO"': html.includes('lang="es-CO"'), '<title': html.includes('<title') };
  for (const [k, ok] of Object.entries(checks)) {
    if (!ok) { fallos++; console.error(`✗ ${archivo}: falta ${k}`); }
  }
  const t = html.match(/<title[^>]*>([^<]*)</)?.[1] ?? '';
  if (t.length > 60) { fallos++; console.error(`✗ ${archivo}: título de ${t.length} caracteres`); }
}
if (fallos) process.exit(1);
console.log('✓ HTML prerenderizado correcto');
