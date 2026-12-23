import { describe, expect, it } from 'vitest';
import { firmar, type Entorno } from './panel';
import { CLAVE_BORRADOR, CLAVE_PUBLICADO, guardarContenido, leerContenido, publicarContenido, subirFoto, verFoto } from './contenido';
import { sanearContenido } from '../src/content/editable';
import { combinar, sitioBase } from '../src/content/sitio';

const BASE = 'https://kairos.ejemplo.test';
const env: Entorno = {
  GOOGLE_CLIENT_ID: 'c', GOOGLE_CLIENT_SECRET: 's', SESION_SECRETO: 'x'.repeat(40), ADMIN_CORREOS: 'admin@ejemplo.test',
  UPSTASH_REDIS_REST_URL: 'https://redis.ejemplo.test', UPSTASH_REDIS_REST_TOKEN: 't', DEPLOY_HOOK_URL: 'https://hook.ejemplo.test/x',
};

/** Redis falso en memoria con la API /pipeline de Upstash, y registro de las llamadas al hook. */
function falso() {
  const datos = new Map<string, string>();
  const listas = new Map<string, string[]>();
  const hooks: string[] = [];
  const pedir = (async (url: string, init: RequestInit) => {
    if (url.startsWith('https://hook.')) { hooks.push(url); return new Response('{}'); }
    const comandos = JSON.parse(String(init.body)) as string[][];
    return Response.json(comandos.map(([c, k, v]) => {
      if (c === 'SET') { datos.set(k, v); return { result: 'OK' }; }
      if (c === 'GET') return { result: datos.get(k) ?? null };
      if (c === 'LPUSH') { listas.set(k, [v, ...(listas.get(k) ?? [])]); return { result: 1 }; }
      if (c === 'LRANGE') return { result: listas.get(k) ?? [] };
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
    expect(sanearContenido({ contacto: { whatsapp: '300 123 4567' } }).contacto?.whatsapp).toBe('573001234567');
    // Número de prueba de Meta (Estados Unidos). Uno incompleto se sigue descartando.
    expect(sanearContenido({ contacto: { whatsapp: '+1 555 000 0001' } }).contacto?.whatsapp).toBe('15550000001');
    expect(sanearContenido({ contacto: { whatsapp: '1 555 000' } }).contacto).toBeUndefined();
    const pasos = sanearContenido({ pasos: [{ titulo: 'Hola', texto: '' }, {}, {}, {}] }).pasos;
    expect(pasos?.[0]).toEqual({ titulo: 'Hola', texto: '' });
    expect(combinar({ version: 1, pasos }).pasos[0].texto).toBe(sitioBase.pasos[0].texto);
    const pag = sanearContenido({ servicios: { banos: { pagina: { tipos: [{ nombre: 'Plegable', texto: 'Hojas que se pliegan.' }, { nombre: '', texto: 'x' }], acabados: ['Negro', ''], basura: 1 } } } });
    expect(pag.servicios?.banos.pagina).toEqual({ tipos: [{ nombre: 'Plegable', texto: 'Hojas que se pliegan.' }], acabados: ['Negro'] });
    const web = combinar(pag).servicios.find((x) => x.id === 'banos')!;
    expect(web.detalle?.tipos).toEqual([{ nombre: 'Plegable', texto: 'Hojas que se pliegan.' }]);
    expect(web.detalle?.especificaciones.length).toBeGreaterThan(0);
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
  it('dos personas a la vez: no pisa ni publica el borrador de otra sin avisar', async () => {
    const f = falso();
    const poner = async (cuerpo: object) => guardarContenido(await pedido('/api/contenido', { method: 'PUT', headers: JSON_H, body: JSON.stringify(cuerpo) }), env, f.pedir);
    const { contenido: c1 } = await (await poner({ portada: { texto: 'Primero' } })).json() as { contenido: { actualizado: number } };
    // Quien abrió el panel antes de ese guardado recibe el borrador actual y no lo reemplaza.
    const r = await poner({ portada: { texto: 'Viejo' } });
    expect(r.status).toBe(409);
    expect(await r.json()).toMatchObject({ error: 'conflicto', contenido: { portada: { texto: 'Primero' } } });
    expect(JSON.parse(f.datos.get(CLAVE_BORRADOR)!).portada.texto).toBe('Primero');
    const publicar = async (actualizado: number) => publicarContenido(await pedido('/api/publicar', { method: 'POST', headers: JSON_H, body: JSON.stringify({ actualizado }) }), env, f.pedir);
    expect((await publicar(c1.actualizado - 1)).status).toBe(409);
    expect(f.hooks).toHaveLength(0);
    expect((await publicar(c1.actualizado)).status).toBe(200);
    // Con la marca del borrador actual sí lo reemplaza.
    expect((await poner({ actualizado: c1.actualizado, portada: { texto: 'Segundo' } })).status).toBe(200);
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
    const l = await leerContenido(await pedido('/api/contenido'), env, f.pedir);
    const j = await l.json() as { historial: { portada: { texto: string } }[] };
    expect(j.historial).toHaveLength(1);
    expect(j.historial[0].portada.texto).toBe('Nuevo');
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

describe('historial por día', () => {
  it('cuenta visitas nuevas por fuente y clics a WhatsApp, y los devuelve con el periodo anterior', async () => {
    const { contadoresDelDia, leerResumen, fechaBogota } = await import('./panel');
    const hashes = new Map<string, Map<string, number>>();
    const pedir = (async (_u: string, init: RequestInit) => {
      const comandos = JSON.parse(String(init.body)) as (string | number)[][];
      return Response.json(comandos.map(([c, k, campo]) => {
        if (c === 'HINCRBY') { const h = hashes.get(String(k)) ?? new Map(); h.set(String(campo), (h.get(String(campo)) ?? 0) + 1); hashes.set(String(k), h); }
        if (c === 'HGETALL') return { result: [...(hashes.get(String(k)) ?? new Map()).entries()].flat().map(String) };
        return { result: 1 };
      }));
    }) as typeof fetch;
    const t = Date.now();
    const evs: { t: number; e: string; s: string; d: string; p: Record<string, string | number> }[] = [
      { t, e: 'visita', s: 'a', d: 'movil', p: { nueva: 1, fuente: 'instagram', campana: 'enero' } },
      { t, e: 'visita', s: 'a', d: 'movil', p: { nueva: 0, fuente: 'instagram' } },
      { t, e: 'whatsapp_click', s: 'a', d: 'movil', p: { fuente: 'instagram' } },
    ];
    for (const ev of evs) await pedir('x', { body: JSON.stringify(contadoresDelDia(ev)) });
    const r = await leerResumen(await pedido('/api/resumen?dias=7'), env, pedir);
    const j = await r.json() as { dias: { fecha: string; datos: Record<string, number> }[] };
    expect(j.dias).toHaveLength(14);
    const hoy = j.dias.find((d) => d.fecha === fechaBogota(t))!;
    expect(hoy.datos).toMatchObject({ visitas: 1, vistas: 2, 'f:instagram': 1, 'c:enero': 1, whatsapp: 1, 'wf:instagram': 1 });
    expect((await leerResumen(await pedido('/api/resumen', { sesion: false }), env, pedir)).status).toBe(401);
  });
});
