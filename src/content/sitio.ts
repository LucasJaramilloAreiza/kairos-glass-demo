/**
 * Todos los datos de Kairos Glass viven aquí.
 * Mientras Nicolás no los envíe, se usan marcadores POR-DEFINIR-* (se buscan con grep)
 * y la web muestra «Por definir». Datos ficticios según Ley 1581.
 *
 * Criterio comercial de Santiago (retro del 16/12/2026):
 * 1. Primero se cotiza por WhatsApp con fotos y medidas; después de aprobar se verifica en obra.
 * 2. Las 11 zonas de Nico, en una sola lista para selector, mapa y SEO.
 */

export const POR_DEFINIR = 'Por definir';

export interface Foto {
  /** Nombre base del archivo en /imagenes/referencia (sin ancho ni extensión). */
  archivo: string;
  anchos: readonly number[];
  /** Proporción ancho / alto de los archivos. */
  proporcion: readonly [number, number];
  alt: string;
  /** referencia_ia: imagen generada con IA, solo orienta. obra: foto real autorizada. */
  origen: 'referencia_ia' | 'obra';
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

export const sitio = {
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
    texto: 'Cotizamos por WhatsApp con fotos y medidas aproximadas. Cuando apruebe la propuesta, verificamos las medidas en obra.',
    foto: {
      archivo: '00-portada', anchos: [640, 720, 960, 1280, 1600], proporcion: [16, 9], origen: 'referencia_ia',
      alt: 'Referencia de un cerramiento de vidrio con perfiles oscuros frente a una terraza.',
    } satisfies Foto,
  },

  // Por confirmar con Nicolás. El menú, las tarjetas y el formulario salen de esta lista.
  servicios: [
    {
      id: 'banos', titulo: 'Divisiones de baño', cta: 'Cotizar una división', objeto: 'una división de baño',
      resumen: 'Separe la ducha con un panel de vidrio a la medida. Si tiene una foto del espacio, envíela por WhatsApp.',
      ayuda: '¿Qué ancho tiene la ducha? Si aún no lo sabe, puede empezar con una foto.',
      foto: ref('01-divisiones', 'Imagen de referencia. División transparente de ducha con puerta y tirador metálico.'),
      confirmado: false,
    },
    {
      id: 'ventaneria', titulo: 'Ventanería en aluminio', cta: 'Cotizar ventanas', objeto: 'ventanas de aluminio',
      resumen: 'Cuéntenos cuántas ventanas necesita y si busca cambiarlas o instalarlas por primera vez.',
      ayuda: '¿Cuántas ventanas son? ¿Se trata de un cambio o de una obra nueva?',
      foto: ref('02-ventaneria', 'Imagen de referencia. Detalle de una ventana de aluminio oscuro con dos hojas y vista a los cerros.'),
      confirmado: false,
    },
    {
      id: 'fachadas', titulo: 'Fachadas e interiores', cta: 'Cotizar un cerramiento', objeto: 'un cerramiento de vidrio',
      resumen: 'Para un local o una oficina, indique si necesita cerrar el frente o dividir un espacio interior.',
      ayuda: '¿Es la entrada de un local o una división interior? ¿Necesita puerta?',
      foto: ref('03-fachadas', 'Imagen de referencia. Frente de local con puerta de vidrio y perfiles oscuros en una fachada de ladrillo.'),
      confirmado: false,
    },
    {
      id: 'espejos', titulo: 'Espejos a medida', cta: 'Cotizar un espejo', objeto: 'un espejo a medida',
      resumen: 'Indique dónde va el espejo, qué forma prefiere y cuánto mide la pared, si lo sabe.',
      ayuda: '¿Dónde irá el espejo? Indique forma y medidas aproximadas si las tiene.',
      foto: ref('04-espejos', 'Imagen de referencia. Espejo rectangular sobre un mueble de madera y un lavamanos.'),
      confirmado: false,
    },
    {
      id: 'pasamanos', titulo: 'Pasamanos y barandas', cta: 'Cotizar una baranda', objeto: 'una baranda de vidrio',
      resumen: 'Para escaleras o balcones, una foto del recorrido nos ayuda a entender cuántos tramos necesita.',
      ayuda: '¿Es para escalera o balcón? ¿Cuántos tramos necesita?',
      foto: ref('05-pasamanos', 'Imagen de referencia. Baranda de vidrio junto a una escalera recta de madera.'),
      confirmado: false,
    },
    {
      id: 'techos', titulo: 'Techos en vidrio', cta: 'Cotizar una cubierta', objeto: 'una cubierta en vidrio',
      resumen: 'Para un patio, una terraza o un acceso, cuéntenos qué área quiere cubrir y si ya hay estructura.',
      ayuda: '¿Es patio, terraza o acceso? Indique si ya existe una estructura.',
      foto: ref('06-techos', 'Imagen de referencia. Cubierta transparente sobre un patio de ladrillo con estructura oscura.'),
      confirmado: false,
    },
  ] satisfies Servicio[],

  // Orden de Nico: primero la cotización virtual, después la visita.
  pasos: [
    { titulo: 'Comparta su proyecto', texto: 'Envíenos el municipio, fotos y medidas aproximadas por WhatsApp. Si aún no las tiene, le indicamos cómo empezar.' },
    { titulo: 'Reciba la cotización', texto: 'Le enviamos por chat una propuesta con el alcance, los materiales y los tiempos previstos.' },
    { titulo: 'Verificamos en obra', texto: 'Una vez aprobada la propuesta, coordinamos la visita para confirmar las medidas antes de fabricar.' },
    { titulo: 'Fabricamos e instalamos', texto: 'Fabricamos a medida, coordinamos la instalación y revisamos el resultado con usted.' },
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
    { id: 'precio', p: '¿Cuánto cuesta un trabajo en vidrio templado?', r: 'Depende de las medidas, el tipo y el espesor del vidrio, los perfiles y los herrajes. Envíe fotos y medidas aproximadas por WhatsApp y le respondemos con una propuesta detallada.' },
    { id: 'medidas', p: '¿Necesito tener las medidas exactas?', r: 'No. Para cotizar bastan medidas aproximadas o una foto. Las medidas exactas las tomamos en obra cuando usted aprueba la propuesta, antes de fabricar.' },
    { id: 'templado', p: '¿Qué diferencia hay entre el vidrio templado y el común?', r: 'El templado pasa por un tratamiento térmico que lo hace mucho más resistente a golpes y cambios de temperatura. Si se rompe, se deshace en fragmentos pequeños, por eso se usa en duchas, barandas y puertas.' },
    { id: 'tiempos', p: '¿Cuánto se demora la instalación?', r: 'Depende del trabajo y del vidrio. La propuesta indica los tiempos previstos de fabricación e instalación antes de que usted apruebe.' },
    { id: 'zona', p: '¿Atienden en mi municipio?', r: 'Atendemos Bogotá, Chía, Cajicá, Cota, Zipaquirá, La Calera, Sopó, Funza, Mosquera, Tenjo y Soacha. Si su obra queda en otro lugar, escríbanos y revisamos la disponibilidad.' },
  ],

  titular: {
    razonSocial: 'POR-DEFINIR-TITULAR',
    nit: 'POR-DEFINIR-NIT',
    direccion: 'POR-DEFINIR-DIRECCION',
    correo: 'POR-DEFINIR-CORREO',
    fechaPolitica: 'POR-DEFINIR-FECHA',
  },
} as const;

export type IdServicio = (typeof sitio.servicios)[number]['id'];
export type IdZona = (typeof sitio.zonas)[number]['id'];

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
  return f.anchos.map((w) => `/imagenes/referencia/${f.archivo}-${w}.webp ${w}w`).join(', ');
}

export function src(f: Foto, ancho = f.anchos[1] ?? f.anchos[0]): string {
  return `/imagenes/referencia/${f.archivo}-${ancho}.webp`;
}
