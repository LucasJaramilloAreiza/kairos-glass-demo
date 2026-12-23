import { describe, expect, it } from 'vitest';
import { enlaceWhatsApp, redactarMensaje, telefonoLegible } from './whatsapp';

describe('enlaceWhatsApp', () => {
  it('usa el número de prueba mientras no hay número real', () => {
    expect(enlaceWhatsApp()).toBe('https://wa.me/573000000001');
  });
  it('muestra el celular como se lee en Colombia y no toca los marcadores', () => {
    expect(telefonoLegible('573000000002')).toBe('300 000 0002');
    expect(telefonoLegible('15550000001')).toBe('+1 555 000 0001');
    expect(telefonoLegible('POR-DEFINIR-WHATSAPP')).toBe('POR-DEFINIR-WHATSAPP');
  });
  it('codifica el texto', () => {
    expect(new URL(enlaceWhatsApp('Hola, Kairos')).searchParams.get('text')).toBe('Hola, Kairos');
  });
});

describe('redactarMensaje', () => {
  it('prueba de aceptación: división de baño en Soacha', () => {
    const t = redactarMensaje({ servicio: 'banos', zona: 'soacha', detalle: 'Tengo una foto y el ancho aproximado es 1,20 m' });
    expect(t).toContain('Hola, Kairos Glass. Quisiera cotizar una división de baño en Soacha.');
    expect(t).toContain('Tengo una foto y el ancho aproximado es 1,20 m.');
  });
  it('incluye el nombre si lo dan', () => {
    expect(redactarMensaje({ nombre: 'Ana (ficticio)', servicio: 'espejos', zona: 'chia' }))
      .toMatch(/^Hola, Kairos Glass\. Soy Ana \(ficticio\)\. Quisiera cotizar un espejo a medida en Chía\./);
  });
  it('fuera de zona pregunta por disponibilidad', () => {
    expect(redactarMensaje({ servicio: 'otro', servicioOtro: 'Puerta de ducha', zona: 'otra', zonaOtra: 'Facatativá' }))
      .toContain('Quisiera cotizar puerta de ducha en Facatativá. ¿Tienen disponibilidad en esa zona?');
  });
  it('termina pidiendo solo la ubicación', () => {
    expect(redactarMensaje({ servicio: 'banos', zona: 'soacha' }))
      .toBe('Hola, Kairos Glass. Quisiera cotizar una división de baño en Soacha. Les comparto la ubicación de la obra.');
  });
  it('sin datos arma un saludo simple', () => {
    expect(redactarMensaje()).toBe('Hola, Kairos Glass. Quisiera una cotización.');
  });
  it('incluye las medidas aproximadas y el área', () => {
    expect(redactarMensaje({ servicio: 'banos', zona: 'chia', ancho: 120, alto: 190 }))
      .toContain('Quisiera cotizar una división de baño en Chía. Medidas aproximadas: 120 × 190 cm (2,28 m²).');
  });
});
