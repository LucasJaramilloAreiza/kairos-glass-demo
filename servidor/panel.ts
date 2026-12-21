/**
 * Servidor del panel /admin: inicio de sesión con Google y registro de eventos anónimos.
 *
 * - Sin dependencias: solo Request/Response, fetch y Web Crypto. Lo usan igual las funciones de
 *   Vercel (api/) y las de Cloudflare Pages (functions/). Cada plataforma solo pasa sus variables.
 * - Quién entra lo decide el SERVIDOR: el correo de Google debe estar verificado y en ADMIN_CORREOS.
 *   La lista vive en una variable de entorno, nunca en el código (el repo de la demo es público).
 * - La sesión es una cookie firmada con HMAC-SHA256 (SESION_SECRETO), HttpOnly, Secure y SameSite=Lax.
 *   En cada consulta se vuelve a mirar ADMIN_CORREOS: quitar un correo corta el acceso al instante.
 * - Los eventos se guardan en Upstash Redis por su API REST. Solo códigos de catálogo, nunca datos
 *   personales. Escribir es público (lo hacen los visitantes); leer y borrar exige sesión.
 *
 * Variables: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, ADMIN_CORREOS, SESION_SECRETO,
 * UPSTASH_REDIS_REST_URL y UPSTASH_REDIS_REST_TOKEN (o KV_REST_API_URL y KV_REST_API_TOKEN).
 */

export type Entorno = Record<string, string | undefined>;

const COOKIE_SESION = '__Host-kg_sesion';
const COOKIE_OAUTH = '__Host-kg_oauth';
const DURACION_SESION = 7 * 24 * 3600; // 7 días, en segundos
const DURACION_OAUTH = 10 * 60;
const RUTA_VUELTA = '/api/auth/google';
const LISTA = 'kg:eventos';
const MAX = 3000;

// ───────────────────────── utilidades ─────────────────────────

const codificador = new TextEncoder();

function b64url(datos: ArrayBuffer | Uint8Array | string): string {
  const bytes = typeof datos === 'string' ? codificador.encode(datos) : new Uint8Array(datos);
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function desdeB64url(s: string): string {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  return new TextDecoder().decode(Uint8Array.from(b, (c) => c.charCodeAt(0)));
}

const aleatorio = (n = 32) => b64url(crypto.getRandomValues(new Uint8Array(n)));
const ahora = () => Math.floor(Date.now() / 1000);

async function hmac(secreto: string, texto: string): Promise<string> {
  const clave = await crypto.subtle.importKey('raw', codificador.encode(secreto), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(await crypto.subtle.sign('HMAC', clave, codificador.encode(texto)));
}

/** Comparación en tiempo constante para firmas. */
function iguales(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export async function firmar(datos: object, secreto: string): Promise<string> {
  const cuerpo = b64url(JSON.stringify(datos));
  return `${cuerpo}.${await hmac(secreto, cuerpo)}`;
}

export async function verificar<T extends { exp: number }>(valor: string | undefined, secreto: string): Promise<T | null> {
  if (!valor) return null;
  const [cuerpo, firma] = valor.split('.');
  if (!cuerpo || !firma || !iguales(firma, await hmac(secreto, cuerpo))) return null;
  try {
    const datos = JSON.parse(desdeB64url(cuerpo)) as T;
    return typeof datos.exp === 'number' && datos.exp > ahora() ? datos : null;
  } catch { return null; }
}

function leerCookie(req: Request, nombre: string): string | undefined {
  for (const parte of (req.headers.get('cookie') ?? '').split(';')) {
    const i = parte.indexOf('=');
    if (i > 0 && parte.slice(0, i).trim() === nombre) return decodeURIComponent(parte.slice(i + 1).trim());
  }
  return undefined;
}

const cookie = (nombre: string, valor: string, maxAge: number) =>
  `${nombre}=${encodeURIComponent(valor)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;

const SIN_CACHE = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };

export const json = (datos: unknown, estado = 200, extra: HeadersInit = {}) =>
  new Response(JSON.stringify(datos), { status: estado, headers: { 'Content-Type': 'application/json', ...SIN_CACHE, ...extra } });

function redirigir(destino: string, cookies: string[] = []): Response {
  const h = new Headers({ Location: destino, ...SIN_CACHE });
  for (const c of cookies) h.append('Set-Cookie', c);
  return new Response(null, { status: 302, headers: h });
}

/** Correos permitidos: separados por coma, punto y coma o espacios. Vacía = nadie entra. */
export function correosPermitidos(env: Entorno): Set<string> {
  return new Set((env.ADMIN_CORREOS ?? '').split(/[\s,;]+/).map((c) => c.trim().toLowerCase()).filter((c) => c.includes('@')));
}

function faltaConfiguracion(env: Entorno): string[] {
  const falta: string[] = [];
  if (!env.GOOGLE_CLIENT_ID) falta.push('GOOGLE_CLIENT_ID');
  if (!env.GOOGLE_CLIENT_SECRET) falta.push('GOOGLE_CLIENT_SECRET');
  if (!env.SESION_SECRETO || env.SESION_SECRETO.length < 32) falta.push('SESION_SECRETO');
  if (correosPermitidos(env).size === 0) falta.push('ADMIN_CORREOS');
  return falta;
}

const vuelta = (req: Request) => `${new URL(req.url).origin}${RUTA_VUELTA}`;

// ───────────────────────── sesión ─────────────────────────

interface Sesion { c: string; exp: number }

/** Devuelve el correo si la cookie es válida y el correo sigue en la lista; si no, null. */
export async function correoDeSesion(req: Request, env: Entorno): Promise<string | null> {
  if (faltaConfiguracion(env).length) return null;
  const s = await verificar<Sesion>(leerCookie(req, COOKIE_SESION), env.SESION_SECRETO!);
  return s && correosPermitidos(env).has(s.c) ? s.c : null;
}

/** GET /api/auth/entrar → redirige a la pantalla de Google. */
export async function entrar(req: Request, env: Entorno): Promise<Response> {
  const falta = faltaConfiguracion(env);
  if (falta.length) return redirigir(`/admin/?error=configuracion`);
  const estado = aleatorio();
  const verificador = aleatorio(48);
  const reto = b64url(await crypto.subtle.digest('SHA-256', codificador.encode(verificador)));
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID!,
    redirect_uri: vuelta(req),
    response_type: 'code',
    scope: 'openid email',
    state: estado,
    code_challenge: reto,
    code_challenge_method: 'S256',
    prompt: 'select_account',
  }).toString();
  const temporal = await firmar({ estado, verificador, exp: ahora() + DURACION_OAUTH }, env.SESION_SECRETO!);
  return redirigir(url.toString(), [cookie(COOKIE_OAUTH, temporal, DURACION_OAUTH)]);
}

interface Temporal { estado: string; verificador: string; exp: number }
interface ClaimsGoogle { iss?: string; aud?: string; exp?: number; email?: string; email_verified?: boolean | string }

/** GET /api/auth/google → Google vuelve aquí con ?code. Se valida todo en el servidor. */
export async function volverDeGoogle(req: Request, env: Entorno, pedir: typeof fetch = fetch): Promise<Response> {
  const borrarTemporal = cookie(COOKIE_OAUTH, '', 0);
  const fallo = (motivo: string) => redirigir(`/admin/?error=${motivo}`, [borrarTemporal]);
  if (faltaConfiguracion(env).length) return fallo('configuracion');

  const p = new URL(req.url).searchParams;
  if (p.get('error')) return fallo('cancelado');
  const temporal = await verificar<Temporal>(leerCookie(req, COOKIE_OAUTH), env.SESION_SECRETO!);
  const code = p.get('code');
  if (!temporal || !code || !iguales(p.get('state') ?? '', temporal.estado)) return fallo('vencido');

  // El id_token llega directo de Google por HTTPS (servidor a servidor), así que se pueden leer sus
  // datos sin verificar la firma; igual se comprueban emisor, audiencia, vencimiento y correo.
  let claims: ClaimsGoogle;
  try {
    const r = await pedir('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: env.GOOGLE_CLIENT_ID!,
        client_secret: env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: vuelta(req),
        grant_type: 'authorization_code',
        code_verifier: temporal.verificador,
      }),
    });
    if (!r.ok) return fallo('google');
    const { id_token } = (await r.json()) as { id_token?: string };
    claims = JSON.parse(desdeB64url(id_token?.split('.')[1] ?? '')) as ClaimsGoogle;
  } catch { return fallo('google'); }

  const correo = (claims.email ?? '').toLowerCase();
  const valido =
    (claims.iss === 'https://accounts.google.com' || claims.iss === 'accounts.google.com') &&
    claims.aud === env.GOOGLE_CLIENT_ID &&
    (claims.exp ?? 0) > ahora() &&
    (claims.email_verified === true || claims.email_verified === 'true') &&
    correo.length > 0;
  if (!valido) return fallo('google');
  if (!correosPermitidos(env).has(correo)) return fallo('no-autorizado');

  const sesion = await firmar({ c: correo, exp: ahora() + DURACION_SESION } satisfies Sesion, env.SESION_SECRETO!);
  return redirigir('/admin/', [borrarTemporal, cookie(COOKIE_SESION, sesion, DURACION_SESION)]);
}

/** GET /api/auth/sesion → { ok, correo } o 401. 503 si falta configurar el acceso. */
export async function estadoSesion(req: Request, env: Entorno): Promise<Response> {
  const falta = faltaConfiguracion(env);
  if (falta.length) return json({ ok: false, motivo: 'configuracion', falta }, 503);
  const correo = await correoDeSesion(req, env);
  return correo ? json({ ok: true, correo }) : json({ ok: false, motivo: 'sesion' }, 401);
}

/** POST /api/auth/salir → borra la sesión. */
export function salir(): Response {
  return json({ ok: true }, 200, { 'Set-Cookie': cookie(COOKIE_SESION, '', 0) });
}

// ───────────────────────── eventos ─────────────────────────

const NOMBRES = new Set(['visita', 'seccion', 'scroll', 'select_service', 'select_zone', 'quote_start', 'campo',
  'quote_error', 'whatsapp_click', 'copiar_mensaje', 'tema', 'movimiento', 'menu', 'medidas', 'faq']);
const VALOR = /^[a-z0-9_-]{1,40}$/;

export async function redis(env: Entorno, comandos: (string | number)[][], pedir: typeof fetch) {
  const url = env.UPSTASH_REDIS_REST_URL ?? env.KV_REST_API_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN ?? env.KV_REST_API_TOKEN;
  if (!url || !token) throw new Error('sin-redis');
  const r = await pedir(`${url}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(comandos),
  });
  if (!r.ok) throw new Error(`redis-${r.status}`);
  return (await r.json()) as { result: unknown }[];
}

export function sanear(x: unknown) {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  if (typeof o.e !== 'string' || !NOMBRES.has(o.e)) return null;
  const p: Record<string, string | number> = {};
  if (o.p && typeof o.p === 'object') {
    for (const [k, v] of Object.entries(o.p as Record<string, unknown>).slice(0, 8)) {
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

/** Rechaza peticiones que el navegador marca como de otro sitio. */
export function mismoOrigen(req: Request): boolean {
  const origen = req.headers.get('origin');
  return !origen || origen === new URL(req.url).origin;
}

/** POST /api/eventos (público): guarda un evento anónimo. */
export async function guardarEvento(req: Request, env: Entorno, pedir: typeof fetch = fetch): Promise<Response> {
  if (!mismoOrigen(req)) return json({ ok: false }, 403);
  const texto = await req.text();
  if (texto.length > 2000) return json({ ok: false }, 413);
  let ev;
  try { ev = sanear(JSON.parse(texto)); } catch { ev = null; }
  if (!ev) return json({ ok: false }, 400);
  try {
    await redis(env, [['LPUSH', LISTA, JSON.stringify(ev)], ['LTRIM', LISTA, 0, MAX - 1], ...contadoresDelDia(ev)], pedir);
    return json({ ok: true });
  } catch (e) {
    return json({ ok: false, error: (e as Error).message }, 503);
  }
}

// ───────────────────────── historial por día ─────────────────────────
// La lista de eventos guarda solo los últimos 3000. Para ver semanas y meses (efecto de la pauta),
// cada evento también suma en un contador del día (hora de Colombia), que dura 400 días.

const DIA_MS = 86_400_000;
const BOGOTA_MS = -5 * 3600_000;
const DURACION_DIA = 400 * 86_400;
export const claveDia = (fecha: string) => `kg:dia:${fecha}`;
export const fechaBogota = (t: number) => new Date(t + BOGOTA_MS).toISOString().slice(0, 10);

export function contadoresDelDia(ev: NonNullable<ReturnType<typeof sanear>>): (string | number)[][] {
  const k = claveDia(fechaBogota(ev.t));
  const sumar = (campo: string) => ['HINCRBY', k, campo, 1];
  const c: (string | number)[][] = [];
  const fuente = typeof ev.p.fuente === 'string' ? ev.p.fuente : 'directo';
  if (ev.e === 'visita') {
    c.push(sumar('vistas'));
    if (ev.p.nueva === 1) {
      c.push(sumar('visitas'), sumar(`f:${fuente}`), sumar(`d:${ev.d}`));
      if (typeof ev.p.campana === 'string') c.push(sumar(`c:${ev.p.campana}`));
    }
  } else if (ev.e === 'whatsapp_click') {
    c.push(sumar('whatsapp'), sumar(`wf:${fuente}`));
    if (typeof ev.p.campana === 'string') c.push(sumar(`wc:${ev.p.campana}`));
  } else if (ev.e === 'quote_start') {
    c.push(sumar('cotizaciones'));
  }
  if (c.length) c.push(['EXPIRE', k, DURACION_DIA]);
  return c;
}

/** GET /api/resumen?dias=30 (con sesión): contadores de los últimos N días y de los N anteriores. */
export async function leerResumen(req: Request, env: Entorno, pedir: typeof fetch = fetch): Promise<Response> {
  if (!(await correoDeSesion(req, env))) return json({ ok: false, error: 'sesion' }, 401);
  const n = Math.min(200, Math.max(1, Number(new URL(req.url).searchParams.get('dias')) || 30));
  const hoy = Date.now();
  const fechas = Array.from({ length: n * 2 }, (_, i) => fechaBogota(hoy - (n * 2 - 1 - i) * DIA_MS));
  try {
    const r = await redis(env, fechas.map((f) => ['HGETALL', claveDia(f)]), pedir);
    const dias = fechas.map((fecha, i) => {
      const plano = (r[i]?.result ?? []) as string[];
      const datos: Record<string, number> = {};
      for (let j = 0; j + 1 < plano.length; j += 2) datos[plano[j]] = Number(plano[j + 1]) || 0;
      return { fecha, datos };
    });
    return json({ ok: true, dias });
  } catch (e) {
    return json({ ok: false, error: (e as Error).message }, 503);
  }
}

/** GET /api/eventos?desde=ms (con sesión): eventos nuevos, del más viejo al más nuevo. */
export async function leerEventos(req: Request, env: Entorno, pedir: typeof fetch = fetch): Promise<Response> {
  if (!(await correoDeSesion(req, env))) return json({ ok: false, error: 'sesion' }, 401);
  const desde = Number(new URL(req.url).searchParams.get('desde') ?? 0) || 0;
  try {
    const [{ result }] = await redis(env, [['LRANGE', LISTA, 0, MAX - 1]], pedir);
    const eventos = (result as string[]).map((t) => JSON.parse(t) as { t: number }).filter((e) => e.t > desde).reverse();
    return json({ ok: true, eventos });
  } catch (e) {
    return json({ ok: false, error: (e as Error).message }, 503);
  }
}

/** DELETE /api/eventos (con sesión y del mismo sitio): borra los datos de prueba. */
export async function borrarEventos(req: Request, env: Entorno, pedir: typeof fetch = fetch): Promise<Response> {
  if (!mismoOrigen(req)) return json({ ok: false }, 403);
  if (!(await correoDeSesion(req, env))) return json({ ok: false, error: 'sesion' }, 401);
  try {
    await redis(env, [['DEL', LISTA]], pedir);
    return json({ ok: true });
  } catch (e) {
    return json({ ok: false, error: (e as Error).message }, 503);
  }
}
