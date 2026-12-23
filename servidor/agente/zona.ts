import { mapa } from '../../src/content/mapa.js';

// Misma proyección y marco de extras/scripts/generar-mapa.py.
const LON0 = -74.33, LON1 = -73.77, LAT0 = 4.4, LAT1 = 5.1;

const poligonos = Object.entries(mapa.zonas).map(([id, z]) => ({
  id,
  anillos: z.d.split('M').filter(Boolean).map((a) => a.replace('Z', '').split('L').map((p) => p.split(' ').map(Number) as [number, number])),
}));

function dentro([x, y]: [number, number], anillo: [number, number][]): boolean {
  let si = false;
  for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
    const [xi, yi] = anillo[i], [xj, yj] = anillo[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) si = !si;
  }
  return si;
}

/** Zona de cobertura donde cae un punto, según los límites municipales del DANE. null = fuera de las zonas. */
export function zonaDelPunto(lat: number, lng: number): string | null {
  if (lng < LON0 || lng > LON1 || lat < LAT0 || lat > LAT1) return null;
  const p: [number, number] = [((lng - LON0) / (LON1 - LON0)) * mapa.ancho, ((LAT1 - lat) / (LAT1 - LAT0)) * mapa.alto];
  return poligonos.find((z) => z.anillos.some((a) => dentro(p, a)))?.id ?? null;
}

/** Del lienzo del mapa a coordenadas. Lo usa el simulador para enviar un punto. */
export const puntoDelMapa = (x: number, y: number) => ({
  lat: Number((LAT1 - (y / mapa.alto) * (LAT1 - LAT0)).toFixed(5)), lng: Number((LON0 + (x / mapa.ancho) * (LON1 - LON0)).toFixed(5)),
});
