// Copia la 404 prerenderizada a dist/404.html, que es la que leen Cloudflare Pages, Vercel y Hostinger.
import { copyFileSync } from 'node:fs';
copyFileSync('dist/404/index.html', 'dist/404.html');
console.log('postbuild: dist/404.html listo');
