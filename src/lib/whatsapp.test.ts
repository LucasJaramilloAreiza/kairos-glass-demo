import { describe, expect, it } from 'vitest';
import { enlaceWhatsApp } from './whatsapp';

describe('enlaceWhatsApp', () => {
  it('usa el número de prueba mientras no hay número real', () => {
    expect(enlaceWhatsApp()).toBe('https://wa.me/573000000001');
  });
  it('arma el mensaje con los datos del formulario', () => {
    const url = new URL(enlaceWhatsApp({ nombre: 'Ana (ficticio)', servicio: 'Espejos', municipio: 'Chía' }));
    const texto = url.searchParams.get('text') ?? '';
    expect(texto).toContain('Nombre: Ana (ficticio)');
    expect(texto).toContain('Servicio: Espejos');
    expect(texto).toContain('Municipio: Chía');
  });
});
