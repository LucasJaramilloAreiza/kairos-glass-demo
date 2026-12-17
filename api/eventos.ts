/**
 * Eventos anónimos para el panel /admin de la DEMO (Vercel). No se usa en producción.
 * - Función con Request/Response estándar: sin paquetes @vercel/*. Se puede portar a un Worker.
 * - Guarda en Upstash Redis por su API REST (fetch), sin dependencias. Variables que crea la
 *   integración de Vercel: KV_REST_API_URL y KV_REST_API_TOKEN (o UPSTASH_REDIS_REST_URL/_TOKEN).
 * - Solo acepta códigos de catálogo. Nunca nombres, teléfonos ni texto libre.
 * - Opcional: PANEL_CLAVE protege la lectura y el borrado (cabecera x-clave).
 */

const LISTA = 'kg:eventos';
const MAX = 3000;
const NOMBRES = new Set(['visita', 'seccion', 'scroll', 'select_service', 'select_zone', 'quote_start', 'campo',
  'quote_error', 'whatsapp_click', 'copiar_mensaje', 'tema', 'movimiento', 'menu']);
const VALOR = /^[a-z0-9_-]{1,40}$/;

const env = (k: string) => (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env[k];
const URL_REDIS = () => env('KV_REST_API_URL') ?? env('UPSTASH_REDIS_REST_URL');
const TOKEN = () => env('KV_REST_API_TOKEN') ?? env('UPSTASH_REDIS_REST_TOKEN');

async function redis(comandos: (string | number)[][]) {
  const url = URL_REDIS(), token = TOKEN();
  if (!url || !token) throw new Error('sin-redis');
  const r = await fetch(`${url}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(comandos),
  });
  if (!r.ok) throw new Error(`redis-${r.status}`);
  return (await r.json()) as { result: unknown }[];
}

const json = (datos: unknown, estado = 200) =>
  new Response(JSON.stringify(datos), { status: estado, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });

function autorizado(req: Request) {
  const clave = env('PANEL_CLAVE');
  return !clave || req.headers.get('x-clave') === clave;
}

function sanear(x: unknown) {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  if (typeof o.e !== 'string' || !NOMBRES.has(o.e)) return null;
  const p: Record<string, string | number> = {};
  if (o.p && typeof o.p === 'object') {
    for (const [k, v] of Object.entries(o.p as Record<string, unknown>).slice(0, 6)) {
      if (!VALOR.test(k)) continue;
      if (typeof v === 'number' && Number.isFinite(v)) p[k] = v;
      else if (typeof v === 'string' && VALOR.test(v)) p[k] = v;
    }
  }
  const s = typeof o.s === 'string' && VALOR.test(o.s) ? o.s : 'anon';
  const d = o.d === 'movil' || o.d === 'tablet' || o.d === 'escritorio' ? o.d : 'escritorio';
  // La hora la pone el servidor: no se confía en el reloj del visitante.
  return { t: Date.now(), e: o.e, s, d, p };
}

export async function POST(req: Request) {
  const texto = await req.text();
  if (texto.length > 2000) return json({ ok: false }, 413);
  let ev;
  try { ev = sanear(JSON.parse(texto)); } catch { ev = null; }
  if (!ev) return json({ ok: false }, 400);
  try {
    await redis([['LPUSH', LISTA, JSON.stringify(ev)], ['LTRIM', LISTA, 0, MAX - 1]]);
    return json({ ok: true });
  } catch (e) {
    return json({ ok: false, error: (e as Error).message }, 503);
  }
}

export async function GET(req: Request) {
  if (!autorizado(req)) return json({ ok: false, error: 'clave' }, 401);
  const desde = Number(new URL(req.url).searchParams.get('desde') ?? 0) || 0;
  try {
    const [{ result }] = await redis([['LRANGE', LISTA, 0, MAX - 1]]);
    const eventos = (result as string[]).map((t) => JSON.parse(t)).filter((e) => e.t > desde).reverse();
    return json({ ok: true, eventos });
  } catch (e) {
    return json({ ok: false, error: (e as Error).message }, 503);
  }
}

export async function DELETE(req: Request) {
  if (!autorizado(req)) return json({ ok: false, error: 'clave' }, 401);
  try {
    await redis([['DEL', LISTA]]);
    return json({ ok: true });
  } catch (e) {
    return json({ ok: false, error: (e as Error).message }, 503);
  }
}
