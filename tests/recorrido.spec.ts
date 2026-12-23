import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { sitio } from '../src/content/sitio';

const ZONAS = sitio.zonas.map((z) => z.nombre);

test.beforeEach(async ({ page }) => {
  // Captura cualquier intento de abrir una ventana, sin salir a wa.me.
  await page.addInitScript(() => {
    (window as unknown as { __abierto: string[] }).__abierto = [];
    window.open = ((url: string) => { (window as unknown as { __abierto: string[] }).__abierto.push(String(url)); return null; }) as typeof window.open;
  });
});

test('la portada tiene las secciones, una tarjeta por servicio y las 11 zonas de Nico', async ({ page }) => {
  await page.goto('/');
  for (const id of ['servicios', 'como-trabajamos', 'cobertura', 'contacto']) await expect(page.locator(`#${id}`)).toBeAttached();
  await expect(page.locator('.tarjeta')).toHaveCount(sitio.servicios.length);
  await expect(page.locator('.tarjeta .enlace-cta')).toHaveCount(sitio.servicios.length);
  await expect(page.locator('.lamina')).toHaveCount(4);
  await expect(page.locator('.municipios a')).toHaveText(ZONAS);
  await expect(page.locator('.mapa .muni')).toHaveCount(11);
  await expect(page.locator('#f-zona option')).toHaveText(['Elija una opción', ...ZONAS, 'Otro lugar']);
  await expect(page.getByText('Madrid')).toHaveCount(0);
});

test('primero se cotiza por chat y después se verifica en obra', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.lead')).toContainText('si aprueba, verificamos las medidas en obra');
  const pasos = await page.locator('.lamina h3').allTextContents();
  expect(pasos).toEqual(['Escríbanos', 'Reciba la cotización', 'Verificamos en obra', 'Fabricamos e instalamos']);
});

test('prueba de aceptación: «Cotizar una división» en Soacha muestra el mensaje en pantalla (demo)', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Cotizar una división' }).click();
  await expect(page.locator('#f-servicio')).toHaveValue('banos');
  await expect(page.locator('#f-zona')).toBeFocused();
  await expect(page.locator('#f-zona')).toBeInViewport();
  await page.locator('#f-zona').selectOption('soacha');
  // Lo opcional va plegado: el formulario solo pide servicio y municipio.
  await expect(page.locator('#f-detalle')).not.toBeVisible();
  await page.locator('.mas-datos summary').click();
  await page.locator('#f-detalle').fill('Tengo una foto y el ancho aproximado es 1,20 m');

  // Sin autorización no avanza.
  await page.getByRole('button', { name: /ver mensaje para whatsapp/i }).click();
  await expect(page.locator('#err-autorizo')).toBeVisible();
  await expect(page.locator('.dialogo')).not.toBeVisible();

  await page.locator('#f-autorizo').check();
  await page.getByRole('button', { name: /ver mensaje para whatsapp/i }).click();
  const burbuja = page.locator('.chat-burbuja');
  await expect(burbuja).toBeVisible();
  await expect(burbuja).toContainText('Hola, Kairos Glass. Quisiera cotizar una división de baño en Soacha. Tengo una foto y el ancho aproximado es 1,20 m. Les comparto la ubicación de la obra.');
  // En la demo nunca se abre el número ficticio.
  expect(await page.evaluate(() => (window as unknown as { __abierto: string[] }).__abierto.length)).toBe(0);
  // No se pide teléfono.
  await expect(page.locator('input[type="tel"]')).toHaveCount(0);
});

test('el menú llega al inicio de cada sección en el primer clic', async ({ page, isMobile }) => {
  for (const [texto, id] of [['Servicios', 'servicios'], ['Proceso', 'como-trabajamos'], ['Cobertura', 'cobertura'], ['Contacto', 'contacto']]) {
    await page.goto('/');
    if (isMobile) await page.locator('.boton-menu').click();
    await page.locator(isMobile ? '#menu-movil li a' : '.nav-escritorio a', { hasText: texto }).click();
    // 80 px: el alto que reserva la cabecera fija (scroll-padding-top).
    await expect.poll(() => page.evaluate((i) => Math.round(document.getElementById(i)!.getBoundingClientRect().top), id), { message: texto }).toBe(80);
  }
});

test('tocar una zona del mapa abre el formulario con esa zona y conserva el servicio', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Cotizar ventanas' }).click();
  await page.getByRole('link', { name: 'Cotizar en Tenjo' }).click();
  await expect(page.locator('#f-zona')).toHaveValue('tenjo');
  await expect(page.locator('#f-servicio')).toHaveValue('ventaneria');
  await expect(page.locator('.burbuja')).toContainText('Quisiera cotizar ventanas de aluminio en Tenjo.');
});

test('«Otro» exige el detalle', async ({ page }) => {
  await page.goto('/');
  await page.locator('#f-servicio').selectOption('otro');
  await page.locator('#f-zona').selectOption('otra');
  await page.locator('#f-autorizo').check();
  await page.getByRole('button', { name: /ver mensaje para whatsapp/i }).click();
  await expect(page.locator('#err-servicioOtro')).toBeVisible();
  await expect(page.locator('#f-servicio-otro')).toBeFocused();
  await page.locator('#f-servicio-otro').fill('Puerta de ducha');
  await page.locator('#f-zona-otra').fill('Facatativá');
  await page.getByRole('button', { name: /ver mensaje para whatsapp/i }).click();
  await expect(page.locator('.chat-burbuja')).toContainText('Facatativá. ¿Tienen disponibilidad en esa zona?');
});

test('menú en celular: abre, Escape cierra y devuelve el foco', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const boton = page.getByRole('button', { name: 'Menú' });
  await boton.click();
  await expect(page.locator('#menu-movil')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#menu-movil')).toBeHidden();
  await expect(boton).toBeFocused();
});

test('tema: sigue al sistema y se puede fijar a mano', async ({ browser }) => {
  const ctx = await browser.newContext({ colorScheme: 'light' });
  const p = await ctx.newPage();
  await p.goto('/');
  await expect(p.locator('html')).toHaveAttribute('data-tema', 'claro');
  // En celular el selector de tema vive dentro del menú.
  const menu = p.getByRole('button', { name: 'Menú' });
  if (await menu.isVisible()) await menu.click();
  await p.getByRole('radio', { name: 'Tema oscuro' }).click();
  await expect(p.locator('html')).toHaveAttribute('data-tema', 'oscuro');
  await p.reload();
  await expect(p.locator('html')).toHaveAttribute('data-tema', 'oscuro');
  if (await menu.isVisible()) await menu.click();
  await p.getByRole('radio', { name: 'Tema del sistema' }).click();
  await expect(p.locator('html')).toHaveAttribute('data-tema', 'claro');
  await ctx.close();
});

test('el botón fijo no compite con el CTA del hero', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.locator('.wa-flotante')).not.toHaveClass(/visible/);
  await page.locator('#como-trabajamos').scrollIntoViewIfNeeded();
  await expect(page.locator('.wa-flotante')).toHaveClass(/visible/);
});

test('el panel /admin recibe los eventos en vivo, sin datos personales', async ({ context }) => {
  const admin = await context.newPage();
  await admin.goto('/admin/');
  const web = await context.newPage();
  await web.goto('/');
  await web.getByRole('link', { name: 'Cotizar un espejo' }).click();
  await web.locator('.mas-datos summary').click();
  await web.locator('#f-nombre').fill('Ana (ficticio)');
  await admin.getByRole('link', { name: 'Actividad en vivo' }).click();
  await expect(admin.locator('.feed').first()).toContainText('Espejos a medida');
  const guardado = await web.evaluate(() => localStorage.getItem('kg-eventos') ?? '');
  expect(guardado).not.toContain('Ana');
});

test('sin problemas serios de accesibilidad, en ambos temas', async ({ browser }) => {
  for (const colorScheme of ['dark', 'light'] as const) {
    const ctx = await browser.newContext({ colorScheme });
    const page = await ctx.newPage();
    for (const ruta of ['/', '/politica-de-datos/', '/admin/']) {
      await page.goto(ruta);
      await page.evaluate(() => document.querySelectorAll('[data-aparecer],[data-stagger]').forEach((e) => e.classList.add('visible')));
      await page.waitForTimeout(700);
      // El contraste se mide con los colores finales, no a mitad de una transición.
      await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; }' });
      const { violations } = await new AxeBuilder({ page }).analyze();
      const serios = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(serios, `${colorScheme} ${ruta} ` + JSON.stringify(serios.map((v) => [v.id, v.nodes.map((n) => n.target)]))).toEqual([]);
    }
    await ctx.close();
  }
});

test('sin JavaScript todo el contenido se ve y el formulario no envía datos', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const p = await ctx.newPage();
  await p.goto('/');
  await expect(p.locator('#servicios h2')).toBeVisible();
  await expect(p.locator('.tarjeta').first()).toHaveCSS('opacity', '1');
  await expect(p.getByRole('button', { name: /whatsapp/i })).toBeDisabled();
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

test('medidas con dibujo a escala: van al mensaje y al panel solo como franja de área', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Cotizar una división' }).click();
  await page.locator('#f-zona').selectOption('chia');
  await page.locator('.mas-datos summary').click();
  await page.getByLabel('Ancho (cm)').fill('120');
  await page.getByLabel('Alto (cm)').fill('190');
  await page.getByLabel('Alto (cm)').blur();
  await expect(page.locator('.medidas .nota')).toContainText('2,28 m²');
  await expect(page.getByRole('img', { name: /120 por 190 centímetros/ })).toBeVisible();
  await expect(page.locator('.burbuja')).toContainText('Medidas aproximadas: 120 × 190 cm (2,28 m²).');
  const eventos = await page.evaluate(() => localStorage.getItem('kg-eventos') ?? '');
  expect(eventos).toContain('"rango":"1-3m2"');
  // Ni las medidas ni sus valores (ojo: «120» puede aparecer dentro de una marca de tiempo).
  expect(eventos).not.toMatch(/"(ancho|alto)"|:"?120"?[,}]/);
  await page.getByLabel('Ancho (cm)').fill('5');
  await expect(page.locator('.medidas .nota')).toContainText('entre 10 y 1500 cm');
});

test('preguntas frecuentes: abren sin perder el texto y se miden', async ({ page }) => {
  await page.goto('/');
  const p = page.locator('#preguntas details').filter({ hasText: '¿Necesito tener las medidas exactas?' });
  await p.locator('summary').click();
  await expect(p.locator('p')).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('kg-eventos') ?? '')).toContain('"id":"medidas"');
});

test('en celular el formulario aparece antes de los datos de contacto', async ({ page }, info) => {
  test.skip(info.project.name !== 'movil');
  await page.goto('/');
  const form = await page.locator('#contacto form').boundingBox();
  const datos = await page.locator('#contacto .contacto-extra').boundingBox();
  expect(form!.y).toBeLessThan(datos!.y);
});

test('carrusel de servicios: con una sola foto no muestra controles', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.tarjeta').first().locator('img')).toHaveCount(1);
  await expect(page.locator('.carrusel-btn')).toHaveCount(0);
});

test('editor del panel: valida el WhatsApp y guarda el borrador (modo local)', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await page.goto('/admin/#editar');
  await expect(page.getByRole('heading', { name: 'Editar la web', level: 1 })).toBeVisible();
  await page.getByRole('link', { name: 'Contacto' }).click();
  const wa = page.getByLabel(/WhatsApp \(celular/);
  await wa.fill('3001');
  await page.getByRole('button', { name: 'Guardar borrador' }).click();
  await expect(page.locator('.editor-aviso')).toContainText('10 dígitos del celular');
  // Pegar el número completo, como se copia de WhatsApp, no lo corta.
  await wa.fill('');
  await wa.focus();
  await page.evaluate(() => document.execCommand('insertText', false, '+57 300 000 0002'));
  await expect(wa).toHaveValue('573000000002');
  await page.getByRole('link', { name: 'Portada' }).click();
  await page.getByLabel('Palabra destacada').fill('a su medida');
  await page.getByRole('button', { name: 'Guardar borrador' }).click();
  await expect(page.locator('.editor-aviso')).toContainText('Borrador guardado');
  const guardado = await page.evaluate(() => JSON.parse(localStorage.getItem('kg-contenido-borrador') ?? '{}'));
  expect(guardado.contacto.whatsapp).toBe('573000000002');
  expect(guardado.portada.destacado).toBe('a su medida');
});

test('panel: historial por día y de dónde llegan las visitas (utm de Instagram)', async ({ context }) => {
  const web = await context.newPage();
  await web.goto('/?utm_source=instagram&utm_medium=social&utm_campaign=Divisiones Enero');
  await web.getByRole('link', { name: 'Cotizar una división' }).click();
  await web.locator('#f-zona').selectOption('chia');
  await web.locator('#f-autorizo').check();
  await web.getByRole('button', { name: /ver mensaje para whatsapp/i }).click();
  const eventos = await web.evaluate(() => localStorage.getItem('kg-eventos') ?? '');
  expect(eventos).toContain('"fuente":"instagram"');
  expect(eventos).toContain('"campana":"divisiones-enero"');
  const admin = await context.newPage();
  await admin.goto('/admin/');
  await expect(admin.getByRole('heading', { name: 'Últimos 30 días' })).toBeVisible();
  await admin.getByRole('link', { name: 'Visitas y fuentes' }).click();
  const fuentes = admin.locator('.tabla-fuentes').first();
  await expect(fuentes).toContainText('Instagram');
  await expect(fuentes.locator('tbody tr').first()).toContainText('100 %');
  await expect(admin.locator('.tabla-fuentes').nth(1)).toContainText('Divisiones enero');
  await expect(admin.locator('.enlace-caja code')).toContainText('utm_source=instagram');
});

test('panel por secciones: cambiar de sección no borra lo que no se ha guardado', async ({ page }) => {
  await page.goto('/admin/#editar/portada');
  await page.getByLabel('Palabra destacada').fill('sin guardar');
  await expect(page.locator('.vista-portada')).toContainText('sin guardar');
  await page.getByRole('link', { name: 'Comportamiento' }).click();
  await expect(page.getByRole('heading', { name: 'Comportamiento', level: 1 })).toBeVisible();
  await page.getByRole('link', { name: 'Portada' }).click();
  await expect(page.getByLabel('Palabra destacada')).toHaveValue('sin guardar');
  await expect(page.getByText('Cambios sin guardar')).toBeVisible();
});

test('página de servicio: especificaciones y botón que llega al formulario con el servicio elegido', async ({ page }) => {
  await page.goto('/');
  await page.locator('.tarjeta').first().getByRole('link', { name: 'Divisiones de baño' }).click();
  await expect(page).toHaveURL(/\/servicios\/banos\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Divisiones de baño');
  await expect(page.locator('.ficha')).toContainText('Templado de seguridad');
  await page.getByRole('link', { name: 'Cotizar una división' }).first().click();
  await expect(page.locator('#f-servicio')).toHaveValue('banos');
  await expect(page.locator('#f-zona')).toBeFocused();
});

test('editor: la página de cada servicio se edita desde el panel', async ({ page }) => {
  await page.goto('/admin/#editar/servicios');
  const tipos = page.locator('fieldset', { hasText: 'Tipos' });
  await tipos.getByRole('button', { name: '+ Agregar tipo' }).click();
  await tipos.locator('li').last().getByLabel('Nombre').fill('Plegable');
  await tipos.locator('li').last().getByLabel('Descripción').fill('Hojas que se pliegan contra la pared.');
  const acabados = page.locator('fieldset', { hasText: 'Acabados y colores' });
  await acabados.getByRole('textbox').fill('Vidrio acanalado');
  await acabados.getByRole('textbox').press('Enter');
  await page.getByRole('button', { name: 'Guardar borrador' }).click();
  await expect(page.locator('.editor-aviso')).toContainText('Borrador guardado');
  const g = await page.evaluate(() => JSON.parse(localStorage.getItem('kg-contenido-borrador') ?? '{}'));
  expect(g.servicios.banos.pagina.tipos.at(-1)).toEqual({ nombre: 'Plegable', texto: 'Hojas que se pliegan contra la pared.' });
  expect(g.servicios.banos.pagina.acabados).toContain('Vidrio acanalado');
});
