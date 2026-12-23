/**
 * Lee un texto libre con reglas, sin inteligencia artificial. Es el respaldo cuando no hay clave de
 * Claude, cuando Claude tarda o cuando falla: el agente nunca se queda sin responder.
 */
import { sitio } from '../../src/content/sitio.js';
import type { Intencion, Lectura } from './tipos.js';

export const plano = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();

const LOCALIDADES = /\b(usaquen|chapinero|santa ?fe|san cristobal|usme|tunjuelito|bosa|kennedy|fontibon|engativa|barrios unidos|teusaquillo|martires|antonio narino|puente aranda|candelaria|rafael uribe|ciudad bolivar|cedritos|modelia|salitre|colina campestre|niza|rosales)\b/;
/** «chico» también es un tamaño y «suba», un verbo: solo cuentan como barrio si el texto lo deja claro. */
const LUGAR_CLARO = /\b(?:en|barrio|sector|localidad(?: de)?|parque)\s+(?:el\s+)?(chico|suba)\b|\b(chico (?:norte|reservado))\b|(?:^|,\s*)(suba)\s*(?:$|,)/;

/** Barrio o localidad de Bogotá que menciona el texto, o undefined. */
export function localidadEn(texto: string): string | undefined {
  const t = plano(texto);
  const claro = t.match(LUGAR_CLARO);
  return t.match(LOCALIDADES)?.[0] ?? claro?.[1] ?? claro?.[2] ?? claro?.[3] ?? (/chicó(?!\p{L})/iu.test(texto.normalize('NFC')) ? 'chico' : undefined);
}

const FUERA = ['Madrid', 'Facatativá', 'Tabio', 'Tocancipá', 'Gachancipá', 'Fusagasugá', 'Girardot', 'Subachoque', 'El Rosal', 'Sibaté', 'Guasca', 'Guatavita', 'Nemocón', 'Cogua', 'La Mesa', 'Anapoima', 'Villeta', 'Melgar', 'Silvania', 'Ubaté', 'Medellín', 'Cali', 'Barranquilla', 'Cartagena', 'Villavicencio', 'Tunja', 'Ibagué', 'Bucaramanga', 'Pereira', 'Manizales'];

/** Servicios que menciona, en el orden en que aparecen. «ducha» o «baño» solos cuentan si no hay otro más claro. */
export function serviciosEn(t: string): string[] {
  const enBano = /\b(duchas?|banos?)\b/.test(t);
  const reglas: [string, RegExp][] = [
    ['espejos', /\bespejos?\b/],
    ['pasamanos', /\b(barandas?|barandal(es)?|pasamanos?)\b/],
    ['techos', /\b(techos?|cubiertas?|marquesinas?|claraboyas?|pergolas?|domos?)\b/],
    ['ventaneria', /\b(ventanas?|ventanal(es)?|ventaneria)\b/],
    ['fachadas', enBano ? /\b(fachadas?|vitrinas?|oficinas?)\b/ : /\b(fachadas?|vitrinas?|cerramientos?|oficinas?|frente de(l)? local|puertas? de vidrio|division(es)? interior(es)?)\b/],
    ['banos', /\b(mamparas?|cabinas? de (bano|ducha)|division(es)?( de vidrio)? (de|para)( el| la| mi)? (bano|ducha)s?)\b/],
  ];
  const vistos = reglas.map(([id, r]) => ({ id, i: t.search(r) })).filter((x) => x.i >= 0).sort((a, b) => a.i - b.i).map((x) => x.id);
  if (!vistos.length && (enBano || /\bdivision(es)?\b/.test(t))) vistos.push('banos');
  return vistos.filter((id) => sitio.servicios.some((s) => s.id === id));
}

/** Pasa a centímetros. Sin unidad: menos de 10 son metros, más de 1000 son milímetros. */
function aCm(n: string, unidad = ''): number | undefined {
  const v = Number(n.replace(',', '.'));
  if (!Number.isFinite(v) || v <= 0) return undefined;
  const cm = /^mm|^mil/.test(unidad) ? v / 10 : /^c/.test(unidad) ? v : /^m/.test(unidad) || v < 10 ? v * 100 : v > 1000 ? v / 10 : v;
  return cm >= 10 && cm <= 2000 ? Math.round(cm) : undefined;
}

const NUM = '(\\d+(?:[.,]\\d+)?)';
const UNI = '(mm|milimetros?|cms?|centimetros?|mts?|metros?|m)?\\b';
const PAR = new RegExp(`${NUM}\\s*${UNI.replace('\\b', '')}\\s*(?:de (?:ancho|largo))?\\s*(?:x|×|\\*|por)\\s*${NUM}\\s*${UNI}`);

export function medidasEn(t: string): { ancho?: number; alto?: number } {
  const p = t.match(PAR);
  if (p) {
    const ancho = aCm(p[1], p[2] ?? p[4]), alto = aCm(p[3], p[4] ?? p[2]);
    return ancho && alto ? { ancho, alto } : {};
  }
  const una = (que: string) => {
    const a = t.match(new RegExp(`${NUM}\\s*${UNI}\\s*(?:de )?(?:${que})`)) ?? t.match(new RegExp(`(?:${que})(?: es)?(?: de|:)?\\s*${NUM}\\s*${UNI}`));
    return a ? aCm(a[1], a[2]) : undefined;
  };
  const ancho = una('ancho|largo'), alto = una('alto|altura|fondo');
  return { ...(ancho && { ancho }), ...(alto && { alto }) };
}

const INTENCIONES: [Intencion, RegExp][] = [
  ['borrar', /\b(borr|elimin|suprim)\w* (todos )?(mis|los) datos\b/],
  ['urgencia', /\b(emergencia|accidente|herid[oa]s?)\b|\bvidrios?\b.*\b(rompio|quebro|exploto|estallo|cayo|cayendo|roto|quebrado)\b|\b(rompio|quebro|exploto|estallo|cayo)\b.*\b(vidrio|ventana|division|espejo|baranda|puerta)\b/],
  ['humano', /\b(asesor[a]?|persona|humano|alguien|llamen|llamenme|llamar|llamada|encargado)\b/],
  ['identidad', /\b(bot|robot|inteligencia artificial|con quien hablo|quien eres|eres una? (maquina|ia))\b/],
  ['precio', /\b(precios?|costos?|valor(es)?|descuentos?|barat[oa]|tarifas?)\b|\bcuanto (me )?(cuesta|vale|sale|cobran|cobra|costaria|valdria|saldria)\b|\bcuanto es\b/],
  ['tiempos', /\bcuanto (tiempo|se demora|demora|tarda|tardan)\b|\b(plazos?|demora|tiempos? de)\b|\bcuando (queda|instalan|pueden|podrian|me entregan)\b/],
  ['garantia', /\bgarantias?\b/],
  ['pago', /\b(formas? de pago|medios? de pago|tarjeta|nequi|daviplata|transferencia|anticipo|abono|cuotas|financia\w*|credito)\b/],
  ['empresa', /\b(horarios?|a que hora|donde (quedan|estan)|showroom|sala de ventas|tienen (local|tienda|sede))\b/],
  ['cobertura', /\b(atienden|cubren|llegan|trabajan) (a|en|hasta)\b|\bque (zonas|municipios)\b|\bcobertura\b/],
  ['templado', /\b(que es|diferencia|seguro|resiste\w*)\b.*\btemplado\b|\btemplado\b.*\b(que es|diferencia|seguro|resiste\w*|comun|se rompe)\b/],
  ['sin_dato', /\b(no (las |lo |los )?(se|tengo)|aun no|todavia no|ni idea|despues (se )?l[aeo]s?)\b/],
  ['corregir', /\b(corregir|cambiar (el|la|un) (dato|servicio|zona|municipio|ubicacion|medida)|me equivoque|esta mal|no es asi)\b/],
  ['cotizar', /\b(cotiza\w*|presupuesto|propuesta|necesito|quiero|quisiera|busco|me interesa)\b/],
  ['si', /^(si|sip|claro|dale|listo|ok|okay|correcto|de una|perfecto|confirmo|confirmar|esta bien|asi esta bien|envielo|de acuerdo|si por favor|si senor|si senora)\b/],
  ['no', /^(no|nop|para nada)\b/],
  ['gracias', /\b(gracias|muy amable)\b/],
  ['saludo', /^(hola|buen[oa]s?|buen dia|que tal|saludos)\b/],
];

export function leerConReglas(texto: string): Lectura {
  const t = plano(texto);
  const r: Lectura = { servicios: serviciosEn(t), intencion: INTENCIONES.find(([, x]) => x.test(t))?.[0] ?? 'ninguna', ...medidasEn(t) };

  const zonas = sitio.zonas.map((z) => ({ id: z.id, i: t.search(new RegExp(`\\b${plano(z.nombre)}\\b`)) })).filter((z) => z.i >= 0);
  // «No es en Chía, es en Cota»: vale la última que menciona.
  if (zonas.length) r.zona = zonas.sort((a, b) => b.i - a.i)[0].id;
  else if (localidadEn(texto)) r.zona = 'bogota';
  else r.zonaOtra = FUERA.find((m) => new RegExp(`\\b(en|a|de|hasta) ${plano(m)}\\b|^${plano(m)}$`).test(t));

  const lugar = texto.match(/\b(?:barrio|sector|conjunto|edificio|vereda|centro comercial)\s+[^,.;\n]{2,60}/i)?.[0]
    ?? texto.match(/\b(?:calle|cll?|carrera|cra|kra?|kr|diagonal|dg|transversal|tv|avenida|av)\.?\s*\d+[^,.;\n]{0,50}/i)?.[0]
    ?? localidadEn(texto);
  if (lugar) r.lugar = lugar.trim();
  const nombre = texto.match(/\b(?:[Ss]oy|[Mm]e llamo|[Mm]i nombre es)\s+([A-ZÁÉÍÓÚÑ][\p{L}]+(?:\s[A-ZÁÉÍÓÚÑ][\p{L}]+)?)/u)?.[1];
  if (nombre) r.nombre = nombre;
  if (!r.zonaOtra) delete r.zonaOtra;
  return r;
}
