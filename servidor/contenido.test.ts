import { describe, expect, it } from 'vitest';
import { firmar, type Entorno } from './panel';
import { CLAVE_BORRADOR, CLAVE_PUBLICADO, guardarContenido, leerContenido, publicarContenido, subirFoto, verFoto } from './contenido';
import { sanearContenido } from '../src/content/editable';
import { combinar } from '../src/content/sitio';

const BASE = 'https://kairos.ejemplo.test';
const env: Entorno = {
  GOOGLE_CLIENT_ID: 'c', GOOGLE_CLIENT_SECRET: 's', SESION_SECRETO: 'x'.repeat(40), ADMIN_CORREOS: 'admin@ejemplo.test',
  UPSTASH_REDIS_REST_URL: 'https://redis.ejemplo.test', UPSTASH_REDIS_REST_TOKEN: 't', DEPLOY_HOOK_URL: 'https://hook.ejemplo.test/x',
};

/** Redis falso en memoria con la API /pipeline de Upstash, y registro de las llamadas al hook. */
function falso() {
  const datos = new Map<string, string>();
  const hooks: string[] = [];
  const pedir = (async (url: string, init: RequestInit) => {
    if (url.startsWith('https://hook.')) { hooks.push(url); return new Response('{}'); }
    const comandos = JSON.parse(String(init.body)) as string[][];
    return Response.json(comandos.map(([c, k, v]) => {
      if (c === 'SET') { datos.set(k, v); return { result: 'OK' }; }
      if (c === 'GET') return { result: datos.get(k) ?? null };
      return { result: null };
    }));
  }) as typeof fetch;
  return { datos, hooks, pedir };
}

async function pedido(ruta: string, init: RequestInit & { sesion?: boolean } = {}) {
  const h = new Headers(init.headers);
  if (init.sesion !== false) h.set('cookie', `__Host-kg_sesion=${encodeURIComponent(await firmar({ c: 'admin@ejemplo.test', exp: Math.floor(Date.now() / 1000) + 600 }, env.SESION_SECRETO!))}`);
  return new Request(`${BASE}${ruta}`, { ...init, headers: h });
}
const JSON_H = { 'Content-Type': 'application/json', origin: BASE };

// WebP mínimo válido para la cabecera (RIFF....WEBP).
const webp = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBPVP8 '), Buffer.alloc(20)]).toString('base64');

describe('sanearContenido', () => {
  it('descarta etiquetas, WhatsApp inválido e ids raros', () => {
    const c = sanearContenido({
      portada: { texto: '<script>x</script> Hola' },
      contacto: { whatsapp: '300 123', correo: 'no-es-correo' },
      servicios: { banos: { titulo: 'Duchas', fotos: [{ id: 'malo' }, { id: 'abcdefghij012345', alt: 'Ok', origen: 'obra' }] }, '../x': { titulo: 'n' } },
    });
    expect(c.portada?.texto).toBe('scriptx/script Hola');
    expect(c.contacto).toBeUndefined();
    expect(Object.keys(c.servicios!)).toEqual(['banos']);
    expect(c.servicios!.banos.fotos).toEqual([{ id: 'abcdefghij012345', alt: 'Ok', origen: 'obra' }]);
  });
  it('acepta el WhatsApp colombiano con 57', () => {
    expect(sanearContenido({ contacto: { whatsapp: '+57 300 123 4567' } }).contacto?.whatsapp).toBe('573001234567');
  });
});

describe('combinar', () => {
  it('aplica textos, oculta servicios y arma el carrusel', () => {
    const s = combinar(sanearContenido({
      portada: { titulo1: 'Vidrio' },
      servicios: { banos: { titulo: 'Duchas', fotos: [{ id: 'abcdefghij012345', alt: 'Modelo', origen: 'banco', formato: 'jpg' }] }, techos: { visible: false } },
      mensaje: { cierre: 'Le comparto mi ubicación.' },
    }));
    expect(s.portada.titulo[0]).toBe('Vidrio');
    const banos = s.servicios.find((x) => x.id === 'banos')!;
    expect(banos.titulo).toBe('Duchas');
    expect(banos.fotos).toHaveLength(2);
    expect(banos.fotos[1]).toMatchObject({ ruta: '/imagenes/panel/', ext: 'jpg', origen: 'banco' });
    expect(s.servicios.some((x) => x.id === 'techos')).toBe(false);
    expect(s.mensaje.cierre).toBe('Le comparto mi ubicación.');
  });
});

describe('API del editor', () => {
  it('sin sesión no lee ni guarda', async () => {
    const f = falso();
    expect((await leerContenido(await pedido('/api/contenido', { sesion: false }), env, f.pedir)).status).toBe(401);
    expect((await guardarContenido(await pedido('/api/contenido', { method: 'PUT', headers: JSON_H, body: '{}', sesion: false }), env, f.pedir)).status).toBe(401);
  });
  it('rechaza escrituras de otro sitio o sin JSON', async () => {
    const f = falso();
    expect((await guardarContenido(await pedido('/api/contenido', { method: 'PUT', headers: { ...JSON_H, origin: 'https://malo.test' }, body: '{}' }), env, f.pedir)).status).toBe(403);
    expect((await guardarContenido(await pedido('/api/contenido', { method: 'PUT', headers: { origin: BASE }, body: '{}' }), env, f.pedir)).status).toBe(415);
  });
  it('guarda el borrador y al publicar lo copia y llama al hook', async () => {
    const f = falso();
    const r = await guardarContenido(await pedido('/api/contenido', { method: 'PUT', headers: JSON_H, body: JSON.stringify({ portada: { texto: 'Nuevo' } }) }), env, f.pedir);
    expect(r.status).toBe(200);
    expect(JSON.parse(f.datos.get(CLAVE_BORRADOR)!)).toMatchObject({ portada: { texto: 'Nuevo' }, por: 'admin@ejemplo.test' });
    expect(f.datos.has(CLAVE_PUBLICADO)).toBe(false);
    const p = await publicarContenido(await pedido('/api/publicar', { method: 'POST', headers: JSON_H, body: '{}' }), env, f.pedir);
    expect(await p.json()).toMatchObject({ ok: true, desplegando: true });
    expect(JSON.parse(f.datos.get(CLAVE_PUBLICADO)!).portada.texto).toBe('Nuevo');
    expect(f.hooks).toHaveLength(1);
  });
  it('sube fotos WebP y las sirve; rechaza lo que no es imagen', async () => {
    const f = falso();
    const malo = await subirFoto(await pedido('/api/fotos', { method: 'POST', headers: JSON_H, body: JSON.stringify({ 480: btoa('hola'), 960: btoa('hola') }) }), env, f.pedir);
    expect(malo.status).toBe(400);
    const r = await subirFoto(await pedido('/api/fotos', { method: 'POST', headers: JSON_H, body: JSON.stringify({ 480: webp, 960: webp }) }), env, f.pedir);
    const { id, formato } = await r.json() as { id: string; formato: string };
    expect(id).toMatch(/^[a-z0-9]{16}$/);
    expect(formato).toBe('webp');
    const v = await verFoto(new Request(`${BASE}/api/fotos?id=${id}&w=480`), env, f.pedir);
    expect(v.headers.get('content-type')).toBe('image/webp');
    expect((await verFoto(new Request(`${BASE}/api/fotos?id=../x&w=480`), env, f.pedir)).status).toBe(404);
  });
});
