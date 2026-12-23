// Capturas de página completa a 390 y 1440 px. Uso: npm run build && npm run shots [carpeta]
// Requiere `npm run preview` corriendo en el puerto 4173. CHROME_PATH opcional.
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
const out = process.argv[2] ?? 'shots';
mkdirSync(out, { recursive: true });
const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
for (const [nombre, ruta] of [['inicio', '/'], ['servicio-banos', '/servicios/banos/'], ['politica', '/politica-de-datos/']]) {
  for (const [w, h] of [[390, 844], [1440, 900]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: w === 390 ? 2 : 1 });
    await p.goto(`http://localhost:4173${ruta}`);
    await p.waitForTimeout(1500);
    await p.evaluate(() => {
      document.querySelectorAll('[data-aparecer],[data-stagger]').forEach((e) => e.classList.add('visible'));
      window.__escena?.congelar(2600, -0.15);
      document.getAnimations().forEach((a) => { a.pause(); if (!(a.timeline instanceof (window.ViewTimeline ?? class {}))) a.currentTime = 1400; });
    });
    // content-visibility:auto deja en blanco las secciones fuera de pantalla en la captura completa.
    await p.addStyleTag({ content: '*{content-visibility:visible!important}' });
    await p.screenshot({ path: `${out}/${nombre}-${w}.jpg`, type: 'jpeg', quality: 80, fullPage: true });
    await p.close();
  }
}
await b.close();
console.log(`capturas en ${out}/`);
