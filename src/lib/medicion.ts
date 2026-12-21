/**
 * Medición de interacciones sin datos personales (ver kit: datos/medicion.json).
 * - Solo códigos de catálogo: servicio, zona, sección, lugar del botón, dispositivo. Nunca nombres,
 *   teléfonos, texto libre ni la URL de WhatsApp.
 * - Una acción del usuario = un evento.
 * - Publicado (Vercel o Cloudflare Pages), cada evento también se envía a /api/eventos y el panel /admin
 *   lo lee desde cualquier dispositivo tras iniciar sesión con Google (ver servidor/panel.ts).
 * - En desarrollo y en las pruebas, sin servidor, todo queda en este navegador (localStorage +
 *   BroadcastChannel) y el panel lo lee en vivo desde otra pestaña.
 */

export type NombreEvento =
  | 'visita'
  | 'seccion'
  | 'scroll'
  | 'select_service'
  | 'select_zone'
  | 'quote_start'
  | 'campo'
  | 'quote_error'
  | 'whatsapp_click'
  | 'copiar_mensaje'
  | 'tema'
  | 'movimiento'
  | 'menu'
  | 'medidas'
  | 'faq';

export type Dispositivo = 'movil' | 'tablet' | 'escritorio';

export interface Evento {
  /** Marca de tiempo (ms). */
  t: number;
  e: NombreEvento;
  /** Sesión anónima por pestaña. */
  s: string;
  d: Dispositivo;
  p: Record<string, string | number>;
}

const CLAVE = 'kg-eventos';
const MAX = 800;
const CANAL = 'kg-eventos';
const VALOR = /^[a-z0-9_-]{1,40}$/;

/** true en builds publicados (lo decide vite.config.ts). */
export const remoto = __PANEL_REMOTO__;

let canal: BroadcastChannel | null = null;
function obtenerCanal() {
  if (typeof BroadcastChannel === 'undefined') return null;
  canal ??= new BroadcastChannel(CANAL);
  return canal;
}

function sesion(): string {
  try {
    let s = sessionStorage.getItem('kg-sesion');
    if (!s) { s = Math.random().toString(36).slice(2, 10); sessionStorage.setItem('kg-sesion', s); }
    return s;
  } catch { return 'anon'; }
}

const corto = (v: string | null | undefined) =>
  (v ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

/** Redes y buscadores conocidos, por dominio de llegada o utm_source. */
const FUENTES: [RegExp, string][] = [
  [/(^|\.)(instagram\.com|ig)$|^instagram$|^ig$/, 'instagram'],
  [/(^|\.)(facebook\.com|fb\.com|fb\.me|m\.facebook\.com|l\.facebook\.com)$|^facebook$|^fb$|^meta$/, 'facebook'],
  [/(^|\.)google\.[a-z.]+$|^google$/, 'google'],
  [/(^|\.)(bing\.com)$|^bing$/, 'bing'],
  [/(^|\.)(whatsapp\.com|wa\.me)$|^whatsapp$|^wa$/, 'whatsapp'],
  [/(^|\.)(tiktok\.com)$|^tiktok$/, 'tiktok'],
  [/(^|\.)(linkedin\.com|lnkd\.in)$|^linkedin$/, 'linkedin'],
  [/(^|\.)(youtube\.com|youtu\.be)$|^youtube$/, 'youtube'],
];

/**
 * De dónde llegó la visita, una vez por sesión: utm_source/medium/campaign o el dominio del referer.
 * Solo se guarda el código (instagram, google, directo…), nunca la URL completa.
 */
export function origen(): { fuente: string; medio: string; campana: string } {
  try {
    const guardado = sessionStorage.getItem('kg-origen');
    if (guardado) return JSON.parse(guardado);
  } catch { /* sin sessionStorage */ }
  const q = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
  let fuente = corto(q.get('utm_source'));
  const medio = corto(q.get('utm_medium')) || (q.get('gclid') ? 'cpc' : q.get('fbclid') ? 'social' : '');
  const campana = corto(q.get('utm_campaign'));
  if (!fuente) {
    let host = '';
    try { host = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''; } catch { /* nada */ }
    if (host && typeof location !== 'undefined' && host === location.hostname) host = '';
    fuente = host ? (FUENTES.find(([r]) => r.test(host))?.[1] ?? 'otro-sitio') : q.get('gclid') ? 'google' : q.get('fbclid') ? 'facebook' : 'directo';
  } else {
    fuente = FUENTES.find(([r]) => r.test(fuente))?.[1] ?? fuente;
  }
  const o = { fuente, medio, campana };
  try { sessionStorage.setItem('kg-origen', JSON.stringify(o)); } catch { /* nada */ }
  return o;
}

export function dispositivo(): Dispositivo {
  const w = typeof innerWidth === 'number' ? innerWidth : 1280;
  return w < 640 ? 'movil' : w < 1024 ? 'tablet' : 'escritorio';
}

/** Filtra parámetros: solo códigos cortos y números. Descarta todo lo demás. */
function sanear(p: Record<string, unknown>): Evento['p'] {
  const out: Evento['p'] = {};
  for (const [k, v] of Object.entries(p)) {
    if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
    else if (typeof v === 'string' && VALOR.test(v)) out[k] = v;
  }
  return out;
}

export function leerEventos(): Evento[] {
  try { return JSON.parse(localStorage.getItem(CLAVE) ?? '[]') as Evento[]; } catch { return []; }
}

function guardar(ev: Evento) {
  try {
    const lista = leerEventos();
    lista.push(ev);
    localStorage.setItem(CLAVE, JSON.stringify(lista.slice(-MAX)));
  } catch { /* almacenamiento lleno o bloqueado: no pasa nada */ }
}

export function registrar(e: NombreEvento, p: Record<string, unknown> = {}) {
  if (typeof window === 'undefined') return;
  if (location.pathname.startsWith('/admin')) return;
  // Los clics a WhatsApp llevan la fuente de la visita, para saber qué canal trae contactos.
  const o = e === 'whatsapp_click' ? origen() : null;
  const extra = o ? { fuente: o.fuente, ...(o.campana ? { campana: o.campana } : {}) } : {};
  const ev: Evento = { t: Date.now(), e, s: sesion(), d: dispositivo(), p: sanear({ ...p, ...extra }) };
  guardar(ev);
  obtenerCanal()?.postMessage(ev);
  if (remoto && navigator.sendBeacon) {
    navigator.sendBeacon('/api/eventos', new Blob([JSON.stringify(ev)], { type: 'text/plain' }));
  }
}

/** Suscribe al panel a los eventos nuevos de otras pestañas. */
export function escucharEventos(fn: (ev: Evento) => void): () => void {
  const c = obtenerCanal();
  if (!c) return () => {};
  const h = (m: MessageEvent<Evento>) => fn(m.data);
  c.addEventListener('message', h);
  return () => c.removeEventListener('message', h);
}

export function borrarEventos() {
  try { localStorage.removeItem(CLAVE); } catch { /* nada */ }
}

/**
 * Observa secciones vistas y profundidad de scroll. Se llama una vez por página.
 */
export function iniciarMedicion(): () => void {
  let nueva = 0;
  try { if (!sessionStorage.getItem('kg-origen')) nueva = 1; } catch { /* nada */ }
  const o = origen();
  registrar('visita', { nueva, fuente: o.fuente, ...(o.medio ? { medio: o.medio } : {}), ...(o.campana ? { campana: o.campana } : {}), ruta: location.pathname === '/' ? 'inicio' : location.pathname.replace(/\W+/g, '-').replace(/^-|-$/g, '') || 'otra' });
  const vistas = new Set<string>();
  const io = new IntersectionObserver((entradas) => {
    for (const en of entradas) {
      const id = (en.target as HTMLElement).id;
      if (en.isIntersecting && id && !vistas.has(id)) { vistas.add(id); registrar('seccion', { id }); }
    }
  }, { threshold: 0.35 });
  document.querySelectorAll<HTMLElement>('main section[id]').forEach((s) => io.observe(s));

  const hitos = [25, 50, 75, 100];
  const alcanzados = new Set<number>();
  const alScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    const pct = max > 0 ? (scrollY / max) * 100 : 100;
    for (const h of hitos) if (pct >= h - 1 && !alcanzados.has(h)) { alcanzados.add(h); registrar('scroll', { pct: h }); }
  };
  addEventListener('scroll', alScroll, { passive: true });
  return () => { io.disconnect(); removeEventListener('scroll', alScroll); };
}
