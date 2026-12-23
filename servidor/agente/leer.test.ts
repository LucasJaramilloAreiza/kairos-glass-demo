import { describe, expect, it } from 'vitest';
import { leerConReglas } from './leer';
import { responder } from './motor';

describe('barrios que también son palabras comunes', () => {
  it.each(['el baño es chico', 'necesito una división, el baño es chico', 'un baño chico', 'es chico', 'quiero que suba hasta el techo'])('«%s» no es un lugar', (t) => {
    const l = leerConReglas(t);
    expect(l.zona).toBeUndefined();
    expect(l.lugar).toBeUndefined();
  });

  it.each(['queda en el Chicó', 'Chicó', 'barrio Chico', 'en chico norte', 'vivo en Suba', 'Suba', 'calle 140, Suba', 'para un local en Chapinero'])('«%s» es Bogotá', (t) => {
    const l = leerConReglas(t);
    expect(l.zona).toBe('bogota');
    expect(l.lugar).toBeTruthy();
  });

  it('«el baño es chico» pide la ubicación en lugar de suponer Bogotá', () => {
    const r = responder(null, { tipo: 'texto', texto: 'Necesito una división, el baño es chico' });
    expect(r.estado?.ficha.servicio).toBe('banos');
    expect(r.estado?.ficha.zona).toBeUndefined();
    expect(r.salidas[0].tipo).toBe('pedir_ubicacion');
  });

  it('«el baño es chico» no cambia una obra en Soacha', () => {
    const uno = responder(null, { tipo: 'texto', texto: 'Quisiera cotizar una división de baño en Soacha.' });
    const dos = responder(uno.estado, { tipo: 'texto', texto: 'el baño es chico' });
    expect(dos.estado?.ficha.zona).toBe('soacha');
  });
});
