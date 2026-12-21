// Comprueba que el texto esté en el HTML (no solo en JS) y el SEO mínimo antes de entregar:
// lang, título ≤ 60, descripción ≤ 160, canonical, Open Graph 1200 × 630, JSON-LD, sitemap y robots.
import { existsSync, readFileSync, statSync } from 'node:fs';
const paginas = {
  'dist/index.html': { debe: '<h1', indexable: true, jsonld: true },
  'dist/politica-de-datos/index.html': { debe: '<h1', indexable: true },
  ...Object.fromEntries(['banos', 'ventaneria', 'fachadas', 'espejos', 'pasamanos', 'techos'].map((s) => [`dist/servicios/${s}/index.html`, { debe: 'Especificaciones habituales', indexable: true }])),
  'dist/404.html': { debe: 'noindex' },
  'dist/admin/index.html': { debe: 'noindex' },
};
let fallos = 0;
const falla = (m) => { fallos++; console.error(`✗ ${m}`); };
const meta = (html, attr, nombre) => html.match(new RegExp(`<meta[^>]*${attr}="${nombre}"[^>]*content="([^"]*)"`))?.[1];

for (const [archivo, { debe, indexable, jsonld }] of Object.entries(paginas)) {
  const html = readFileSync(archivo, 'utf8');
  const checks = { [debe]: html.includes(debe), 'lang="es-CO"': html.includes('lang="es-CO"'), '<title': html.includes('<title') };
  for (const [k, ok] of Object.entries(checks)) if (!ok) falla(`${archivo}: falta ${k}`);
  if (!/^<!DOCTYPE html><html[^>]*><head><meta charset="UTF-8"><meta name="viewport"/i.test(html)) falla(`${archivo}: charset y viewport no van primero en <head>`);
  const t = html.match(/<title[^>]*>([^<]*)</)?.[1] ?? '';
  if (t.length > 60) falla(`${archivo}: título de ${t.length} caracteres`);
  if (!indexable) continue;
  const d = meta(html, 'name', 'description') ?? '';
  if (!d || d.length > 160) falla(`${archivo}: descripción de ${d.length} caracteres`);
  if (!/<link[^>]*rel="canonical"[^>]*href="https:\/\/kairosglass\.com\//.test(html)) falla(`${archivo}: falta canonical`);
  for (const p of ['og:title', 'og:description', 'og:url', 'og:image', 'og:image:width', 'og:image:height', 'og:image:alt']) {
    if (!meta(html, 'property', p)) falla(`${archivo}: falta ${p}`);
  }
  if (meta(html, 'property', 'og:image:width') !== '1200' || meta(html, 'property', 'og:image:height') !== '630') falla(`${archivo}: og:image no es 1200 × 630`);
  const img = meta(html, 'property', 'og:image') ?? '';
  const local = 'dist' + new URL(img).pathname;
  if (!existsSync(local)) falla(`${archivo}: no existe ${local}`);
  else if (statSync(local).size > 300 * 1024) falla(`${local} pesa más de 300 KB`);
  if (jsonld) {
    const bloque = html.match(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/)?.[1];
    if (!bloque) falla(`${archivo}: falta JSON-LD`);
    else {
      const datos = JSON.parse(bloque);
      const negocio = datos.find((x) => x['@type'] === 'HomeAndConstructionBusiness');
      if (!negocio?.areaServed?.length) falla(`${archivo}: JSON-LD sin areaServed`);
      if (bloque.includes('POR-DEFINIR')) falla(`${archivo}: JSON-LD con marcadores POR-DEFINIR`);
    }
  }
}
const sitemap = existsSync('dist/sitemap.xml') ? readFileSync('dist/sitemap.xml', 'utf8') : '';
if (!sitemap.includes('<loc>https://kairosglass.com/</loc>') || sitemap.includes('/admin')) falla('sitemap.xml incompleto o con /admin');
const robots = readFileSync('dist/robots.txt', 'utf8');
if (!robots.includes('Sitemap: https://kairosglass.com/sitemap.xml') || /Disallow:\s*\/\s*$/m.test(robots)) falla('robots.txt');
if (fallos) process.exit(1);
console.log('✓ HTML prerenderizado y SEO correctos');
