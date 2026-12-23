/**
 * Todo lo que el agente puede decir. Las respuestas salen SOLO de aquí y del contenido de la web:
 * Claude ayuda a entender al cliente, pero no redacta. Así el agente no puede inventar un precio, un
 * plazo o una garantía que Nicolás no haya confirmado.
 */
import { definido, sitio } from '../../src/content/sitio.js';
import type { Intencion } from './tipos.js';

export const POLITICA = `${sitio.url}/politica-de-datos/`;

export const listaZonas = () => {
  const n = sitio.zonas.map((z) => z.nombre);
  return `${n.slice(0, -1).join(', ')} y ${n.at(-1)}`;
};

export const bienvenida = (nombre?: string) =>
  `Hola${nombre ? `, ${nombre}` : ''}. Soy el asistente virtual de ${sitio.nombre}. Le ayudo a pedir su cotización de vidrio templado y aluminio.`;

/** Respuestas a preguntas. Lo que falta por confirmar se dice así, sin adivinar. */
export function responderPregunta(i: Intencion): string | null {
  switch (i) {
    case 'precio':
      return 'El valor depende de las medidas, el tipo de vidrio, los perfiles y los herrajes. Prefiero no darle una cifra por aquí: el equipo le envía la cotización por este chat.';
    case 'tiempos':
      return 'El tiempo depende del trabajo y del vidrio. La cotización indica los tiempos previstos de fabricación e instalación, antes de que usted apruebe.';
    case 'garantia':
      return 'Las condiciones de garantía se las confirma el equipo con la cotización. Lo dejo anotado.';
    case 'pago':
      return 'La forma de pago se la confirma el equipo con la cotización. Lo dejo anotado.';
    case 'empresa':
      return definido(sitio.contacto.horario) ? `Nuestro horario es: ${sitio.contacto.horario}.` : 'Ese dato se lo confirma una persona del equipo. Lo dejo anotado.';
    case 'cobertura':
      return `Atendemos obras en ${listaZonas()}. Si queda en otro lugar, el equipo revisa la disponibilidad.`;
    case 'templado':
      return sitio.preguntas.find((p) => p.id === 'templado')?.r ?? null;
    case 'identidad':
      return `Soy un asistente virtual. Tomo los datos de su solicitud y una persona de ${sitio.nombre} prepara la cotización.`;
    default:
      return null;
  }
}

export const T = {
  servicio: '¿Qué necesita cotizar?',
  otroServicio: 'Cuénteme en una frase qué necesita y el equipo revisa si lo puede hacer.',
  ubicacion: 'Comparta la ubicación de la obra o escriba el barrio y el municipio.',
  ubicacionConZona: (zona: string) => `¿En qué parte de ${zona} queda la obra? Comparta la ubicación o escriba el barrio.`,
  municipio: () => `¿En qué municipio queda la obra? Atendemos ${listaZonas()}.`,
  fueraDeZona: (z: string) => `${z} no está entre nuestras zonas habituales (${listaZonas()}). Lo dejo anotado para que el equipo revise la disponibilidad.`,
  fueraDelMapa: 'Recibí la ubicación. Queda por fuera de nuestras zonas habituales, así que el equipo revisa la disponibilidad.',
  foto: 'También puede enviar una foto del espacio.',
  confirmar: `Si está bien, lo envío al equipo para preparar la cotización. Al confirmar, autoriza el uso de estos datos para atender su solicitud, según nuestra política: ${POLITICA}`,
  corregir: '¿Qué dato corregimos?',
  entregado: 'Listo. Su solicitud ya la tiene el equipo, que le responde por este chat con la cotización. Si la aprueba, vamos a la obra a verificar las medidas antes de fabricar.',
  humano: 'Le paso la conversación a una persona del equipo, que le responde por este chat.',
  urgencia: 'Por seguridad, aléjese del vidrio, no lo toque y mantenga a niños y mascotas lejos. Si hay una persona herida, llame al 123. Marco su caso como prioritario y se lo paso a una persona del equipo.',
  precioInsiste: 'Lo entiendo. No quiero darle un valor que después cambie: el precio lo define el equipo con los datos de su obra. ¿Seguimos con la solicitud o prefiere hablar con una persona?',
  avisado: 'Su mensaje queda en este chat para la persona del equipo que lo va a atender.',
  noEntendi: 'No le entendí bien.',
  noLeo: 'Por ahora leo textos, fotos y ubicaciones.',
  borrado: 'Borré los datos de su solicitud que tenía este asistente. Si vuelve a escribir, empezamos de cero.',
} as const;
