import { numeroWhatsApp } from '../content/sitio';

export interface DatosContacto {
  nombre: string;
  municipio: string;
  servicio: string;
  mensaje: string;
}

/** Arma el enlace wa.me con el mensaje. No guarda nada en un servidor. */
export function enlaceWhatsApp(datos?: Partial<DatosContacto>, numero = numeroWhatsApp()): string {
  const base = `https://wa.me/${numero}`;
  if (!datos) return base;
  const lineas = [
    'Hola, Kairos Glass. Quisiera una cotización.',
    datos.nombre && `Nombre: ${datos.nombre}`,
    datos.servicio && `Servicio: ${datos.servicio}`,
    datos.municipio && `Municipio: ${datos.municipio}`,
    datos.mensaje && `Detalle: ${datos.mensaje}`,
  ].filter(Boolean);
  return `${base}?text=${encodeURIComponent(lineas.join('\n'))}`;
}
