/**
 * Todos los datos de Kairos Glass viven aquí.
 * Mientras Nicolás no los envíe, se usan marcadores POR-DEFINIR-* (se buscan con grep)
 * y la web muestra «Por definir». Datos ficticios según Ley 1581.
 */

export const POR_DEFINIR = 'Por definir';

export interface Servicio {
  id: string;
  titulo: string;
  resumen: string;
  /** Ruta de la foto de obra real. Vacía = espacio «Foto de obra real · pendiente». */
  foto: string;
}

export interface Municipio {
  nombre: string;
  /** Posición aproximada en el mapa ilustrado (0–100). */
  x: number;
  y: number;
}

export const sitio = {
  nombre: 'Kairos Glass',
  eslogan: 'Vidrio templado y aluminio en Bogotá y la Sabana',
  url: 'https://kairosglass.com',

  contacto: {
    // Número de prueba ficticio hasta recibir el real.
    whatsapp: 'POR-DEFINIR-WHATSAPP',
    whatsappPrueba: '573000000001',
    correo: 'POR-DEFINIR-CORREO',
    correoPrueba: 'contacto@ejemplo.test',
    horario: 'POR-DEFINIR-HORARIO',
  },

  // Por confirmar con Nicolás. La web muestra tantas tarjetas como servicios haya aquí.
  servicios: [
    { id: 'banos', titulo: 'Divisiones de baño', resumen: 'Vidrio templado a la medida para duchas y baños.', foto: '' },
    { id: 'ventaneria', titulo: 'Ventanería en aluminio', resumen: 'Ventanas corredizas y proyectantes en perfilería de aluminio para casas y oficinas.', foto: '' },
    { id: 'fachadas', titulo: 'Fachadas e interiores', resumen: 'Fachadas, divisiones de oficina y cerramientos en vidrio.', foto: '' },
    { id: 'espejos', titulo: 'Espejos', resumen: 'Espejos a la medida para baños, gimnasios y espacios comerciales.', foto: '' },
    { id: 'pasamanos', titulo: 'Pasamanos', resumen: 'Pasamanos y barandas en vidrio templado para escaleras y balcones.', foto: '' },
    { id: 'techos', titulo: 'Techos', resumen: 'Cubiertas y techos en vidrio para patios, terrazas y accesos.', foto: '' },
  ] satisfies Servicio[],

  pasos: [
    { titulo: 'Nos escribe', texto: 'Cuéntenos por WhatsApp qué necesita y dónde queda la obra.' },
    { titulo: 'Visitamos la obra', texto: 'Visitamos la obra para tomar medidas y revisar el espacio.' },
    { titulo: 'Recibe la propuesta', texto: 'Le enviamos la propuesta con materiales y tiempos.' },
    { titulo: 'Fabricamos e instalamos', texto: 'Fabricamos a la medida e instalamos en la fecha acordada.' },
  ],

  // Por confirmar con Nicolás. Posiciones aproximadas para el mapa ilustrado.
  municipios: [
    { nombre: 'Bogotá', x: 52, y: 72 },
    { nombre: 'Chía', x: 50, y: 40 },
    { nombre: 'Cajicá', x: 52, y: 30 },
    { nombre: 'Zipaquirá', x: 46, y: 14 },
    { nombre: 'Sopó', x: 66, y: 32 },
    { nombre: 'La Calera', x: 72, y: 52 },
    { nombre: 'Cota', x: 40, y: 50 },
    { nombre: 'Funza', x: 30, y: 62 },
    { nombre: 'Mosquera', x: 24, y: 70 },
    { nombre: 'Madrid', x: 16, y: 62 },
  ] satisfies Municipio[],

  titular: {
    razonSocial: 'POR-DEFINIR-TITULAR',
    nit: 'POR-DEFINIR-NIT',
    direccion: 'POR-DEFINIR-DIRECCION',
    correo: 'POR-DEFINIR-CORREO',
    fechaPolitica: 'POR-DEFINIR-FECHA',
  },
} as const;

/** Muestra «Por definir» en lugar de un marcador. */
export function mostrar(valor: string): string {
  return valor.startsWith('POR-DEFINIR') ? POR_DEFINIR : valor;
}

/** Número de WhatsApp utilizable: el real si existe, si no el de prueba. */
export function numeroWhatsApp(): string {
  const { whatsapp, whatsappPrueba } = sitio.contacto;
  return whatsapp.startsWith('POR-DEFINIR') ? whatsappPrueba : whatsapp;
}
