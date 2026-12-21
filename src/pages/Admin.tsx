import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Head } from 'vite-react-ssg';
import { Link } from 'react-router-dom';
import { sitio } from '../content/sitio';
import { borrarEventos, escucharEventos, leerEventos, remoto, type Evento } from '../lib/medicion';
import SelectorTema from '../components/SelectorTema';
// El editor solo lo baja quien abre «Editar la web»: no pesa en la página pública.
const Editor = lazy(() => import('../components/admin/Editor'));
import Historial, { nombreFuente } from '../components/admin/Historial';

/**
 * Panel de interacciones. Lee los eventos anónimos en vivo:
 * - publicado: inicio de sesión con Google; el servidor valida el correo contra ADMIN_CORREOS y solo
 *   entonces entrega /api/eventos (ver servidor/panel.ts). Sin sesión no se muestra ningún dato;
 * - local (desarrollo y pruebas, sin servidor): desde otra pestaña de este navegador.
 * Un clic solo indica intención: las conversaciones, cotizaciones y pedidos los confirma el taller.
 */

const ETIQUETA: Record<string, string> = {
  visita: 'Visita', seccion: 'Vio sección', scroll: 'Bajó', select_service: 'Eligió servicio', select_zone: 'Eligió zona',
  quote_start: 'Empezó cotización', campo: 'Tocó campo', quote_error: 'Error en formulario', whatsapp_click: 'Clic a WhatsApp',
  copiar_mensaje: 'Copió el mensaje', tema: 'Cambió el tema', movimiento: 'Cambió animaciones', menu: 'Abrió el menú',
  medidas: 'Escribió medidas', faq: 'Abrió una pregunta',
};
const LUGAR: Record<string, string> = { portada: 'Portada', servicios: 'Tarjeta de servicio', fijo: 'Botón fijo', formulario: 'Formulario', cobertura: 'Lista de zonas', mapa: 'Mapa', dialogo: 'Ventana del mensaje', cierre: 'Banda final' };
const SECCION: Record<string, string> = { servicios: 'Servicios', 'como-trabajamos': 'Proceso', confianza: 'Por qué Kairos', cobertura: 'Cobertura', preguntas: 'Preguntas', contacto: 'Cotización' };
const RANGO: Record<string, string> = { 'menos-1m2': 'Menos de 1 m²', '1-3m2': '1 a 3 m²', '3-6m2': '3 a 6 m²', 'mas-6m2': 'Más de 6 m²' };
const pregunta = (id: string) => sitio.preguntas.find((q) => q.id === id)?.p ?? id;
const DISPOSITIVO: Record<string, string> = { movil: 'Celular', tablet: 'Tablet', escritorio: 'Escritorio' };
const ERROR: Record<string, string> = { servicio: 'Sin servicio', servicioOtro: 'Falta «otro» servicio', zona: 'Sin municipio', zonaOtra: 'Falta «otro» lugar', autorizo: 'Sin autorización' };

const nombreServicio = (id: string) => sitio.servicios.find((s) => s.id === id)?.titulo ?? (id === 'otro' ? 'Otro' : id === 'sin_elegir' ? 'Sin elegir' : id);
const nombreZona = (id: string) => sitio.zonas.find((z) => z.id === id)?.nombre ?? (id === 'otra' ? 'Otro lugar' : id === 'sin_elegir' ? 'Sin elegir' : id);

type Periodo = 'hora' | 'hoy' | 'todo';

function contar<T extends string>(lista: T[]) {
  const m = new Map<T, number>();
  for (const x of lista) m.set(x, (m.get(x) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

function describir(ev: Evento): string {
  const p = ev.p;
  switch (ev.e) {
    case 'select_service': return `${nombreServicio(String(p.service_id))} · ${LUGAR[String(p.placement)] ?? p.placement}`;
    case 'select_zone': return `${nombreZona(String(p.zone))} · ${LUGAR[String(p.placement)] ?? p.placement}`;
    case 'whatsapp_click': return [LUGAR[String(p.placement)] ?? p.placement, p.service_id && p.service_id !== 'sin_elegir' ? nombreServicio(String(p.service_id)) : '', p.zone && p.zone !== 'sin_elegir' ? nombreZona(String(p.zone)) : ''].filter(Boolean).join(' · ');
    case 'visita': return [p.nueva === 1 ? 'Nueva visita' : 'Otra página', p.fuente ? `desde ${nombreFuente(String(p.fuente))}` : '', p.campana ? `campaña ${String(p.campana).replace(/[-_]+/g, ' ')}` : ''].filter(Boolean).join(' · ');
    case 'seccion': return SECCION[String(p.id)] ?? String(p.id);
    case 'scroll': return `${p.pct} % de la página`;
    case 'quote_error': return ERROR[String(p.motivo)] ?? String(p.motivo);
    case 'campo': return String(p.id);
    case 'medidas': return [RANGO[String(p.rango)] ?? p.rango, p.service_id && p.service_id !== 'sin_elegir' ? nombreServicio(String(p.service_id)) : ''].filter(Boolean).join(' · ');
    case 'faq': return pregunta(String(p.id));
    case 'tema': return String(p.valor);
    case 'movimiento': return p.valor === 'soft' ? 'Reducidas' : 'Activas';
    case 'quote_start': return p.service_id && p.service_id !== 'sin_elegir' ? nombreServicio(String(p.service_id)) : '';
    default: return '';
  }
}

const hora = (t: number) => new Date(t).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

const ERROR_ACCESO: Record<string, string> = {
  'no-autorizado': 'Esa cuenta de Google no tiene acceso a este panel. Entre con un correo autorizado.',
  cancelado: 'Se canceló el inicio de sesión con Google.',
  vencido: 'El inicio de sesión tardó demasiado o se abrió en otra pestaña. Inténtelo de nuevo.',
  google: 'Google no confirmó la cuenta. Inténtelo de nuevo.',
  configuracion: 'El acceso al panel aún no está configurado en el servidor.',
};

type Estado = 'conectando' | 'vivo' | 'error' | 'entrar' | 'configuracion';

export default function Admin() {
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [periodo, setPeriodo] = useState<Periodo>('hoy');
  const [estado, setEstado] = useState<Estado>('conectando');
  const [correo, setCorreo] = useState('');
  const [aviso, setAviso] = useState('');
  const [nuevo, setNuevo] = useState(0);
  // Pestañas: métricas en vivo o edición de la web (#editar).
  const [pestana, setPestana] = useState<'metricas' | 'editar'>('metricas');
  const [editorAbierto, setEditorAbierto] = useState(false);
  useEffect(() => { if (pestana === 'editar') setEditorAbierto(true); }, [pestana]);
  useEffect(() => {
    const leer = () => setPestana(location.hash === '#editar' ? 'editar' : 'metricas');
    leer();
    addEventListener('hashchange', leer);
    return () => removeEventListener('hashchange', leer);
  }, []);
  const irA = (p: 'metricas' | 'editar') => { history.replaceState(null, '', p === 'editar' ? '#editar' : location.pathname); setPestana(p); };
  const ultimo = useRef(0);

  // Fuente local (solo en desarrollo y pruebas, sin servidor): otra pestaña de este navegador.
  useEffect(() => {
    if (remoto) return;
    setEventos(leerEventos());
    setEstado('vivo');
    const fin = escucharEventos((ev) => { setEventos((l) => [...l, ev].slice(-2000)); setNuevo(Date.now()); });
    const alStorage = (e: StorageEvent) => { if (e.key === 'kg-eventos') setEventos(leerEventos()); };
    addEventListener('storage', alStorage);
    return () => { fin(); removeEventListener('storage', alStorage); };
  }, []);

  // Publicado: primero la sesión de Google (la valida el servidor); luego /api/eventos cada 2 s.
  useEffect(() => {
    if (!remoto) return;
    const error = new URLSearchParams(location.search).get('error');
    if (error) {
      setAviso(ERROR_ACCESO[error] ?? 'No se pudo iniciar sesión.');
      history.replaceState(null, '', location.pathname);
    }
    let vivo = true;
    let id: ReturnType<typeof setInterval> | undefined;
    const traer = async () => {
      try {
        const r = await fetch(`/api/eventos?desde=${ultimo.current}`, { cache: 'no-store', credentials: 'same-origin' });
        if (r.status === 401) { setEstado('entrar'); setEventos([]); clearInterval(id); return; }
        const j = await r.json() as { ok: boolean; eventos?: Evento[] };
        if (!j.ok || !j.eventos) { setEstado('error'); return; }
        setEstado('vivo');
        if (j.eventos.length) {
          ultimo.current = j.eventos[j.eventos.length - 1].t;
          setEventos((l) => [...l, ...j.eventos!].slice(-3000));
          setNuevo(Date.now());
        }
      } catch { setEstado('error'); }
    };
    (async () => {
      try {
        const r = await fetch('/api/auth/sesion', { cache: 'no-store', credentials: 'same-origin' });
        const j = await r.json() as { ok: boolean; correo?: string; motivo?: string };
        if (!vivo) return;
        if (r.status === 503 || j.motivo === 'configuracion') { setEstado('configuracion'); return; }
        if (!j.ok || !j.correo) { setEstado('entrar'); return; }
        setCorreo(j.correo);
        await traer();
        id = setInterval(() => { if (vivo && document.visibilityState === 'visible') traer(); }, 2000);
      } catch { if (vivo) setEstado('error'); }
    })();
    return () => { vivo = false; clearInterval(id); };
  }, []);

  const filtrados = useMemo(() => {
    const ahora = Date.now();
    const inicioHoy = new Date(); inicioHoy.setHours(0, 0, 0, 0);
    const desde = periodo === 'hora' ? ahora - 3600_000 : periodo === 'hoy' ? inicioHoy.getTime() : 0;
    return eventos.filter((e) => e.t >= desde);
  }, [eventos, periodo, nuevo]);

  const m = useMemo(() => {
    const sesiones = new Set(filtrados.map((e) => e.s));
    const conEvento = (n: string, f: (e: Evento) => boolean = () => true) => new Set(filtrados.filter((e) => e.e === n && f(e)).map((e) => e.s));
    const vieronServicios = conEvento('seccion', (e) => e.p.id === 'servicios');
    const eligieron = conEvento('select_service');
    const empezaron = conEvento('quote_start');
    const whatsapp = conEvento('whatsapp_click');
    const clics = filtrados.filter((e) => e.e === 'whatsapp_click');
    const disp = new Map<string, string>();
    filtrados.forEach((e) => disp.set(e.s, e.d));
    return {
      sesiones: sesiones.size,
      clics: clics.length,
      conversion: sesiones.size ? Math.round((whatsapp.size / sesiones.size) * 100) : 0,
      embudo: [
        { t: 'Visitas', n: sesiones.size },
        { t: 'Vieron servicios', n: vieronServicios.size },
        { t: 'Eligieron un servicio', n: eligieron.size },
        { t: 'Empezaron la cotización', n: empezaron.size },
        { t: 'Abrieron WhatsApp', n: whatsapp.size },
      ],
      servicios: contar(filtrados.filter((e) => e.e === 'select_service').map((e) => String(e.p.service_id))),
      // Una visita cuenta una sola vez por zona, sección o profundidad, aunque repita la acción.
      zonas: porVisita(filtrados.filter((e) => e.e === 'select_zone' || (e.e === 'whatsapp_click' && e.p.zone && e.p.zone !== 'sin_elegir')), (e) => String(e.p.zone)),
      lugares: contar(clics.map((e) => String(e.p.placement))),
      dispositivos: contar([...disp.values()]),
      secciones: porVisita(filtrados.filter((e) => e.e === 'seccion'), (e) => String(e.p.id)),
      scroll: porVisita(filtrados.filter((e) => e.e === 'scroll'), (e) => String(e.p.pct)).sort((a, b) => Number(a[0]) - Number(b[0])),
      errores: contar(filtrados.filter((e) => e.e === 'quote_error').map((e) => String(e.p.motivo))),
      temas: contar(filtrados.filter((e) => e.e === 'tema').map((e) => String(e.p.valor))),
      medidas: contar(filtrados.filter((e) => e.e === 'medidas').map((e) => String(e.p.rango))),
      preguntas: contar(filtrados.filter((e) => e.e === 'faq').map((e) => String(e.p.id))),
      feed: [...filtrados].reverse().filter((e) => e.e !== 'campo').slice(0, 40),
    };
  }, [filtrados]);

  const borrar = async () => {
    if (!confirm('¿Borrar los eventos de prueba de este panel?')) return;
    if (remoto) {
      const r = await fetch('/api/eventos', { method: 'DELETE', credentials: 'same-origin' });
      if (r.status === 401) { setEstado('entrar'); return; }
    }
    borrarEventos();
    setEventos([]);
    ultimo.current = Date.now();
  };

  const cerrarSesion = async () => {
    await fetch('/api/auth/salir', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
    setCorreo(''); setEventos([]); setEstado('entrar');
  };

  const max = Math.max(1, m.embudo[0].n);

  const cabeza = (
    <Head>
      <title>Panel de interacciones · Kairos Glass</title>
      <meta name="robots" content="noindex, nofollow" />
      <meta name="description" content="Panel interno de Kairos Glass." />
    </Head>
  );

  // Sin sesión validada por el servidor no se muestra ningún dato: solo la pantalla de acceso.
  if (remoto && estado !== 'vivo' && estado !== 'error') {
    return (
      <div className="admin admin-acceso">
        {cabeza}
        <section className="acceso panel-vidrio" aria-labelledby="t-acceso">
          <p className="eti">Panel · {sitio.nombre}</p>
          <h1 id="t-acceso">Interacciones en vivo</h1>
          {estado === 'conectando' ? (
            <p className="pulso" role="status">Comprobando la sesión…</p>
          ) : estado === 'configuracion' ? (
            <p className="texto-suave" role="alert">{ERROR_ACCESO.configuracion} Revise las variables del panel en el hosting.</p>
          ) : (
            <>
              <p className="texto-suave">Entre con la cuenta de Google autorizada para ver las métricas desde cualquier dispositivo.</p>
              {aviso && <p className="acceso-aviso" role="alert">{aviso}</p>}
              <a className="btn btn-google" href="/api/auth/entrar">
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
                Entrar con Google
              </a>
              <p className="texto-suave acceso-nota">Solo entran los correos que Kairos Glass autorizó. Las métricas son anónimas: no se guardan nombres, teléfonos ni mensajes.</p>
            </>
          )}
          <Link className="btn btn-t btn-chico" to="/">Volver a la web</Link>
        </section>
      </div>
    );
  }

  return (
    <div className="admin">
      {cabeza}
      <header className="admin-cab">
        <div>
          <p className="eti">Panel · {sitio.nombre}</p>
          <h1>{pestana === 'editar' ? 'Editar la web' : 'Interacciones en vivo'}</h1>
          <div className="segmentos admin-pestanas" role="tablist" aria-label="Secciones del panel">
            <button type="button" role="tab" aria-selected={pestana === 'metricas'} onClick={() => irA('metricas')}>Métricas</button>
            <button type="button" role="tab" aria-selected={pestana === 'editar'} onClick={() => irA('editar')}>Editar la web</button>
          </div>
        </div>
        <div className="admin-acc">
          <span className={`pulso ${estado}`} aria-live="polite">
            {estado === 'vivo' ? (remoto ? 'En vivo · todos los dispositivos' : 'En vivo · este navegador (modo local)') : estado === 'error' ? 'Sin conexión con el registro' : 'Conectando…'}
          </span>
          {pestana === 'metricas' && <div className="segmentos" role="radiogroup" aria-label="Periodo de las métricas en vivo" title="Periodo de las tarjetas en vivo. El historial por día tiene su propio selector.">
            {(['hora', 'hoy', 'todo'] as Periodo[]).map((p) => (
              <button key={p} type="button" role="radio" aria-checked={periodo === p} onClick={() => setPeriodo(p)}>
                {p === 'hora' ? 'Última hora' : p === 'hoy' ? 'Hoy' : 'Recientes'}
              </button>
            ))}
          </div>}
          <SelectorTema />
          <Link className="btn btn-borde btn-chico" to="/" target="_blank">Abrir la web</Link>
          {correo && (
            <span className="admin-cuenta">
              <span className="texto-suave" title={correo}>{correo}</span>
              <button type="button" className="btn btn-t btn-chico" onClick={cerrarSesion}>Salir</button>
            </span>
          )}
        </div>
      </header>

      {/* El editor queda montado al cambiar de pestaña para no perder cambios sin guardar. */}
      {(editorAbierto || pestana === 'editar') && (
        <div hidden={pestana !== 'editar'}>
          <Suspense fallback={<p className="pulso" role="status">Cargando el editor…</p>}><Editor /></Suspense>
        </div>
      )}
      {pestana === 'metricas' && <>
      <section className="kpis" aria-label="Resumen">
        <div className="kpi"><p>Visitas</p><strong>{m.sesiones}</strong><span>sesiones anónimas</span></div>
        <div className="kpi"><p>Clics a WhatsApp</p><strong>{m.clics}</strong><span>intención de contacto</span></div>
        <div className="kpi"><p>Conversión a WhatsApp</p><strong>{m.conversion}%</strong><span>visitas que abrieron el chat</span></div>
        <div className="kpi"><p>Servicio más pedido</p><strong className="kpi-txt">{m.servicios[0] ? nombreServicio(m.servicios[0][0]) : '—'}</strong><span>{m.servicios[0] ? `${m.servicios[0][1]} selecciones` : 'sin datos aún'}</span></div>
      </section>

      <div className="admin-grid">
        <Historial eventos={eventos} nuevo={nuevo} />

        <section className="tarjeta-admin ancho" aria-labelledby="t-embudo">
          <h2 id="t-embudo">Embudo de la visita a WhatsApp</h2>
          <ol className="embudo">
            {m.embudo.map((f, i) => (
              <li key={f.t}>
                <span className="embudo-t">{f.t}</span>
                <span className="barra"><span style={{ width: `${(f.n / max) * 100}%` }} /></span>
                <span className="embudo-n">{f.n}{i > 0 && m.embudo[i - 1].n ? <small> · {Math.round((f.n / m.embudo[i - 1].n) * 100)}%</small> : null}</span>
              </li>
            ))}
          </ol>
        </section>

        <Lista titulo="Servicios elegidos" datos={m.servicios} nombre={nombreServicio} />
        <Lista titulo="Zonas elegidas" datos={m.zonas} nombre={nombreZona} base={m.sesiones} unidad="visitas" />
        <Lista titulo="Desde dónde abren WhatsApp" datos={m.lugares} nombre={(k) => LUGAR[k] ?? k} />
        <Lista titulo="Dispositivos" datos={m.dispositivos} nombre={(k) => DISPOSITIVO[k] ?? k} />
        <Lista titulo="Secciones vistas" datos={m.secciones} nombre={(k) => SECCION[k] ?? k} base={m.sesiones} unidad="visitas" />
        <Lista titulo="Hasta dónde bajan" datos={m.scroll} nombre={(k) => `${k} % de la página`} orden={false} base={m.sesiones} unidad="visitas" />
        <Lista titulo="Errores del formulario" datos={m.errores} nombre={(k) => ERROR[k] ?? k} />
        <Lista titulo="Tamaño de los proyectos (medidas escritas)" datos={m.medidas} nombre={(k) => RANGO[k] ?? k} />
        <Lista titulo="Preguntas frecuentes abiertas" datos={m.preguntas} nombre={pregunta} />
        <Lista titulo="Tema elegido a mano" datos={m.temas} nombre={(k) => ({ claro: 'Claro', oscuro: 'Oscuro', sistema: 'Sistema' }[k] ?? k)} />

        <section className="tarjeta-admin ancho" aria-labelledby="t-feed">
          <div className="feed-cab">
            <h2 id="t-feed">Actividad en vivo</h2>
            {!remoto && <button type="button" className="btn btn-t btn-chico" onClick={borrar}>Borrar datos de prueba</button>}
          </div>
          {m.feed.length === 0 ? (
            <p className="texto-suave vacio">Abra la web en otra pestaña{remoto ? ' o en un celular' : ''} y toque un servicio, una zona del mapa o el botón de WhatsApp. Los eventos aparecen aquí al instante.</p>
          ) : (
            <ul className="feed">
              {m.feed.map((ev, i) => (
                <li key={`${ev.t}-${i}`} className={`feed-${ev.e}`}>
                  <time>{hora(ev.t)}</time>
                  <span className="feed-e">{ETIQUETA[ev.e] ?? ev.e}</span>
                  <span className="feed-d">{describir(ev)}</span>
                  <span className="feed-disp">{DISPOSITIVO[ev.d]}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <p className="admin-nota texto-suave">
        Solo se registran códigos (servicio, zona, sección y dispositivo). No se guardan nombres, teléfonos ni mensajes.
        Un clic a WhatsApp indica intención: las conversaciones recibidas, las cotizaciones y los pedidos los confirma el taller.
      </p>
      </>}
    </div>
  );
}

/** Cuenta cada valor una vez por visita (sesión anónima). */
function porVisita(eventos: Evento[], clave: (e: Evento) => string): [string, number][] {
  const vistos = new Set<string>();
  const valores: string[] = [];
  for (const e of eventos) { const k = clave(e); const id = `${e.s}|${k}`; if (!vistos.has(id)) { vistos.add(id); valores.push(k); } }
  return contar(valores);
}

function Lista({ titulo, datos, nombre, orden = true, base, unidad }: { titulo: string; datos: [string, number][]; nombre: (k: string) => string; orden?: boolean; base?: number; unidad?: string }) {
  const total = base || datos.reduce((a, [, n]) => a + n, 0);
  const max = Math.max(1, ...datos.map(([, n]) => n));
  const filas = orden ? datos.slice(0, 7) : datos;
  return (
    <section className="tarjeta-admin">
      <h2>{titulo}</h2>
      {filas.length === 0 ? <p className="texto-suave vacio">Sin datos aún.</p> : (
        <ul className="ranking">
          {filas.map(([k, n]) => (
            <li key={k}>
              <span className="ranking-t">{nombre(k)}</span>
              <span className="barra"><span style={{ width: `${(n / max) * 100}%` }} /></span>
              <span className="ranking-n" title={unidad ? `${n} ${unidad} de ${total}` : undefined}>{n}<small> · {Math.round((n / total) * 100)}%</small></span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
