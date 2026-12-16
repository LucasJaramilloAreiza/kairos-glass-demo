import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.beforeEach(async ({ page }) => {
  // Captura la URL que abre el formulario, sin salir a wa.me.
  await page.addInitScript(() => {
    (window as unknown as { __abierto: string[] }).__abierto = [];
    window.open = ((url: string) => { (window as unknown as { __abierto: string[] }).__abierto.push(String(url)); return null; }) as typeof window.open;
  });
});

test('la portada tiene las 6 secciones y el botón fijo de WhatsApp', async ({ page }) => {
  await page.goto('/');
  for (const id of ['servicios', 'como-trabajamos', 'cobertura', 'contacto']) await expect(page.locator(`#${id}`)).toBeAttached();
  await expect(page.locator('.tarjeta')).toHaveCount(6);
  await expect(page.locator('.lamina')).toHaveCount(4);
  await expect(page.getByRole('link', { name: /escribir a kairos glass por whatsapp/i })).toHaveAttribute('href', /^https:\/\/wa\.me\/573000000001/);
});

test('recorrido con teclado: portada → servicios → contacto → WhatsApp', async ({ page }) => {
  await page.goto('/');
  const ver = page.getByRole('link', { name: 'Ver servicios' });
  await ver.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#servicios$/);

  await page.locator('#f-nombre').focus();
  await page.keyboard.type('Ana Prueba (ficticio)');
  await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowDown'); // servicio
  await page.locator('#f-servicio').selectOption('Espejos');
  await page.locator('#f-municipio').selectOption('Chía');
  await page.locator('#f-mensaje').fill('Espejo de 1,20 x 0,80 m');

  // Sin autorización no abre WhatsApp.
  await page.locator('#f-autorizo').focus();
  await page.getByRole('button', { name: /abrir whatsapp/i }).click();
  expect(await page.evaluate(() => (window as unknown as { __abierto: string[] }).__abierto.length)).toBe(0);

  await page.locator('#f-autorizo').focus();
  await page.keyboard.press('Space');
  await page.getByRole('button', { name: /abrir whatsapp/i }).focus();
  await page.keyboard.press('Enter');
  const abiertos = await page.evaluate(() => (window as unknown as { __abierto: string[] }).__abierto);
  expect(abiertos).toHaveLength(1);
  const texto = new URL(abiertos[0]).searchParams.get('text') ?? '';
  expect(texto).toContain('Ana Prueba (ficticio)');
  expect(texto).toContain('Servicio: Espejos');
  expect(texto).toContain('Municipio: Chía');
});

test('el botón fijo no tapa el CTA del hero', async ({ page }) => {
  await page.goto('/');
  const a = await page.locator('.wa-flotante').boundingBox();
  for (const nombre of ['Cotizar por WhatsApp', 'Ver servicios']) {
    const b = await page.getByRole('link', { name: nombre }).boundingBox();
    const cruza = a && b && a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
    expect(cruza, nombre).toBeFalsy();
  }
});

test('sin problemas serios de accesibilidad', async ({ page }) => {
  for (const ruta of ['/', '/politica-de-datos/']) {
    await page.goto(ruta);
    await page.evaluate(() => document.querySelectorAll('[data-aparecer],[data-stagger]').forEach((e) => e.classList.add('visible')));
    await page.waitForTimeout(1200);
    const { violations } = await new AxeBuilder({ page }).analyze();
    const serios = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(serios, JSON.stringify(serios.map((v) => [v.id, v.nodes.map((n) => n.target)]))).toEqual([]);
  }
});

test('sin JavaScript todo el contenido se ve', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const p = await ctx.newPage();
  await p.goto('/');
  await expect(p.locator('#servicios h2')).toBeVisible();
  await expect(p.locator('.tarjeta').first()).toHaveCSS('opacity', '1');
  await ctx.close();
});

test('con movimiento reducido todo se ve y el modo queda en soft', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  await p.goto('/');
  await expect(p.locator('html')).toHaveAttribute('data-movimiento', 'soft');
  await p.locator('#contacto').scrollIntoViewIfNeeded();
  await expect(p.locator('.lamina').first()).toHaveCSS('opacity', '1');
  await expect(p.getByRole('button', { name: 'Activar animaciones' })).toBeVisible();
  await ctx.close();
});
