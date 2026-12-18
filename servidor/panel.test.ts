import { describe, expect, it } from 'vitest';
import { borrarEventos, correosPermitidos, entrar, estadoSesion, firmar, guardarEvento, leerEventos, verificar, volverDeGoogle, type Entorno } from './panel';

const BASE = 'https://kairos.ejemplo.test';
const env: Entorno = {
  GOOGLE_CLIENT_ID: 'cliente.apps.googleusercontent.com',
  GOOGLE_CLIENT_SECRET: 'secreto-de-prueba',
  SESION_SECRETO: 'x'.repeat(40),
  ADMIN_CORREOS: 'Admin@Ejemplo.test, otro@ejemplo.test',
  UPSTASH_REDIS_REST_URL: 'https://redis.ejemplo.test',
  UPSTASH_REDIS_REST_TOKEN: 't',
};
const ahora = () => Math.floor(Date.now() / 1000);
const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
const idToken = (claims: object) => `${b64({ alg: 'RS256' })}.${b64(claims)}.firma`;
const claimsOk = { iss: 'https://accounts.google.com', aud: env.GOOGLE_CLIENT_ID, exp: ahora() + 600, email: 'admin@ejemplo.test', email_verified: true };

function cookies(r: Response): Record<string, string> {
  const out: Record<string, string> = {};
  for (const c of r.headers.getSetCookie()) { const [par] = c.split(';'); const i = par.indexOf('='); out[par.slice(0, i)] = decodeURIComponent(par.slice(i + 1)); }
  return out;
}
const conCookies = (url: string, c: Record<string, string>, init: RequestInit = {}) =>
  new Request(url, { ...init, headers: { ...(init.headers as object), cookie: Object.entries(c).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('; ') } });

/** Hace el recorrido completo: entrar → Google → vuelta. Devuelve la respuesta final. */
async function recorrido(claims: object, e: Entorno = env) {
  const r1 = await entrar(new Request(`${BASE}/api/auth/entrar`), e);
  const google = new URL(r1.headers.get('location')!);
  const estado = google.searchParams.get('state')!;
  const temporal = cookies(r1);
  let cuerpo = '';
  const falsoGoogle = (async (_u: string, init: RequestInit) => { cuerpo = String(init.body); return Response.json({ id_token: idToken(claims) }); }) as typeof fetch;
  const r2 = await volverDeGoogle(conCookies(`${BASE}/api/auth/google?code=abc&state=${estado}`, temporal), e, falsoGoogle);
  return { r1, google, r2, cuerpo };
}

describe('inicio de sesión con Google', () => {
  it('redirige a Google con PKCE, state y la URL de vuelta del mismo sitio', async () => {
    const { google } = await recorrido(claimsOk);
    expect(google.origin).toBe('https://accounts.google.com');
    expect(google.searchParams.get('redirect_uri')).toBe(`${BASE}/api/auth/google`);
    expect(google.searchParams.get('code_challenge_method')).toBe('S256');
    expect(google.searchParams.get('scope')).toBe('openid email');
  });

  it('deja entrar a un correo de la lista (sin importar mayúsculas) y la sesión sirve', async () => {
    const { r2, cuerpo } = await recorrido(claimsOk);
    expect(r2.status).toBe(302);
    expect(r2.headers.get('location')).toBe('/admin/');
    expect(cuerpo).toContain('code_verifier=');
    const c = cookies(r2);
    expect(c['__Host-kg_sesion']).toBeTruthy();
    expect(r2.headers.getSetCookie().join()).toMatch(/HttpOnly; Secure; SameSite=Lax/);
    const s = await estadoSesion(conCookies(`${BASE}/api/auth/sesion`, c), env);
    expect(await s.json()).toEqual({ ok: true, correo: 'admin@ejemplo.test' });
  });

  it('rechaza un correo que no está en la lista', async () => {
    const { r2 } = await recorrido({ ...claimsOk, email: 'intruso@ejemplo.test' });
    expect(r2.headers.get('location')).toBe('/admin/?error=no-autorizado');
    expect(cookies(r2)['__Host-kg_sesion']).toBeFalsy();
  });

  it('rechaza correo sin verificar, otra audiencia o token vencido', async () => {
    for (const malo of [{ email_verified: false }, { aud: 'otro-cliente' }, { exp: ahora() - 10 }, { iss: 'https://malo.test' }]) {
      const { r2 } = await recorrido({ ...claimsOk, ...malo });
      expect(r2.headers.get('location')).toBe('/admin/?error=google');
    }
  });

  it('rechaza un state que no coincide (CSRF)', async () => {
    const r1 = await entrar(new Request(`${BASE}/api/auth/entrar`), env);
    const r2 = await volverDeGoogle(conCookies(`${BASE}/api/auth/google?code=abc&state=otro`, cookies(r1)), env, (() => { throw new Error('no debe llamar a Google'); }) as unknown as typeof fetch);
    expect(r2.headers.get('location')).toBe('/admin/?error=vencido');
  });

  it('quitar un correo de ADMIN_CORREOS corta una sesión ya abierta', async () => {
    const c = cookies((await recorrido(claimsOk)).r2);
    const s = await estadoSesion(conCookies(`${BASE}/api/auth/sesion`, c), { ...env, ADMIN_CORREOS: 'otro@ejemplo.test' });
    expect(s.status).toBe(401);
  });

  it('una cookie alterada o firmada con otra clave no sirve', async () => {
    const falsa = await firmar({ c: 'admin@ejemplo.test', exp: ahora() + 600 }, 'y'.repeat(40));
    expect(await verificar(falsa, env.SESION_SECRETO!)).toBeNull();
    const s = await estadoSesion(conCookies(`${BASE}/api/auth/sesion`, { '__Host-kg_sesion': falsa }), env);
    expect(s.status).toBe(401);
  });

  it('sin configuración nadie entra y se avisa qué falta', async () => {
    const s = await estadoSesion(new Request(`${BASE}/api/auth/sesion`), { ...env, ADMIN_CORREOS: '' });
    expect(s.status).toBe(503);
    expect((await s.json()).falta).toEqual(['ADMIN_CORREOS']);
    const r = await entrar(new Request(`${BASE}/api/auth/entrar`), { ...env, SESION_SECRETO: 'corta' });
    expect(r.headers.get('location')).toBe('/admin/?error=configuracion');
  });

  it('lee la lista de correos separada por comas, punto y coma o espacios', () => {
    expect([...correosPermitidos({ ADMIN_CORREOS: ' A@x.co; b@y.co  c@z.co,' })]).toEqual(['a@x.co', 'b@y.co', 'c@z.co']);
  });
});

describe('eventos', () => {
  const redis = (resultado: unknown = 'OK') => {
    const llamadas: unknown[] = [];
    const f = (async (_u: string, init: RequestInit) => { llamadas.push(JSON.parse(String(init.body))); return Response.json([{ result: resultado }, { result: 'OK' }]); }) as typeof fetch;
    return { f, llamadas };
  };

  it('guardar es público pero descarta datos personales y texto libre', async () => {
    const { f, llamadas } = redis();
    const r = await guardarEvento(new Request(`${BASE}/api/eventos`, { method: 'POST', body: JSON.stringify({ e: 'select_service', s: 'abc', d: 'movil', p: { service_id: 'banos', nombre: 'Ana Pérez', tel: '3001234567x' } }) }), env, f);
    expect(r.status).toBe(200);
    const guardado = JSON.stringify(llamadas);
    expect(guardado).toContain('banos');
    expect(guardado).not.toContain('Ana');
  });

  it('rechaza eventos desde otro sitio y nombres fuera del catálogo', async () => {
    const { f } = redis();
    expect((await guardarEvento(new Request(`${BASE}/api/eventos`, { method: 'POST', headers: { origin: 'https://malo.test' }, body: '{"e":"visita"}' }), env, f)).status).toBe(403);
    expect((await guardarEvento(new Request(`${BASE}/api/eventos`, { method: 'POST', body: '{"e":"otro"}' }), env, f)).status).toBe(400);
  });

  it('leer y borrar exigen sesión', async () => {
    const { f, llamadas } = redis([]);
    expect((await leerEventos(new Request(`${BASE}/api/eventos`), env, f)).status).toBe(401);
    expect((await borrarEventos(new Request(`${BASE}/api/eventos`, { method: 'DELETE' }), env, f)).status).toBe(401);
    expect(llamadas).toHaveLength(0);
  });

  it('con sesión, lee los eventos nuevos', async () => {
    const c = cookies((await recorrido(claimsOk)).r2);
    const { f } = redis([JSON.stringify({ t: 3, e: 'visita' }), JSON.stringify({ t: 1, e: 'visita' })]);
    const r = await leerEventos(conCookies(`${BASE}/api/eventos?desde=2`, c), env, f);
    expect((await r.json()).eventos).toEqual([{ t: 3, e: 'visita' }]);
  });
});
