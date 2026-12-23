/**
 * Todos los datos de Kairos Glass viven aquí.
 * Mientras Nicolás no los envíe, se usan marcadores POR-DEFINIR-* (se buscan con grep)
 * y la web muestra «Por definir». Datos ficticios según Ley 1581.
 *
 * Criterio comercial de Santiago (retro del 16/12/2026):
 * 1. Primero se cotiza por WhatsApp con fotos y medidas; después de aprobar se verifica en obra.
 * 2. Las 11 zonas de Nico, en una sola lista para selector, mapa y SEO.
 *
 * Reunión con Nicolás (19/12/2026): textos más simples (pedir solo la ubicación), varios modelos por
 * servicio en carrusel y edición desde el panel. Lo que Nicolás edite en /admin llega en contenido.json
 * y se aplica encima de estos valores con combinar().
 */

import { detalleServicios, type DetalleServicio } from './detalle-servicios.js';
import remoto from './contenido.json' with { type: 'json' };
import { type Contenido } from './editable';

export const POR_DEFINIR = 'Por definir';

export interface Foto {
  /** Nombre base del archivo (sin ancho ni extensión). */
  archivo: string;
  /** Carpeta pública. Por defecto /imagenes/referencia/; las fotos del panel van en /imagenes/panel/. */
  ruta?: string;
  /** Extensión de los archivos. Por defecto webp. */
  ext?: 'webp' | 'jpg';
  anchos: readonly number[];
  /** Proporción ancho / alto de los archivos. */
  proporcion: readonly [number, number];
  alt: string;
  /** referencia_ia: generada con IA; banco: banco de imágenes; obra: foto real autorizada. */
  origen: 'referencia_ia' | 'banco' | 'obra';
}

export interface Servicio {
  id: string;
  titulo: string;
  resumen: string;
  /** Texto del botón de la tarjeta, p. ej. «Cotizar una división». */
  cta: string;
  /** Pista para el campo de detalles cuando este servicio está elegido. */
  ayuda: string;
  /** Cómo se nombra en el mensaje: «Quisiera cotizar una división de baño…». */
  objeto: string;
  /** Primera foto del carrusel. Las demás se suben desde el panel. */
  foto: Foto | null;
  /** false mientras Nicolás no lo confirme. */
  confirmado: boolean;
}

export interface Zona {
  id: string;
  nombre: string;
  /** Posición en el croquis (0–100) y lado de la etiqueta para que no se encimen. */
  x: number;
  y: number;
  lado: 'izq' | 'der';
}

const ref = (archivo: string, alt: string): Foto => ({
  archivo, anchos: [480, 640, 768, 1080], proporcion: [3, 2], alt, origen: 'referencia_ia',
});

const base = {
  nombre: 'Kairos Glass',
  eslogan: 'Vidrio templado y aluminio en Bogotá y la Sabana',
  url: 'https://kairosglass.com',

  contacto: {
    // Número de prueba ficticio hasta recibir el real. Mientras sea POR-DEFINIR, la web está en modo demo
    // y muestra el mensaje en pantalla en lugar de abrir un número ficticio.
    whatsapp: 'POR-DEFINIR-WHATSAPP',
    whatsappPrueba: '573000000001',
    correo: 'POR-DEFINIR-CORREO',
    correoPrueba: 'contacto@ejemplo.test',
    horario: 'POR-DEFINIR-HORARIO',
  },

  portada: {
    titulo: ['Vidrio templado', 'y aluminio'],
    destacado: 'a medida',
    zona: 'Bogotá y la Sabana',
    texto: 'Cuéntenos qué necesita y dónde queda la obra. Le cotizamos por WhatsApp y, si aprueba, verificamos las medidas en obra.',
    foto: {
      archivo: '00-portada', anchos: [640, 720, 960, 1280, 1600], proporcion: [16, 9], origen: 'referencia_ia',
      alt: 'Referencia de un cerramiento de vidrio con perfiles oscuros frente a una terraza.',
    } satisfies Foto,
  },

  // Por confirmar con Nicolás. El menú, las tarjetas y el formulario salen de esta lista.
  servicios: [
    {
      id: 'banos', titulo: 'Divisiones de baño', cta: 'Cotizar una división', objeto: 'una división de baño',
      resumen: 'Paneles y puertas de vidrio templado para la ducha, a la medida.',
      ayuda: '¿Qué ancho tiene la ducha? Si aún no lo sabe, no importa: lo medimos en obra.',
      foto: ref('01-divisiones', 'Imagen de referencia. División transparente de ducha con puerta y tirador metálico.'),
      confirmado: false,
    },
    {
      id: 'ventaneria', titulo: 'Ventanería en aluminio', cta: 'Cotizar ventanas', objeto: 'ventanas de aluminio',
      resumen: 'Ventanas nuevas o cambio de las actuales, en aluminio.',
      ayuda: '¿Cuántas ventanas son? ¿Se trata de un cambio o de una obra nueva?',
      foto: ref('02-ventaneria', 'Imagen de referencia. Detalle de una ventana de aluminio oscuro con dos hojas y vista a los cerros.'),
      confirmado: false,
    },
    {
      id: 'fachadas', titulo: 'Fachadas e interiores', cta: 'Cotizar un cerramiento', objeto: 'un cerramiento de vidrio',
      resumen: 'Frentes de local, oficinas y divisiones interiores en vidrio.',
      ayuda: '¿Es la entrada de un local o una división interior? ¿Necesita puerta?',
      foto: ref('03-fachadas', 'Imagen de referencia. Frente de local con puerta de vidrio y perfiles oscuros en una fachada de ladrillo.'),
      confirmado: false,
    },
    {
      id: 'espejos', titulo: 'Espejos a medida', cta: 'Cotizar un espejo', objeto: 'un espejo a medida',
      resumen: 'Espejos a la medida para baño, sala o habitación.',
      ayuda: '¿Dónde irá el espejo? Indique forma y medidas aproximadas si las tiene.',
      foto: ref('04-espejos', 'Imagen de referencia. Espejo rectangular sobre un mueble de madera y un lavamanos.'),
      confirmado: false,
    },
    {
      id: 'pasamanos', titulo: 'Pasamanos y barandas', cta: 'Cotizar una baranda', objeto: 'una baranda de vidrio',
      resumen: 'Barandas de vidrio para escaleras y balcones.',
      ayuda: '¿Es para escalera o balcón? ¿Cuántos tramos necesita?',
      foto: ref('05-pasamanos', 'Imagen de referencia. Baranda de vidrio junto a una escalera recta de madera.'),
      confirmado: false,
    },
    {
      id: 'techos', titulo: 'Techos en vidrio', cta: 'Cotizar una cubierta', objeto: 'una cubierta en vidrio',
      resumen: 'Cubiertas de vidrio para patios, terrazas y accesos.',
      ayuda: '¿Es patio, terraza o acceso? Indique si ya existe una estructura.',
      foto: ref('06-techos', 'Imagen de referencia. Cubierta transparente sobre un patio de ladrillo con estructura oscura.'),
      confirmado: false,
    },
  ] satisfies Servicio[],

  // Orden de Nico: primero la cotización virtual, después la visita.
  pasos: [
    { titulo: 'Escríbanos', texto: 'Díganos qué necesita y en qué municipio queda la obra.' },
    { titulo: 'Reciba la cotización', texto: 'Le enviamos la propuesta por WhatsApp, con materiales y tiempos.' },
    { titulo: 'Verificamos en obra', texto: 'Si la aprueba, vamos a la obra a confirmar las medidas.' },
    { titulo: 'Fabricamos e instalamos', texto: 'Fabricamos a la medida, instalamos y revisamos el resultado con usted.' },
  ],

  // Las 11 zonas de Nico. Una sola lista para el formulario, el croquis y el SEO.
  // Posiciones aproximadas del croquis (norte arriba, no está a escala).
  zonas: [
    { id: 'bogota', nombre: 'Bogotá', x: 57, y: 62, lado: 'der' },
    { id: 'chia', nombre: 'Chía', x: 49, y: 34, lado: 'der' },
    { id: 'cajica', nombre: 'Cajicá', x: 51, y: 23, lado: 'der' },
    { id: 'cota', nombre: 'Cota', x: 41, y: 43, lado: 'izq' },
    { id: 'zipaquira', nombre: 'Zipaquirá', x: 45, y: 9, lado: 'der' },
    { id: 'la-calera', nombre: 'La Calera', x: 76, y: 46, lado: 'der' },
    { id: 'sopo', nombre: 'Sopó', x: 66, y: 26, lado: 'der' },
    { id: 'funza', nombre: 'Funza', x: 30, y: 53, lado: 'izq' },
    { id: 'mosquera', nombre: 'Mosquera', x: 24, y: 62, lado: 'izq' },
    { id: 'tenjo', nombre: 'Tenjo', x: 32, y: 31, lado: 'izq' },
    { id: 'soacha', nombre: 'Soacha', x: 40, y: 85, lado: 'der' },
  ] satisfies Zona[],

  // Confianza. Las razones salen del proceso y del material (no son promesas nuevas).
  // Cifras y testimonios: SOLO datos reales de Nicolás. Mientras estén en POR-DEFINIR o vacíos, no se muestran.
  confianza: {
    razones: [
      { titulo: 'Propuesta clara por escrito', texto: 'La cotización llega por chat con el alcance, los materiales y los tiempos previstos, para que decida con calma.' },
      { titulo: 'Medidas verificadas antes de fabricar', texto: 'Con la propuesta aprobada visitamos la obra y confirmamos cada medida antes de cortar el vidrio.' },
      { titulo: 'Vidrio templado de seguridad', texto: 'El templado resiste mucho más que el vidrio común y, si se rompe, se fragmenta en trozos pequeños sin filos cortantes.' },
      { titulo: 'Bogotá y 10 municipios', texto: 'Atendemos obras en Bogotá y la Sabana. Si su obra queda en otro lugar, consulte la disponibilidad.' },
    ],
    cifras: [
      { valor: 'POR-DEFINIR-ANOS', etiqueta: 'años de experiencia' },
      { valor: 'POR-DEFINIR-OBRAS', etiqueta: 'obras entregadas' },
      { valor: 'POR-DEFINIR-GARANTIA', etiqueta: 'de garantía en la instalación' },
    ],
    // { texto: '…', autor: 'Nombre real con permiso', lugar: 'Chía', servicio: 'banos' }
    testimonios: [] as { texto: string; autor: string; lugar: string }[],
  },

  // Preguntas frecuentes. Respuestas neutras: nada que Nicolás no haya confirmado (precios, plazos, garantía).
  preguntas: [
    { id: 'precio', p: '¿Cuánto cuesta un trabajo en vidrio templado?', r: 'Depende de las medidas, el tipo y el espesor del vidrio, los perfiles y los herrajes. Escríbanos por WhatsApp qué necesita y dónde queda la obra, y le enviamos una propuesta detallada.' },
    { id: 'medidas', p: '¿Necesito tener las medidas exactas?', r: 'No. Para cotizar basta con saber qué necesita y dónde queda la obra; si tiene medidas aproximadas o una foto, ayudan. Las medidas exactas las tomamos en obra cuando usted aprueba la propuesta, antes de fabricar.' },
    { id: 'templado', p: '¿Qué diferencia hay entre el vidrio templado y el común?', r: 'El templado pasa por un tratamiento térmico que lo hace mucho más resistente a golpes y cambios de temperatura. Si se rompe, se deshace en fragmentos pequeños, por eso se usa en duchas, barandas y puertas.' },
    { id: 'tiempos', p: '¿Cuánto se demora la instalación?', r: 'Depende del trabajo y del vidrio. La propuesta indica los tiempos previstos de fabricación e instalación antes de que usted apruebe.' },
    { id: 'zona', p: '¿Atienden en mi municipio?', r: 'Atendemos Bogotá, Chía, Cajicá, Cota, Zipaquirá, La Calera, Sopó, Funza, Mosquera, Tenjo y Soacha. Si su obra queda en otro lugar, escríbanos y revisamos la disponibilidad.' },
  ],

  // Frase final del mensaje de WhatsApp (pedido de Nicolás: pedirle al cliente solo la ubicación).
  mensaje: {
    cierre: 'Les comparto la ubicación de la obra.',
  },

  titular: {
    razonSocial: 'POR-DEFINIR-TITULAR',
    nit: 'POR-DEFINIR-NIT',
    direccion: 'POR-DEFINIR-DIRECCION',
    correo: 'POR-DEFINIR-CORREO',
    fechaPolitica: 'POR-DEFINIR-FECHA',
  },
} as const;

export type IdServicio = (typeof base.servicios)[number]['id'];
export type IdZona = (typeof base.zonas)[number]['id'];

/** Valores de fábrica, sin lo editado en el panel. El editor los muestra como punto de partida. */
export const sitioBase = base;

/** Servicio ya combinado con lo que se editó en el panel. */
export interface ServicioWeb extends Servicio {
  id: IdServicio;
  /** Fotos del carrusel: la de referencia (si no se ocultó) y las subidas desde el panel. */
  fotos: Foto[];
  /** Página propia del servicio: lo de fábrica (detalle-servicios.ts) con lo editado en el panel. */
  detalle: DetalleServicio | null;
}

/** Aplica el contenido publicado desde el panel sobre los valores de fábrica. */
export function combinar(c: Contenido) {
  const usar = <T extends string>(nuevo: string | undefined, actual: T): T | string => nuevo || actual;
  const servicios: ServicioWeb[] = base.servicios.map((s) => {
    const e = c.servicios?.[s.id] ?? {};
    const subidas: Foto[] = (e.fotos ?? []).map((f) => ({
      archivo: f.id, ruta: '/imagenes/panel/', ext: f.formato === 'jpg' ? 'jpg' : 'webp', anchos: [480, 960], proporcion: [3, 2], origen: f.origen,
      alt: f.alt || `${e.titulo || s.titulo}: modelo de referencia.`,
    }));
    return {
      ...s,
      titulo: usar(e.titulo, s.titulo),
      resumen: usar(e.resumen, s.resumen),
      cta: usar(e.cta, s.cta),
      confirmado: s.confirmado,
      visible: e.visible !== false,
      fotos: [...(e.sinFotoBase || !s.foto ? [] : [s.foto]), ...subidas],
      detalle: detalleServicios[s.id] ? {
        ...detalleServicios[s.id],
        entrada: e.pagina?.entrada || detalleServicios[s.id].entrada,
        tipos: e.pagina?.tipos ?? detalleServicios[s.id].tipos,
        especificaciones: e.pagina?.especificaciones ?? detalleServicios[s.id].especificaciones,
        acabados: e.pagina?.acabados ?? detalleServicios[s.id].acabados,
        usos: e.pagina?.usos ?? detalleServicios[s.id].usos,
        preguntas: e.pagina?.preguntas ?? detalleServicios[s.id].preguntas,
      } : null,
    } as ServicioWeb & { visible: boolean };
  });
  return {
    ...base,
    contacto: {
      ...base.contacto,
      whatsapp: usar(c.contacto?.whatsapp, base.contacto.whatsapp),
      correo: usar(c.contacto?.correo, base.contacto.correo),
      horario: usar(c.contacto?.horario, base.contacto.horario),
    },
    portada: {
      ...base.portada,
      titulo: [usar(c.portada?.titulo1, base.portada.titulo[0]), usar(c.portada?.titulo2, base.portada.titulo[1])] as const,
      destacado: usar(c.portada?.destacado, base.portada.destacado),
      texto: usar(c.portada?.texto, base.portada.texto),
    },
    servicios: servicios.filter((s) => (s as ServicioWeb & { visible: boolean }).visible),
    pasos: base.pasos.map((q, i) => ({ titulo: usar(c.pasos?.[i]?.titulo, q.titulo), texto: usar(c.pasos?.[i]?.texto, q.texto) })),
    preguntas: base.preguntas.map((q) => ({ ...q, p: usar(c.preguntas?.[q.id]?.p, q.p), r: usar(c.preguntas?.[q.id]?.r, q.r) })),
    mensaje: { cierre: usar(c.mensaje?.cierre, base.mensaje.cierre) },
  };
}

/** Lo que muestra la web: valores de fábrica + lo publicado desde el panel (contenido.json). */
export const sitio = combinar(remoto as Contenido);

/** Muestra «Por definir» en lugar de un marcador. */
export function definido(valor: string): boolean {
  return !valor.startsWith('POR-DEFINIR');
}

export function mostrar(valor: string): string {
  return valor.startsWith('POR-DEFINIR') ? POR_DEFINIR : valor;
}

/** Número de WhatsApp utilizable: el real si existe, si no el de prueba. */
export function numeroWhatsApp(): string {
  const { whatsapp, whatsappPrueba } = sitio.contacto;
  return whatsapp.startsWith('POR-DEFINIR') ? whatsappPrueba : whatsapp;
}

/** Modo demo: no hay número real, así que el mensaje se muestra en pantalla. */
export function esDemo(): boolean {
  return sitio.contacto.whatsapp.startsWith('POR-DEFINIR');
}

export function servicioPorId(id: string) {
  return sitio.servicios.find((s) => s.id === id);
}

export function zonaPorId(id: string) {
  return sitio.zonas.find((z) => z.id === id);
}

/** srcset de una foto de /imagenes/referencia. */
export function srcset(f: Foto): string {
  return f.anchos.map((w) => `${f.ruta ?? '/imagenes/referencia/'}${f.archivo}-${w}.${f.ext ?? 'webp'} ${w}w`).join(', ');
}

export function src(f: Foto, ancho = f.anchos[1] ?? f.anchos[0]): string {
  return `${f.ruta ?? '/imagenes/referencia/'}${f.archivo}-${ancho}.${f.ext ?? 'webp'}`;
}
