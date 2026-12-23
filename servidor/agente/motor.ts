/**
 * Cerebro del agente de WhatsApp: recibe el estado de la conversación y un mensaje, y devuelve el
 * estado nuevo y las respuestas. No llama a nadie ni guarda nada, así que el simulador, las pruebas y
 * el número de WhatsApp corren exactamente el mismo código.
 *
 * Recorrido: servicio → ubicación → medidas o foto (opcional) → resumen y autorización → una persona.
 * El cliente puede dar varios datos en un mensaje, preguntar o corregir en cualquier momento.
 */
import { servicioPorId, sitio, zonaPorId } from '../../src/content/sitio.js';
import { leerConReglas, plano } from './leer.js';
import { bienvenida, responderPregunta, T } from './textos.js';
import type { Aviso, Entrada, Estado, Ficha, Lectura, Respuesta, Salida } from './tipos.js';
import { zonaDelPunto } from './zona.js';

const corto = (t: string, n: number) => (t.length <= n ? t : `${t.slice(0, n - 1).trimEnd()}…`);
const MAX_NOTAS = 12;

export function estadoNuevo(nombre?: string): Estado {
  return {
    v: 1, etapa: 'servicio', ficha: { ...(nombre && { nombre: corto(nombre, 60) }), tambien: [], fotos: [], notas: [] },
    detalleListo: false, lugarListo: false, intentos: 0, vecesPrecio: 0, avisado: false,
  };
}

// ───────────────────────── cómo se nombran los datos ─────────────────────────

export const nombreServicio = (f: Ficha) => (f.servicio ? servicioPorId(f.servicio)?.titulo : undefined) ?? f.servicioOtro;
export const nombreZona = (f: Ficha) => (f.zona ? zonaPorId(f.zona)?.nombre : undefined) ?? f.zonaOtra;

export function medidasTexto(f: Ficha): string {
  if (f.ancho && f.alto) return `${f.ancho} × ${f.alto} cm (aproximadas)`;
  if (f.ancho) return `${f.ancho} cm de ancho (aproximado)`;
  if (f.alto) return `${f.alto} cm de alto (aproximado)`;
  return 'Se toman en obra';
}

export function lugarTexto(f: Ficha): string {
  const partes = [nombreZona(f), f.lugar && plano(f.lugar) !== plano(nombreZona(f) ?? '') ? f.lugar : '', f.punto ? 'ubicación compartida' : ''];
  return partes.filter(Boolean).join(', ') || 'Por definir';
}

function resumen(f: Ficha): string {
  return [
    '*Resumen de su solicitud*',
    `• Servicio: ${nombreServicio(f) ?? 'Por definir'}`,
    ...(f.tambien.length ? [`• También: ${f.tambien.map((id) => servicioPorId(id)?.titulo ?? id).join(', ')}`] : []),
    `• Obra: ${lugarTexto(f)}`,
    `• Medidas: ${medidasTexto(f)}`,
    ...(f.fotos.length ? [`• Fotos: ${f.fotos.length}`] : []),
  ].join('\n');
}

/** Mensaje que recibe la persona del equipo, listo para seguir la conversación. */
export function resumenAsesor(e: Estado, telefono: string, aviso: Aviso): string {
  const f = e.ficha;
  const titulo = { solicitud: 'Nueva solicitud de cotización', actualizacion: 'Datos nuevos en una solicitud', persona: 'Un cliente pide hablar con una persona', urgencia: 'PRIORITARIO: posible vidrio roto' }[aviso];
  return [
    `*${titulo}*`,
    `Cliente: ${f.nombre ?? 'Sin nombre'} (+${telefono.replace(/\D/g, '')})`,
    `Servicio: ${nombreServicio(f) ?? 'Por definir'}`,
    ...(f.tambien.length ? [`También: ${f.tambien.map((id) => servicioPorId(id)?.titulo ?? id).join(', ')}`] : []),
    `Obra: ${lugarTexto(f)}`,
    ...(f.punto ? [`Mapa: https://www.google.com/maps?q=${f.punto.lat},${f.punto.lng}`] : []),
    `Medidas: ${medidasTexto(f)}`,
    `Fotos: ${f.fotos.length || 'ninguna'}`,
    ...(f.notas.length ? ['En sus palabras:', ...f.notas.map((n) => `“${n}”`)] : []),
    `Autorizó el uso de sus datos: ${e.autorizado ? 'sí' : 'todavía no'}`,
    `Responder: https://wa.me/${telefono.replace(/\D/g, '')}`,
  ].join('\n');
}

// ───────────────────────── la siguiente pregunta ─────────────────────────

function etapaQueSigue(e: Estado): Estado['etapa'] {
  const f = e.ficha;
  if (!f.servicio && !f.servicioOtro) return e.etapa === 'otro_servicio' ? 'otro_servicio' : 'servicio';
  if (!f.zona && !f.zonaOtra) return f.lugar ? 'municipio' : 'ubicacion';
  if (!e.lugarListo && !f.lugar && !f.punto) return 'ubicacion';
  if (!e.detalleListo) return 'detalle';
  return 'confirmar';
}

function preguntar(e: Estado, antes = ''): Salida {
  const con = (t: string) => (antes ? `${antes}\n\n${t}` : t);
  const f = e.ficha;
  switch (e.etapa) {
    case 'servicio':
      return {
        tipo: 'lista', texto: con(T.servicio), boton: 'Ver servicios',
        opciones: [
          ...sitio.servicios.slice(0, 9).map((s) => ({ id: `s:${s.id}`, titulo: corto(s.titulo, 24), descripcion: corto(s.resumen, 72) })),
          { id: 's:otro', titulo: 'Otro trabajo', descripcion: 'Cuéntenos qué necesita' },
        ],
      };
    case 'otro_servicio': return { tipo: 'texto', texto: con(T.otroServicio) };
    case 'ubicacion': return { tipo: 'pedir_ubicacion', texto: con(nombreZona(f) ? T.ubicacionConZona(nombreZona(f)!) : T.ubicacion) };
    case 'municipio': return { tipo: 'texto', texto: con(T.municipio()) };
    case 'detalle': {
      const s = f.servicio ? servicioPorId(f.servicio) : undefined;
      const pregunta = f.fotos.length ? '¿Tiene medidas aproximadas? Si no, las tomamos en obra.'
        : `${f.ancho || f.alto || !s ? '¿Hay algún detalle que debamos saber?' : s.ayuda} ${T.foto}`;
      return { tipo: 'botones', texto: con(pregunta), botones: [{ id: 'd:seguir', titulo: f.fotos.length || f.ancho || f.alto ? 'Así está bien' : 'No tengo medidas' }] };
    }
    case 'corregir':
      return { tipo: 'botones', texto: con(T.corregir), botones: [{ id: 'c:servicio', titulo: 'Servicio' }, { id: 'c:ubicacion', titulo: 'Ubicación' }, { id: 'c:detalle', titulo: 'Medidas o foto' }] };
    default:
      return {
        tipo: 'botones', texto: con(`${resumen(f)}\n\n${T.confirmar}`),
        botones: [{ id: 'ok', titulo: 'Confirmar y enviar' }, { id: 'corregir', titulo: 'Corregir un dato' }, { id: 'humano', titulo: 'Hablar con alguien' }],
      };
  }
}

// ───────────────────────── aplicar lo que se entendió ─────────────────────────

/** Guarda los datos de la lectura y devuelve cómo contárselo al cliente. */
function aplicar(e: Estado, l: Lectura): string[] {
  const f = e.ficha;
  const nuevos: string[] = [];
  if (l.nombre) f.nombre = corto(l.nombre, 60);
  if (l.servicios.length) {
    const [primero, ...resto] = l.servicios;
    if (e.etapa === 'confirmar' || e.etapa === 'corregir' || (!f.servicio && !f.servicioOtro)) {
      if (f.servicio !== primero) { f.servicio = primero; delete f.servicioOtro; nuevos.push(servicioPorId(primero)!.titulo.toLowerCase()); }
    } else if (f.servicio !== primero) resto.unshift(primero);
    for (const id of resto) if (id !== f.servicio && !f.tambien.includes(id)) { f.tambien.push(id); nuevos.push(servicioPorId(id)!.titulo.toLowerCase()); }
    f.tambien = f.tambien.filter((id) => id !== f.servicio);
  }
  if (l.zona && l.zona !== f.zona) {
    // Cambió de municipio: el barrio y el punto de antes ya no sirven.
    if (f.zona || f.zonaOtra) { delete f.lugar; delete f.punto; e.lugarListo = false; }
    f.zona = l.zona; delete f.zonaOtra;
    nuevos.push(`obra en ${zonaPorId(l.zona)!.nombre}`);
  } else if (l.zonaOtra && !l.zona) {
    f.zonaOtra = corto(l.zonaOtra, 60); delete f.zona;
    e.lugarListo = true;
  }
  if (l.lugar) f.lugar = corto(l.lugar, 90);
  if (l.ancho || l.alto) {
    if (l.ancho) f.ancho = l.ancho;
    if (l.alto) f.alto = l.alto;
    e.detalleListo = true;
    nuevos.push(l.ancho && l.alto ? `${l.ancho} × ${l.alto} cm` : l.ancho ? `${l.ancho} cm de ancho` : `${l.alto} cm de alto`);
  }
  return nuevos;
}

const anotar = (f: Ficha, texto: string) => {
  const t = corto(texto.replace(/\s+/g, ' ').trim(), 280);
  if (t && f.notas.length < MAX_NOTAS) f.notas.push(t);
};

function pasarAPersona(e: Estado, motivo: 'pedido' | 'urgencia'): Respuesta {
  e.etapa = 'humano'; e.motivo = motivo; e.avisado = false;
  return { estado: e, salidas: [{ tipo: 'texto', texto: motivo === 'urgencia' ? T.urgencia : T.humano }], aviso: motivo === 'urgencia' ? 'urgencia' : 'persona' };
}

function confirmar(e: Estado, ahora: Date): Respuesta {
  e.etapa = 'entregado'; e.autorizado = ahora.toISOString(); e.avisado = false;
  return { estado: e, salidas: [{ tipo: 'texto', texto: T.entregado }], aviso: 'solicitud' };
}

export interface Contexto {
  /** Nombre del perfil de WhatsApp: evita preguntarlo. */
  nombre?: string;
  ahora?: Date;
  /** Lectura hecha por Claude. Sin ella se usan las reglas. */
  lectura?: Lectura | null;
}

export function responder(previo: Estado | null, entrada: Entrada, ctx: Contexto = {}): Respuesta {
  const nuevo = !previo;
  const e = previo ? structuredClone(previo) : estadoNuevo(ctx.nombre);
  const ahora = ctx.ahora ?? new Date();
  const seguir = (...antes: string[]): Respuesta => {
    if (e.etapa !== 'corregir') e.etapa = etapaQueSigue(e);
    // Se arma aquí porque el cliente puede presentarse en el primer mensaje.
    const saludo = nuevo ? bienvenida(e.ficha.nombre?.split(' ')[0]) : '';
    return { estado: e, salidas: [preguntar(e, [saludo, ...antes].filter(Boolean).join('\n\n'))] };
  };

  if (e.etapa === 'entregado' || e.etapa === 'humano') return despues(e, entrada, ctx, ahora);

  switch (entrada.tipo) {
    case 'otro':
      return seguir(T.noLeo);

    case 'ubicacion': {
      const zona = zonaDelPunto(entrada.lat, entrada.lng);
      const antes = e.ficha.zona;
      e.ficha.punto = { lat: entrada.lat, lng: entrada.lng };
      e.ficha.lugar = corto([entrada.nombre, entrada.direccion].filter(Boolean).join(', '), 90) || undefined;
      e.lugarListo = true; e.intentos = 0;
      if (e.etapa === 'corregir') e.etapa = 'confirmar';
      if (!zona) { delete e.ficha.zona; e.ficha.zonaOtra = 'Fuera de las zonas habituales'; return seguir(T.fueraDelMapa); }
      e.ficha.zona = zona; delete e.ficha.zonaOtra;
      const n = zonaPorId(zona)!.nombre;
      return seguir(antes && antes !== zona ? `Recibí la ubicación. El punto queda en ${n}, así que actualicé el municipio.` : `Recibí la ubicación: la obra queda en ${n}.`);
    }

    case 'foto': {
      const primera = e.ficha.fotos.length === 0;
      e.ficha.fotos.push(entrada.id);
      if (entrada.texto) { anotar(e.ficha, entrada.texto); aplicar(e, leerConReglas(entrada.texto)); }
      if (e.etapa === 'corregir') e.etapa = 'confirmar';
      // WhatsApp manda cada foto por separado: solo se responde a la primera de la tanda.
      if (!primera && e.etapa === 'detalle' && !e.detalleListo) return { estado: e, salidas: [] };
      return seguir('Recibí la foto. La ve la persona que prepara la cotización.');
    }

    case 'boton': return boton(e, entrada.id, ahora, seguir);

    case 'texto': {
      const l = ctx.lectura ?? leerConReglas(entrada.texto);
      if (l.intencion === 'borrar') return { estado: null, salidas: [{ tipo: 'texto', texto: T.borrado }] };
      const etapa = e.etapa;
      anotar(e.ficha, entrada.texto);
      const nuevos = aplicar(e, l);
      if (l.intencion === 'urgencia') return pasarAPersona(e, 'urgencia');
      if (l.intencion === 'humano') return pasarAPersona(e, 'pedido');

      const acuse = nuevos.length ? `Anoté: ${nuevos.join(', ')}.` : '';
      const fuera = l.zonaOtra && !l.zona ? T.fueraDeZona(l.zonaOtra) : '';
      const respuesta = responderPregunta(l.intencion) ?? '';
      if (l.intencion === 'precio' && ++e.vecesPrecio >= 2) {
        e.intentos = 0;
        return { estado: e, salidas: [{ tipo: 'botones', texto: T.precioInsiste, botones: [{ id: 'humano', titulo: 'Hablar con alguien' }, { id: 'seguir', titulo: 'Seguir aquí' }] }] };
      }
      if (nuevos.length || fuera || respuesta || l.lugar) {
        e.intentos = 0;
        if (etapa === 'corregir' && (nuevos.length || fuera || l.lugar)) e.etapa = 'confirmar';
        return seguir(acuse, fuera, respuesta);
      }

      if (etapa === 'confirmar' && l.intencion === 'si') return confirmar(e, ahora);
      if ((etapa === 'confirmar' && l.intencion === 'no') || l.intencion === 'corregir') { e.etapa = 'corregir'; return seguir(); }
      if (l.intencion === 'gracias' && !nuevo) return seguir('Con gusto.');
      if (l.intencion === 'saludo' || nuevo) return seguir();

      switch (etapa) {
        case 'otro_servicio': e.ficha.servicioOtro = corto(entrada.texto.trim(), 90); return seguir('Anotado.');
        case 'ubicacion':
          if (l.intencion === 'sin_dato' || l.intencion === 'no') {
            if (nombreZona(e.ficha)) { e.lugarListo = true; return seguir('No hay problema.'); }
            break;
          }
          // Un barrio o una dirección que las reglas no reconocen.
          if (l.intencion === 'ninguna') { e.ficha.lugar = corto(entrada.texto.trim(), 90); return seguir('Anotado.'); }
          break;
        case 'municipio':
          if (l.intencion === 'ninguna') { e.ficha.zonaOtra = corto(entrada.texto.trim(), 60); e.lugarListo = true; return seguir(T.fueraDeZona(e.ficha.zonaOtra)); }
          break;
        case 'detalle': e.detalleListo = true; return seguir(l.intencion === 'sin_dato' || l.intencion === 'no' ? 'No hay problema: las medidas se toman en obra.' : 'Anotado.');
        case 'confirmar': if (l.intencion === 'ninguna') return seguir('Lo agregué a su solicitud.'); break;
      }

      e.intentos++;
      if (e.intentos >= 2) {
        e.intentos = 0;
        return { estado: e, salidas: [{ tipo: 'botones', texto: `${T.noEntendi} ¿Quiere que siga una persona del equipo?`, botones: [{ id: 'humano', titulo: 'Hablar con alguien' }, { id: 'seguir', titulo: 'Seguir aquí' }] }] };
      }
      return seguir(l.intencion === 'cotizar' ? '' : T.noEntendi);
    }
  }
}

function boton(e: Estado, id: string, ahora: Date, seguir: (...t: string[]) => Respuesta): Respuesta {
  e.intentos = 0;
  if (id.startsWith('s:')) {
    const s = id.slice(2);
    if (s === 'otro') { delete e.ficha.servicio; e.etapa = 'otro_servicio'; return seguir(); }
    const servicio = servicioPorId(s);
    if (!servicio) return seguir();
    e.ficha.servicio = s; delete e.ficha.servicioOtro;
    return seguir(`Anoté: ${servicio.titulo.toLowerCase()}.`);
  }
  switch (id) {
    case 'd:seguir': e.detalleListo = true; return seguir();
    // Un botón viejo del chat no puede confirmar una solicitud incompleta.
    case 'ok': return etapaQueSigue(e) === 'confirmar' ? confirmar(e, ahora) : seguir();
    case 'humano': return pasarAPersona(e, 'pedido');
    case 'corregir': e.etapa = 'corregir'; return seguir();
    case 'c:servicio': delete e.ficha.servicio; delete e.ficha.servicioOtro; e.etapa = 'servicio'; return seguir();
    case 'c:ubicacion': delete e.ficha.zona; delete e.ficha.zonaOtra; delete e.ficha.lugar; delete e.ficha.punto; e.lugarListo = false; e.etapa = 'ubicacion'; return seguir();
    case 'c:detalle': delete e.ficha.ancho; delete e.ficha.alto; e.detalleListo = false; e.etapa = 'detalle'; return seguir();
    default: return seguir();
  }
}

/** La solicitud ya está con una persona: el agente no compite con ella. */
function despues(e: Estado, entrada: Entrada, ctx: Contexto, ahora: Date): Respuesta {
  const unaVez = (texto: string): Salida[] => {
    if (e.avisado) return [];
    e.avisado = true;
    return [{ tipo: 'texto', texto }];
  };
  if (entrada.tipo === 'texto') {
    const l = ctx.lectura ?? leerConReglas(entrada.texto);
    if (l.intencion === 'borrar') return { estado: null, salidas: [{ tipo: 'texto', texto: T.borrado }] };
    if (l.intencion === 'urgencia' && e.motivo !== 'urgencia') { anotar(e.ficha, entrada.texto); return pasarAPersona(e, 'urgencia'); }
    // Pide otra cotización: empieza una nueva y conserva quién es y dónde queda la obra.
    if (e.etapa === 'entregado' && l.servicios.length && l.intencion === 'cotizar') {
      const { nombre, zona, zonaOtra, lugar, punto } = e.ficha;
      const n = estadoNuevo(nombre);
      Object.assign(n.ficha, JSON.parse(JSON.stringify({ zona, zonaOtra, lugar, punto })));
      n.lugarListo = true;
      return responder(n, entrada, { ...ctx, ahora });
    }
    if (l.intencion === 'gracias') return { estado: e, salidas: unaVez('Con gusto.') };
    anotar(e.ficha, entrada.texto);
    return { estado: e, salidas: unaVez(T.avisado) };
  }
  if (entrada.tipo === 'foto') {
    e.ficha.fotos.push(entrada.id);
    if (entrada.texto) anotar(e.ficha, entrada.texto);
    return { estado: e, salidas: unaVez('Agregué la foto a su solicitud.'), aviso: 'actualizacion' };
  }
  if (entrada.tipo === 'ubicacion') {
    e.ficha.punto = { lat: entrada.lat, lng: entrada.lng };
    return { estado: e, salidas: unaVez('Agregué la ubicación a su solicitud.'), aviso: 'actualizacion' };
  }
  return { estado: e, salidas: entrada.tipo === 'otro' ? unaVez(T.avisado) : [] };
}
