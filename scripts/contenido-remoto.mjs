// Antes del build: baja lo que Nicolás publicó desde el panel (/admin → «Editar la web»).
// - Lee la versión publicada en Upstash Redis y la escribe en src/content/contenido.json.
// - Baja las fotos subidas a public/imagenes/panel/<id>-<ancho>.webp.
// - Sin variables de Upstash (local, pruebas, CI) no hace nada y se usan los valores de sitio.ts.
// - Si Redis falla tras 3 intentos, el build se detiene y queda en línea la versión anterior. Seguir
//   con los textos de fábrica borraría de la web lo publicado (también el WhatsApp).
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const env = process.env;
const url = env.UPSTASH_REDIS_REST_URL ?? env.KV_REST_API_URL;
const token = env.UPSTASH_REDIS_REST_TOKEN ?? env.KV_REST_API_TOKEN;
const RAIZ = new URL('..', import.meta.url).pathname;
const JSON_SALIDA = join(RAIZ, 'src/content/contenido.json');
const FOTOS = join(RAIZ, 'public/imagenes/panel');

if (!url || !token || env.CONTENIDO_LOCAL === '1') {
  console.log('[contenido] sin Upstash: se usan los textos de sitio.ts.');
  process.exit(0);
}

async function redis(comandos, intento = 1) {
  try {
    const r = await fetch(`${url}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(comandos),
    });
    if (!r.ok) throw new Error(`redis ${r.status}`);
    return await r.json();
  } catch (e) {
    if (intento >= 3) throw e;
    await new Promise((f) => setTimeout(f, intento * 1000));
    return redis(comandos, intento + 1);
  }
}

try {
  // El saneador es TypeScript sin sintaxis propia: Node 22.18+ lo importa directo.
  const { sanearContenido, fotosDe, extension, ANCHOS_PANEL, ID_FOTO } = await import('../src/content/editable.ts');
  const [{ result }] = await redis([['GET', 'kg:contenido:publicado']]);
  if (typeof result !== 'string') {
    console.log('[contenido] aún no hay nada publicado desde el panel.');
    process.exit(0);
  }
  const contenido = sanearContenido(JSON.parse(result));
  const fotos = fotosDe(contenido).filter((f) => ID_FOTO.test(f.id));
  mkdirSync(FOTOS, { recursive: true });
  const faltan = new Set();
  for (const f of fotos) {
    const res = await redis(ANCHOS_PANEL.map((w) => ['GET', `kg:foto:${f.id}:${w}`]));
    res.forEach(({ result: b64 }, i) => {
      if (typeof b64 !== 'string') { faltan.add(f.id); return; }
      writeFileSync(join(FOTOS, `${f.id}-${ANCHOS_PANEL[i]}.${extension(f)}`), Buffer.from(b64, 'base64'));
    });
  }
  // Una foto que no se pudo bajar se quita, para no dejar imágenes rotas.
  for (const s of Object.values(contenido.servicios ?? {})) {
    if (s.fotos) s.fotos = s.fotos.filter((f) => !faltan.has(f.id));
  }
  writeFileSync(JSON_SALIDA, JSON.stringify(contenido, null, 2) + '\n');
  console.log(`[contenido] publicado del ${new Date(contenido.actualizado ?? 0).toISOString()} · ${fotos.length - faltan.size} fotos.`);
} catch (e) {
  console.error(`[contenido] no se pudo leer lo publicado (${e.message}). Se detiene el build: la web sigue como estaba.`);
  process.exit(1);
}
