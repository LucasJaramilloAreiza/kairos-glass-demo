import { numeroWhatsApp, servicioPorId, sitio, zonaPorId } from '../content/sitio';

export interface DatosCotizacion {
  nombre?: string;
  /** id del catálogo, «otro» o vacío. */
  servicio?: string;
  servicioOtro?: string;
  /** id de zona, «otra» o vacío. */
  zona?: string;
  zonaOtra?: string;
  detalle?: string;
  /** Medidas aproximadas en cm (opcionales). Para techos, «alto» es el fondo. */
  ancho?: number;
  alto?: number;
}

const limpio = (t?: string) => (t ?? '').replace(/\s+/g, ' ').trim();

/**
 * Redacta el mensaje de cotización.
 * Ej.: «Hola, Kairos Glass. Quisiera cotizar una división de baño en Soacha. Les comparto la ubicación de la obra.».
 */
export function redactarMensaje(d: DatosCotizacion = {}): string {
  const nombre = limpio(d.nombre);
  const s = d.servicio && d.servicio !== 'otro' ? servicioPorId(d.servicio) : undefined;
  const objeto = s ? s.objeto : d.servicio === 'otro' && limpio(d.servicioOtro) ? limpio(d.servicioOtro).toLowerCase() : '';
  const z = d.zona && d.zona !== 'otra' ? zonaPorId(d.zona) : undefined;
  const lugar = z ? z.nombre : d.zona === 'otra' ? limpio(d.zonaOtra) : '';

  const partes = [nombre ? `Hola, Kairos Glass. Soy ${nombre}.` : 'Hola, Kairos Glass.'];
  if (objeto && lugar) partes.push(`Quisiera cotizar ${objeto} en ${lugar}.`);
  else if (objeto) partes.push(`Quisiera cotizar ${objeto}.`);
  else if (lugar) partes.push(`Quisiera una cotización para una obra en ${lugar}.`);
  else partes.push('Quisiera una cotización.');
  if (d.zona === 'otra' && lugar) partes.push('¿Tienen disponibilidad en esa zona?');
  if (d.ancho && d.alto) {
    const m2 = ((d.ancho * d.alto) / 10000).toLocaleString('es-CO', { maximumFractionDigits: 2 });
    partes.push(`Medidas aproximadas: ${d.ancho} × ${d.alto} cm (${m2} m²).`);
  }
  const detalle = limpio(d.detalle);
  if (detalle) partes.push(/[.?!]$/.test(detalle) ? detalle : `${detalle}.`);
  // Cierre corto (editable en el panel): se pide solo la ubicación.
  if (objeto || lugar) partes.push(sitio.mensaje.cierre);
  return partes.join(' ');
}

/** «573001234567» → «300 123 4567», como se lee en Colombia. Lo demás queda igual. */
export function telefonoLegible(n: string): string {
  return n.replace(/^57(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3').replace(/^1(\d{3})(\d{3})(\d{4})$/, '+1 $1 $2 $3');
}

/** Enlace wa.me. Sin texto, abre el chat vacío. No guarda nada en un servidor. */
export function enlaceWhatsApp(texto?: string, numero = numeroWhatsApp()): string {
  const base = `https://wa.me/${numero}`;
  return texto ? `${base}?text=${encodeURIComponent(texto)}` : base;
}
