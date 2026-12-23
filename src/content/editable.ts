/**
 * Contenido que Nicolás edita desde el panel (/admin → «Editar la web»).
 *
 * - Solo guarda lo que cambia frente a sitio.ts: textos, datos de contacto, servicios visibles y sus fotos.
 * - El panel guarda un borrador en el servidor; «Publicar» lo copia a la versión publicada y vuelve a
 *   construir la web. El build (scripts/contenido-remoto.mjs) escribe esa versión en contenido.json
 *   y baja las fotos a /imagenes/panel/, así la página sigue llegando prerenderizada (SEO intacto).
 * - Este archivo lo usan el navegador, el servidor y el build: TypeScript sin sintaxis propia
 *   (solo tipos que se pueden borrar) y sin importaciones.
 */

export type OrigenFoto = 'banco' | 'obra';

export interface FotoSubida {
  /** Identificador aleatorio: los archivos son /imagenes/panel/<id>-<ancho>.webp */
  id: string;
  alt: string;
  /** banco: banco de imágenes (lleva sello «Ref.»); obra: foto real de Kairos Glass. */
  origen: OrigenFoto;
  /** WebP por defecto. Safari no sabe guardar WebP desde el navegador y sube JPEG. */
  formato?: 'jpg';
}

export interface ServicioEditable {
  titulo?: string;
  resumen?: string;
  cta?: string;
  /** false oculta el servicio en la web (menú, tarjetas y formulario). */
  visible?: boolean;
  /** Oculta la imagen de referencia que trae la web y deja solo las fotos subidas. */
  sinFotoBase?: boolean;
  fotos?: FotoSubida[];
  /** Página propia del servicio (/servicios/<id>/). Una lista guardada reemplaza a la de fábrica. */
  pagina?: PaginaEditable;
}

export interface PaginaEditable {
  entrada?: string;
  tipos?: { nombre: string; texto: string }[];
  especificaciones?: { dato: string; valor: string }[];
  acabados?: string[];
  usos?: string[];
  preguntas?: { p: string; r: string }[];
}

/** Cuántos elementos admite cada lista de la página de un servicio. */
export const MAX_LISTA = { tipos: 8, especificaciones: 12, acabados: 16, usos: 10, preguntas: 8 } as const;

export interface Contenido {
  version: 1;
  portada?: { titulo1?: string; titulo2?: string; destacado?: string; texto?: string };
  contacto?: { whatsapp?: string; correo?: string; horario?: string };
  servicios?: Record<string, ServicioEditable>;
  pasos?: { titulo: string; texto: string }[];
  preguntas?: Record<string, { p?: string; r?: string }>;
  /** Frase con la que termina el mensaje de WhatsApp. */
  mensaje?: { cierre?: string };
  actualizado?: number;
  por?: string;
}

/** Anchos en que el panel guarda cada foto (recortada a 3:2). */
export const ANCHOS_PANEL = [480, 960] as const;
export const PROPORCION_PANEL: [number, number] = [3, 2];
export const MAX_FOTOS_SERVICIO = 8;
/** Bytes máximos de cada archivo WebP ya reducido en el navegador. */
export const MAX_BYTES_FOTO = 600_000;

export const LIMITES = {
  corto: 60,
  cta: 40,
  titulo: 90,
  texto: 320,
  respuesta: 600,
  alt: 160,
} as const;

const ID = /^[a-z0-9-]{1,30}$/;
export const ID_FOTO = /^[a-z0-9]{16}$/;

function texto(x: unknown, max: number): string | undefined {
  if (typeof x !== 'string') return undefined;
  // Sin etiquetas ni caracteres de control: React ya escapa, esto es una segunda barrera.
  const t = x.replace(/[\u0000-\u0008\u000B-\u001F\u007F<>]/g, '').replace(/[ \t]+/g, ' ').trim();
  return t ? t.slice(0, max) : undefined;
}

/** WhatsApp en formato internacional sin «+»: 57 y 10 dígitos para Colombia.
 * También 1 y 10 dígitos: los números de prueba que da Meta son de Estados Unidos. Vacío = sin cambio. */
export function whatsappValido(x: string): boolean {
  return /^(57|1)[0-9]{10}$/.test(x);
}

/** Acepta «300 123 4567», «+57 300…» o «573001234567» y devuelve solo dígitos con el 57 delante. */
export function normalizarWhatsapp(x: string): string {
  const d = x.replace(/[^0-9]/g, '');
  return /^3[0-9]{9}$/.test(d) ? `57${d}` : d;
}

export function correoValido(x: string): boolean {
  return /^[^\s@<>]{1,64}@[^\s@<>]{1,190}\.[a-z]{2,}$/i.test(x);
}

function pares<A extends string, B extends string>(x: unknown, a: A, b: B, maxA: number, maxB: number, n: number): Record<A | B, string>[] | undefined {
  if (!Array.isArray(x)) return undefined;
  const l = x.slice(0, n).map((v) => {
    const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
    return { [a]: texto(o[a], maxA) ?? '', [b]: texto(o[b], maxB) ?? '' } as Record<A | B, string>;
  }).filter((v) => v[a] && v[b]);
  return l.length ? l : undefined;
}

function frases(x: unknown, max: number, n: number): string[] | undefined {
  if (!Array.isArray(x)) return undefined;
  const l = x.slice(0, n).map((v) => texto(v, max)).filter((v): v is string => !!v);
  return l.length ? l : undefined;
}

function sanearPagina(x: unknown): PaginaEditable | undefined {
  if (!x || typeof x !== 'object') return undefined;
  const o = x as Record<string, unknown>;
  const p: PaginaEditable = {
    entrada: texto(o.entrada, LIMITES.texto),
    tipos: pares(o.tipos, 'nombre', 'texto', LIMITES.corto, LIMITES.titulo * 2, MAX_LISTA.tipos),
    especificaciones: pares(o.especificaciones, 'dato', 'valor', LIMITES.corto, LIMITES.titulo, MAX_LISTA.especificaciones),
    acabados: frases(o.acabados, LIMITES.cta, MAX_LISTA.acabados),
    usos: frases(o.usos, LIMITES.corto, MAX_LISTA.usos),
    preguntas: pares(o.preguntas, 'p', 'r', LIMITES.titulo, LIMITES.respuesta, MAX_LISTA.preguntas),
  };
  return Object.values(p).some(Boolean) ? p : undefined;
}

/** Limpia lo que llega del panel. Lo que no cumple se descarta en silencio. */
export function sanearContenido(x: unknown): Contenido {
  const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
  const c: Contenido = { version: 1 };

  const p = o.portada as Record<string, unknown> | undefined;
  if (p && typeof p === 'object') {
    const portada = {
      titulo1: texto(p.titulo1, LIMITES.corto),
      titulo2: texto(p.titulo2, LIMITES.corto),
      destacado: texto(p.destacado, LIMITES.corto),
      texto: texto(p.texto, LIMITES.texto),
    };
    if (Object.values(portada).some(Boolean)) c.portada = portada;
  }

  const k = o.contacto as Record<string, unknown> | undefined;
  if (k && typeof k === 'object') {
    const wa = normalizarWhatsapp(texto(k.whatsapp, 20) ?? '');
    const correo = texto(k.correo, 254)?.toLowerCase();
    const contacto = {
      whatsapp: wa && whatsappValido(wa) ? wa : undefined,
      correo: correo && correoValido(correo) ? correo : undefined,
      horario: texto(k.horario, LIMITES.titulo),
    };
    if (Object.values(contacto).some(Boolean)) c.contacto = contacto;
  }

  const s = o.servicios as Record<string, unknown> | undefined;
  if (s && typeof s === 'object') {
    const servicios: Record<string, ServicioEditable> = {};
    for (const [id, v] of Object.entries(s).slice(0, 12)) {
      if (!ID.test(id) || !v || typeof v !== 'object') continue;
      const e = v as Record<string, unknown>;
      const fotos: FotoSubida[] = [];
      if (Array.isArray(e.fotos)) {
        for (const f of e.fotos.slice(0, MAX_FOTOS_SERVICIO)) {
          const ff = (f && typeof f === 'object' ? f : {}) as Record<string, unknown>;
          if (typeof ff.id !== 'string' || !ID_FOTO.test(ff.id)) continue;
          fotos.push({ id: ff.id, alt: texto(ff.alt, LIMITES.alt) ?? '', origen: ff.origen === 'obra' ? 'obra' : 'banco', ...(ff.formato === 'jpg' ? { formato: 'jpg' as const } : {}) });
        }
      }
      servicios[id] = {
        titulo: texto(e.titulo, LIMITES.corto),
        resumen: texto(e.resumen, LIMITES.texto),
        cta: texto(e.cta, LIMITES.cta),
        visible: e.visible === false ? false : undefined,
        sinFotoBase: e.sinFotoBase === true ? true : undefined,
        fotos: fotos.length ? fotos : undefined,
        pagina: sanearPagina(e.pagina),
      };
    }
    c.servicios = servicios;
  }

  if (Array.isArray(o.pasos)) {
    const pasos = o.pasos.slice(0, 4).map((x) => {
      const pp = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
      return { titulo: texto(pp.titulo, LIMITES.corto) ?? '', texto: texto(pp.texto, LIMITES.texto) ?? '' };
    });
    // Un campo vacío usa el texto de fábrica de ese paso.
    if (pasos.length === 4 && pasos.some((x) => x.titulo || x.texto)) c.pasos = pasos;
  }

  const q = o.preguntas as Record<string, unknown> | undefined;
  if (q && typeof q === 'object') {
    const preguntas: Record<string, { p?: string; r?: string }> = {};
    for (const [id, v] of Object.entries(q).slice(0, 20)) {
      if (!ID.test(id) || !v || typeof v !== 'object') continue;
      const e = v as Record<string, unknown>;
      preguntas[id] = { p: texto(e.p, LIMITES.titulo), r: texto(e.r, LIMITES.respuesta) };
    }
    c.preguntas = preguntas;
  }

  const m = o.mensaje as Record<string, unknown> | undefined;
  if (m && typeof m === 'object') {
    const cierre = texto(m.cierre, LIMITES.titulo);
    if (cierre) c.mensaje = { cierre };
  }

  if (typeof o.actualizado === 'number' && Number.isFinite(o.actualizado)) c.actualizado = o.actualizado;
  if (typeof o.por === 'string') c.por = texto(o.por, 254);
  return c;
}

/** Fotos que usa un contenido (para bajarlas en el build). */
export function fotosDe(c: Contenido): FotoSubida[] {
  return Object.values(c.servicios ?? {}).flatMap((s) => s.fotos ?? []);
}

export const extension = (f: { formato?: 'jpg' }) => (f.formato === 'jpg' ? 'jpg' : 'webp');
