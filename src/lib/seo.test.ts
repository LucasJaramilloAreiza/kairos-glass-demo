import { describe, expect, it } from 'vitest';
import { datosEstructurados, imagenCompartir } from './seo';
import { sitio } from '../content/sitio';

describe('datos estructurados', () => {
  const [negocio] = datosEstructurados() as Record<string, any>[];

  it('tiene un areaServed por cada municipio', () => {
    expect(negocio.areaServed).toHaveLength(sitio.zonas.length);
    expect(negocio.areaServed.map((a: { name: string }) => a.name)).toContain('Soacha');
  });

  it('no publica marcadores POR-DEFINIR', () => {
    expect(JSON.stringify(datosEstructurados())).not.toContain('POR-DEFINIR');
  });

  it('usa una imagen absoluta de 1200 × 630', () => {
    expect(imagenCompartir.url.startsWith('https://')).toBe(true);
    expect([imagenCompartir.ancho, imagenCompartir.alto]).toEqual([1200, 630]);
  });
});
