import { useSyncExternalStore } from 'react';
import { esDemo } from '../content/sitio';
import { registrar } from './medicion';

/**
 * Selección compartida entre las tarjetas, el croquis y el formulario.
 * «Cotizar una división» en Servicios o tocar Soacha en el mapa llegan al formulario ya elegidos.
 */
export interface Seleccion { servicio: string; zona: string }

let estado: Seleccion = { servicio: '', zona: '' };
const oyentes = new Set<() => void>();
const SERVIDOR: Seleccion = { servicio: '', zona: '' };

export function obtener() { return estado; }

export function suscribir(fn: () => void) {
  oyentes.add(fn);
  return () => { oyentes.delete(fn); };
}

export function actualizar(parcial: Partial<Seleccion>) {
  estado = { ...estado, ...parcial };
  oyentes.forEach((f) => f());
}

export function useSeleccion() {
  return useSyncExternalStore(suscribir, obtener, () => SERVIDOR);
}

/** Pide al formulario que se muestre y enfoque el primer dato pendiente. */
export function irAlFormulario() {
  window.dispatchEvent(new CustomEvent('kg-ir-formulario'));
}

export function elegirServicio(id: string, lugar: string) {
  actualizar({ servicio: id });
  registrar('select_service', { service_id: id, placement: lugar });
  irAlFormulario();
}

export function elegirZona(id: string, lugar: string) {
  actualizar({ zona: id });
  registrar('select_zone', { zone: id, placement: lugar });
  irAlFormulario();
}

/** Abre WhatsApp con el texto o, en la demo, muestra el mensaje en pantalla. */
export function abrirWhatsApp(texto: string, url: string, datos: { placement: string; service_id?: string; zone?: string }) {
  registrar('whatsapp_click', { service_id: 'sin_elegir', zone: 'sin_elegir', ...datos });
  if (esDemo()) {
    window.dispatchEvent(new CustomEvent('kg-mensaje', { detail: { texto, url } }));
    return;
  }
  // Sin «noopener» en las opciones para saber si el navegador bloqueó la ventana; se corta opener a mano.
  const w = window.open(url, '_blank');
  if (w) w.opener = null;
  else window.dispatchEvent(new CustomEvent('kg-mensaje', { detail: { texto, url, bloqueado: true } }));
}
