// Genera la imagen para compartir (Open Graph, 1200 × 630) en public/og/kairos-glass-1200x630.jpg.
// Sin fotos: solo marca, tipografía y paneles de vidrio, para no presentar una referencia de IA
// como obra real en la vista previa de WhatsApp. Cuando lleguen fotos de obra, se puede cambiar.
// Uso: npm run og   (usa el Chromium de Playwright; CHROME_PATH=/ruta/al/chrome para otro).
import { chromium } from '@playwright/test';
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const fuente = (f) => `data:font/woff2;base64,${readFileSync(resolve('public/fuentes', f)).toString('base64')}`;
const SALIDA = 'public/og/kairos-glass-1200x630.jpg';

const html = `<!doctype html><html lang="es-CO"><head><meta charset="utf-8"><style>
@font-face { font-family: Sora; src: url(${fuente('sora-latin-wght-normal.woff2')}) format('woff2'); font-weight: 100 800; }
@font-face { font-family: Inter; src: url(${fuente('inter-latin-wght-normal.woff2')}) format('woff2'); font-weight: 100 900; }
* { box-sizing: border-box; margin: 0; }
body { width: 1200px; height: 630px; overflow: hidden; background: #0c1014; color: #f2f7f9; font-family: Inter, sans-serif; position: relative; }
.luz { position: absolute; inset: 0; background:
  radial-gradient(60% 80% at 82% 30%, rgb(143 214 198 / .22), transparent 60%),
  radial-gradient(50% 60% at 10% 110%, rgb(185 194 203 / .10), transparent 70%); }
.panel { position: absolute; border: 1px solid rgb(214 226 232 / .22); border-radius: 22px;
  background: linear-gradient(160deg, rgb(255 255 255 / .10), rgb(255 255 255 / .02)); box-shadow: inset 0 1px 0 rgb(255 255 255 / .12); overflow: hidden; }
.panel::after { content: ''; position: absolute; inset: 0; background: linear-gradient(115deg, transparent 38%, rgb(255 255 255 / .18) 50%, transparent 62%); }
.p1 { width: 300px; height: 470px; right: 250px; top: 80px; transform: rotate(-6deg); }
.p2 { width: 260px; height: 420px; right: 60px; top: 110px; transform: rotate(5deg); }
.p3 { width: 170px; height: 260px; right: 205px; top: 300px; transform: rotate(-1deg); border-color: rgb(143 214 198 / .45); }
.perfil { position: absolute; left: 72px; top: 72px; bottom: 72px; width: 4px; border-radius: 2px; background: linear-gradient(#8fd6c6, rgb(143 214 198 / .1)); }
.txt { position: absolute; left: 110px; top: 92px; width: 640px; }
.marca { font: 600 34px/1 Sora; letter-spacing: -.02em; display: flex; align-items: center; gap: 14px; }
.marca b { font-weight: 700; color: #8fd6c6; }
.logo { width: 46px; height: 46px; }
h1 { font: 600 66px/1.04 Sora; letter-spacing: -.035em; margin-top: 74px; }
h1 em { font-style: normal; color: #8fd6c6; }
p { margin-top: 26px; font-size: 27px; line-height: 1.35; color: #b9c2cb; }
.pie { position: absolute; left: 110px; bottom: 82px; display: flex; gap: 14px; font: 600 22px/1 Inter; }
.chip { padding: 13px 20px; border-radius: 999px; border: 1px solid rgb(214 226 232 / .3); background: rgb(255 255 255 / .05); }
.chip.wa { background: #8fd6c6; color: #0c1014; border-color: #8fd6c6; }
</style></head><body>
<div class="luz"></div>
<div class="panel p1"></div><div class="panel p2"></div><div class="panel p3"></div>
<div class="perfil"></div>
<div class="txt">
  <div class="marca"><svg class="logo" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#1a2128"/><path d="M9 6h4v20H9zM14 16l9-10h5l-9 10 9 10h-5z" fill="#9fd9cc"/></svg>Kairos <b>Glass</b></div>
  <h1>Vidrio templado y aluminio <em>a medida</em></h1>
  <p>Bogotá y la Sabana. Cotice por WhatsApp con fotos y medidas.</p>
</div>
<div class="pie"><span class="chip wa">Cotizar por WhatsApp</span><span class="chip">kairosglass.com</span></div>
</body></html>`;

const navegador = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const pagina = await navegador.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await pagina.setContent(html, { waitUntil: 'load' });
await pagina.evaluate(() => document.fonts.ready);
await pagina.screenshot({ path: SALIDA, type: 'jpeg', quality: 88 });
await navegador.close();
const kb = Math.round(statSync(SALIDA).size / 1024);
console.log(`og: ${SALIDA} (${kb} KB)`);
if (kb > 300) { console.error('✗ Pasa de 300 KB: WhatsApp puede no mostrar la vista previa.'); process.exit(1); }
