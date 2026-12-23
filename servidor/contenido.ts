/**
 * Edición de la web desde el panel (/admin → «Editar la web»). Pedido de Nicolás, reunión del 19/12/2026.
 *
 * - Todo exige la sesión de Google del panel (ADMIN_CORREOS) y peticiones del mismo sitio.
 * - Borrador y versión publicada se guardan en Upstash Redis, junto a los eventos.
 * - «Publicar» copia el borrador a la versión publicada y llama al deploy hook (DEPLOY_HOOK_URL):
 *   el build baja esa versión (scripts/contenido-remoto.mjs) y la web sale prerenderizada con los cambios.
 * - Las fotos llegan ya recortadas y reducidas a WebP desde el navegador. Se guardan por id aleatorio.
 *
 * Variables nuevas: DEPLOY_HOOK_URL (URL del deploy hook de Vercel o de Cloudflare Pages).
 */
import { correoDeSesion, json, mismoOrigen, redis, type Entorno } from './panel.js';
import { ANCHOS_PANEL, ID_FOTO, MAX_BYTES_FOTO, sanearContenido, type Contenido } from '../src/content/editable.js';

export const CLAVE_BORRADOR = 'kg:contenido:borrador';
export const CLAVE_PUBLICADO = 'kg:contenido:publicado';
/** Últimas 15 versiones publicadas, para restaurar una anterior. */
export const CLAVE_HISTORIAL = 'kg:contenido:historial';
const MAX_HISTORIAL = 15;
// Las fotos se guardan en base64 bajo claveFoto(id, ancho).
export const claveFoto = (id: string, ancho: number) => `kg:foto:${id}:${ancho}`;

const MAX_CUERPO = 200_000;

async function exigirSesion(req: Request, env: Entorno, escribir: boolean): Promise<string | Response> {
  if (escribir) {
    if (!mismoOrigen(req)) return json({ ok: false }, 403);
    // JSON obliga al navegador a pedir permiso antes de enviar desde otro sitio.
    if (!(req.headers.get('content-type') ?? '').includes('application/json')) return json({ ok: false, error: 'tipo' }, 415);
  }
  const correo = await correoDeSesion(req, env);
  return correo ?? json({ ok: false, error: 'sesion' }, 401);
}

function leerJson(t: unknown): Contenido | null {
  if (typeof t !== 'string') return null;
  try { return sanearContenido(JSON.parse(t)); } catch { return null; }
}

/** GET /api/contenido → borrador y versión publicada. */
export async function leerContenido(req: Request, env: Entorno, pedir: typeof fetch = fetch): Promise<Response> {
  const s = await exigirSesion(req, env, false);
  if (s instanceof Response) return s;
  try {
    const [b, p, h] = await redis(env, [['GET', CLAVE_BORRADOR], ['GET', CLAVE_PUBLICADO], ['LRANGE', CLAVE_HISTORIAL, 0, MAX_HISTORIAL - 1]], pedir);
    const historial = ((h.result ?? []) as unknown[]).map(leerJson).filter((x): x is Contenido => !!x);
    return json({ ok: true, borrador: leerJson(b.result), publicado: leerJson(p.result), historial, publicarActivo: !!env.DEPLOY_HOOK_URL });
  } catch (e) {
    return json({ ok: false, error: (e as Error).message }, 503);
  }
}

/**
 * PUT /api/contenido → guarda el borrador (no cambia la web).
 * «actualizado» dice sobre qué borrador se editó: si otra persona guardó después, responde 409 con ese
 * borrador en lugar de pisarlo. Para reemplazarlo, el panel reenvía con la marca del borrador actual.
 */
export async function guardarContenido(req: Request, env: Entorno, pedir: typeof fetch = fetch): Promise<Response> {
  const s = await exigirSesion(req, env, true);
  if (s instanceof Response) return s;
  const texto = await req.text();
  if (texto.length > MAX_CUERPO) return json({ ok: false, error: 'grande' }, 413);
  let c: Contenido;
  try { c = sanearContenido(JSON.parse(texto)); } catch { return json({ ok: false, error: 'formato' }, 400); }
  try {
    const [b] = await redis(env, [['GET', CLAVE_BORRADOR]], pedir);
    const actual = leerJson(b.result);
    if (actual && actual.actualizado !== c.actualizado) return json({ ok: false, error: 'conflicto', contenido: actual }, 409);
    c.actualizado = Date.now();
    c.por = s;
    await redis(env, [['SET', CLAVE_BORRADOR, JSON.stringify(c)]], pedir);
    return json({ ok: true, contenido: c });
  } catch (e) {
    return json({ ok: false, error: (e as Error).message }, 503);
  }
}

function mismoContenido(a: Contenido, b: Contenido): boolean {
  const sin = ({ actualizado: _a, por: _p, ...resto }: Contenido) => JSON.stringify(resto);
  return sin(a) === sin(b);
}

/**
 * POST /api/publicar { actualizado } → el borrador pasa a ser la versión publicada y se reconstruye la web.
 * Si el borrador guardado no es el que la persona tiene en pantalla, responde 409 y no publica.
 */
export async function publicarContenido(req: Request, env: Entorno, pedir: typeof fetch = fetch): Promise<Response> {
  const s = await exigirSesion(req, env, true);
  if (s instanceof Response) return s;
  let visto: unknown;
  try { visto = (JSON.parse(await req.text()) as { actualizado?: unknown } | null)?.actualizado; } catch { /* sin cuerpo */ }
  try {
    const [b, p] = await redis(env, [['GET', CLAVE_BORRADOR], ['GET', CLAVE_PUBLICADO]], pedir);
    let c = leerJson(b.result);
    if (!c) return json({ ok: false, error: 'sin-borrador' }, 409);
    if (typeof visto === 'number' && visto !== c.actualizado) return json({ ok: false, error: 'conflicto' }, 409);
    const anterior = leerJson(p.result);
    // Publicar sin cambios vuelve a actualizar la web, pero no crea otra versión en el historial.
    const sinCambios = !!anterior && mismoContenido(anterior, c);
    if (sinCambios) {
      c = anterior!;
    } else {
      c.actualizado = Date.now();
      c.por = s;
      const texto = JSON.stringify(c);
      await redis(env, [['SET', CLAVE_PUBLICADO, texto], ['LPUSH', CLAVE_HISTORIAL, texto], ['LTRIM', CLAVE_HISTORIAL, 0, MAX_HISTORIAL - 1]], pedir);
    }
    if (!env.DEPLOY_HOOK_URL) return json({ ok: true, desplegando: false, sinCambios, contenido: c });
    const r = await pedir(env.DEPLOY_HOOK_URL, { method: 'POST' });
    return json({ ok: true, desplegando: r.ok, sinCambios, contenido: c });
  } catch (e) {
    return json({ ok: false, error: (e as Error).message }, 503);
  }
}

// ───────────────────────── fotos ─────────────────────────

function aBytes(b64: string): Uint8Array<ArrayBuffer> | null {
  try {
    const bin = atob(b64);
    return Uint8Array.from(bin, (c) => c.charCodeAt(0));
  } catch { return null; }
}

/** Solo se aceptan WebP (cabecera RIFF....WEBP) y JPEG (FF D8 FF), los que arma el navegador. */
export function formatoImagen(b: Uint8Array): 'webp' | 'jpg' | null {
  const t = (i: number, n: number) => String.fromCharCode(...b.slice(i, i + n));
  if (b.length > 16 && t(0, 4) === 'RIFF' && t(8, 4) === 'WEBP') return 'webp';
  if (b.length > 16 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  return null;
}

const idAleatorio = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => 'abcdefghijklmnopqrstuvwxyz0123456789'[n % 36]).join('');

/** POST /api/fotos { "480": base64, "960": base64 } → { id }. */
export async function subirFoto(req: Request, env: Entorno, pedir: typeof fetch = fetch): Promise<Response> {
  const s = await exigirSesion(req, env, true);
  if (s instanceof Response) return s;
  const texto = await req.text();
  if (texto.length > ANCHOS_PANEL.length * MAX_BYTES_FOTO * 1.4 + 200) return json({ ok: false, error: 'grande' }, 413);
  let cuerpo: Record<string, unknown>;
  try { cuerpo = JSON.parse(texto) as Record<string, unknown>; } catch { return json({ ok: false, error: 'formato' }, 400); }
  const id = idAleatorio();
  const comandos: string[][] = [];
  const formatos = new Set<string>();
  for (const w of ANCHOS_PANEL) {
    const v = cuerpo[String(w)];
    const b = typeof v === 'string' ? aBytes(v) : null;
    const f = b ? formatoImagen(b) : null;
    if (!b || !f || b.length > MAX_BYTES_FOTO) return json({ ok: false, error: 'foto' }, 400);
    formatos.add(f);
    comandos.push(['SET', claveFoto(id, w), v as string]);
  }
  if (formatos.size !== 1) return json({ ok: false, error: 'foto' }, 400);
  try {
    await redis(env, comandos, pedir);
    return json({ ok: true, id, formato: [...formatos][0] });
  } catch (e) {
    return json({ ok: false, error: (e as Error).message }, 503);
  }
}

/** GET /api/fotos?id=…&w=480 (público): la foto, para la vista previa del panel. */
export async function verFoto(req: Request, env: Entorno, pedir: typeof fetch = fetch): Promise<Response> {
  const p = new URL(req.url).searchParams;
  const id = p.get('id') ?? '';
  const w = Number(p.get('w'));
  if (!ID_FOTO.test(id) || !(ANCHOS_PANEL as readonly number[]).includes(w)) return new Response(null, { status: 404 });
  try {
    const [r] = await redis(env, [['GET', claveFoto(id, w)]], pedir);
    const b = typeof r.result === 'string' ? aBytes(r.result) : null;
    const f = b ? formatoImagen(b) : null;
    if (!b || !f) return new Response(null, { status: 404 });
    return new Response(b, { headers: { 'Content-Type': f === 'jpg' ? 'image/jpeg' : 'image/webp', 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Robots-Tag': 'noindex' } });
  } catch {
    return new Response(null, { status: 503 });
  }
}
