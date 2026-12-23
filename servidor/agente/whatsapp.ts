/**
 * Conexión del agente con WhatsApp (Cloud API de Meta). Sin dependencias: Request/Response, fetch y
 * Web Crypto, igual en Vercel (api/) y en Cloudflare Pages (functions/).
 *
 * - Solo acepta mensajes firmados por Meta (X-Hub-Signature-256 con WHATSAPP_APP_SECRET).
 * - Solo atiende el número WHATSAPP_NUMERO_ID: la app de Meta puede tener más números.
 * - La conversación se guarda en Upstash y se borra sola a las 72 horas. La clave es un código
 *   derivado del teléfono, no el teléfono.
 * - Meta puede repetir un mensaje: cada id se atiende una sola vez.
 *
 * Variables: WHATSAPP_TOKEN, WHATSAPP_NUMERO_ID, WHATSAPP_APP_SECRET, WHATSAPP_VERIFY_TOKEN y las de
 * Upstash. Opcionales: AGENTE_ASESOR (quién recibe las solicitudes), ANTHROPIC_API_KEY,
 * AGENTE_MODELO y AGENTE_PRUEBA=1 (permite escribir «reiniciar» para empezar de cero).
 */
import { json, redis, type Entorno } from '../panel.js';
import { leerConClaude } from './claude.js';
import { plano } from './leer.js';
import { responder, resumenAsesor } from './motor.js';
import type { Entrada, Estado, Salida } from './tipos.js';

const GRAPH = 'https://graph.facebook.com/v26.0';
const DURACION_CHAT = 72 * 3600;
const DURACION_ID = 7 * 24 * 3600; // Meta reintenta hasta 7 días
const VIEJO = 15 * 60; // un mensaje atrasado no se responde fuera de contexto

const cod = new TextEncoder();
async function hmacHex(secreto: string, datos: Uint8Array): Promise<string> {
  const k = await crypto.subtle.importKey('raw', cod.encode(secreto), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, datos as Uint8Array<ArrayBuffer>))].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function iguales(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

const faltan = (env: Entorno) => ['WHATSAPP_TOKEN', 'WHATSAPP_NUMERO_ID', 'WHATSAPP_APP_SECRET', 'WHATSAPP_VERIFY_TOKEN'].filter((k) => !env[k]);

/** GET /api/whatsapp: Meta comprueba que la dirección es nuestra. */
export function verificarWebhook(req: Request, env: Entorno): Response {
  const p = new URL(req.url).searchParams;
  const ok = !!env.WHATSAPP_VERIFY_TOKEN && p.get('hub.mode') === 'subscribe' && iguales(p.get('hub.verify_token') ?? '', env.WHATSAPP_VERIFY_TOKEN);
  return ok ? new Response(p.get('hub.challenge') ?? '', { headers: { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' } }) : json({ ok: false }, 403);
}

// ───────────────────────── formato de Meta ─────────────────────────

interface MensajeMeta {
  id: string; from: string; timestamp?: string; type: string;
  text?: { body: string };
  image?: { id: string; caption?: string };
  location?: { latitude: number; longitude: number; name?: string; address?: string };
  interactive?: { button_reply?: { id: string; title: string }; list_reply?: { id: string; title: string } };
}
interface ValorMeta { metadata?: { phone_number_id?: string }; contacts?: { profile?: { name?: string }; wa_id?: string }[]; messages?: MensajeMeta[] }

export function aEntrada(m: MensajeMeta): Entrada {
  if (m.type === 'text' && m.text) return { tipo: 'texto', texto: m.text.body };
  if (m.type === 'image' && m.image) return { tipo: 'foto', id: m.image.id, texto: m.image.caption };
  if (m.type === 'location' && m.location) return { tipo: 'ubicacion', lat: m.location.latitude, lng: m.location.longitude, nombre: m.location.name, direccion: m.location.address };
  const r = m.interactive?.button_reply ?? m.interactive?.list_reply;
  return r ? { tipo: 'boton', id: r.id, texto: r.title } : { tipo: 'otro' };
}

export function aMeta(s: Salida, para: string): Record<string, unknown> {
  const base = { messaging_product: 'whatsapp', recipient_type: 'individual', to: para };
  const interactivo = (i: object) => ({ ...base, type: 'interactive', interactive: { ...i, body: { text: s.texto } } });
  switch (s.tipo) {
    case 'texto': return { ...base, type: 'text', text: { preview_url: false, body: s.texto } };
    case 'pedir_ubicacion': return interactivo({ type: 'location_request_message', action: { name: 'send_location' } });
    case 'botones': return interactivo({ type: 'button', action: { buttons: s.botones.map((b) => ({ type: 'reply', reply: { id: b.id, title: b.titulo } })) } });
    case 'lista': return interactivo({ type: 'list', action: { button: s.boton, sections: [{ title: 'Servicios', rows: s.opciones.map((o) => ({ id: o.id, title: o.titulo, ...(o.descripcion && { description: o.descripcion }) })) }] } });
  }
}

async function enviar(cuerpo: object, env: Entorno, pedir: typeof fetch): Promise<void> {
  const r = await pedir(`${GRAPH}/${env.WHATSAPP_NUMERO_ID}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo),
  });
  if (r.ok) return;
  // Solo el código: el detalle de Meta puede traer el teléfono del cliente.
  const d = (await r.json().catch(() => ({}))) as { error?: { code?: number } };
  throw new Error(`meta-${r.status}-${d.error?.code ?? 0}`);
}

// ───────────────────────── atender ─────────────────────────

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function atender(m: MensajeMeta, nombre: string | undefined, env: Entorno, pedir: typeof fetch): Promise<void> {
  if (m.timestamp && Date.now() / 1000 - Number(m.timestamp) > VIEJO) return;
  const quien = (await hmacHex(env.WHATSAPP_APP_SECRET!, cod.encode(m.from))).slice(0, 32);
  const [kId, kChat, kTurno] = [`kg:wa:id:${m.id}`, `kg:wa:chat:${quien}`, `kg:wa:turno:${quien}`];
  const [{ result: primera }] = await redis(env, [['SET', kId, 1, 'NX', 'EX', DURACION_ID]], pedir);
  if (primera !== 'OK') return;

  // Tres fotos seguidas llegan en tres llamadas a la vez: se atienden en fila para no pisarse.
  let turno = false;
  try {
    for (let i = 0; i < 40 && !turno; i++) {
      turno = (await redis(env, [['SET', kTurno, m.id, 'NX', 'EX', 20]], pedir))[0].result === 'OK';
      if (!turno) await esperar(400);
    }
    if (!turno) throw new Error('turno-ocupado');

    // Visto y «escribiendo…». Si falla, no importa.
    await enviar({ messaging_product: 'whatsapp', status: 'read', message_id: m.id, typing_indicator: { type: 'text' } }, env, pedir).catch(() => {});

    const [{ result: guardado }] = await redis(env, [['GET', kChat]], pedir);
    const entrada = aEntrada(m);
    const reiniciar = env.AGENTE_PRUEBA === '1' && entrada.tipo === 'texto' && plano(entrada.texto) === 'reiniciar';
    const previo = guardado && !reiniciar ? (JSON.parse(String(guardado)) as Estado) : null;
    const lectura = entrada.tipo === 'texto' && !reiniciar ? await leerConClaude(entrada.texto, previo, env, pedir) : null;
    const r = responder(previo, reiniciar ? { tipo: 'texto', texto: 'Hola' } : entrada, { nombre, lectura });

    for (const s of r.salidas) await enviar(aMeta(s, m.from), env, pedir);
    await redis(env, [r.estado ? ['SET', kChat, JSON.stringify(r.estado), 'EX', DURACION_CHAT] : ['DEL', kChat]], pedir);

    if (r.aviso && r.estado && env.AGENTE_ASESOR) {
      const texto = resumenAsesor(r.estado, m.from, r.aviso);
      // Meta solo deja escribirle si escribió al número en las últimas 24 horas; si no, hace falta una plantilla.
      await enviar(aMeta({ tipo: 'texto', texto }, env.AGENTE_ASESOR.replace(/\D/g, '')), env, pedir)
        .catch((e: Error) => console.error('agente: no se pudo avisar al asesor', e.message));
    }
  } catch (e) {
    // Se libera el mensaje para que el reintento de Meta lo vuelva a atender.
    await redis(env, [['DEL', kId]], pedir).catch(() => {});
    throw e;
  } finally {
    if (turno) await redis(env, [['DEL', kTurno]], pedir).catch(() => {});
  }
}

/** POST /api/whatsapp: mensajes de los clientes. */
export async function recibirWebhook(req: Request, env: Entorno, pedir: typeof fetch = fetch): Promise<Response> {
  if (faltan(env).length) return json({ ok: false, motivo: 'configuracion', falta: faltan(env) }, 503);
  const crudo = new Uint8Array(await req.arrayBuffer());
  const firma = req.headers.get('x-hub-signature-256') ?? '';
  if (!iguales(firma, `sha256=${await hmacHex(env.WHATSAPP_APP_SECRET!, crudo)}`)) return json({ ok: false }, 401);

  let valores: ValorMeta[];
  try {
    const d = JSON.parse(new TextDecoder().decode(crudo)) as { entry?: { changes?: { field?: string; value?: ValorMeta }[] }[] };
    valores = (d.entry ?? []).flatMap((x) => x.changes ?? []).filter((c) => c.field === 'messages' && c.value).map((c) => c.value!);
  } catch { return json({ ok: false }, 400); }

  try {
    for (const v of valores) {
      if (v.metadata?.phone_number_id !== env.WHATSAPP_NUMERO_ID) continue;
      for (const m of v.messages ?? []) await atender(m, v.contacts?.find((c) => c.wa_id === m.from)?.profile?.name, env, pedir);
    }
    return json({ ok: true });
  } catch (e) {
    console.error('agente: no se pudo atender un mensaje', (e as Error).message);
    return json({ ok: false }, 500);
  }
}
