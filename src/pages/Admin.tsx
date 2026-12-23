import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Head } from 'vite-react-ssg';
import { Link } from 'react-router-dom';
import { sitio } from '../content/sitio';
import { borrarEventos, escucharEventos, leerEventos, remoto, type Evento } from '../lib/medicion';
import SelectorTema from '../components/SelectorTema';
// El editor solo lo baja quien abre «Editar la web»: no pesa en la página pública.
const Editor = lazy(() => import('../components/admin/Editor'));
import type { SeccionEditor } from '../components/admin/Editor';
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

const ICONOS = {
  resumen: 'M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z',
  visitas: 'M3 17l6-6 4 4 8-8M15 7h6v6',
  comportamiento: 'M5 3l13 8-6 1.5L9 19z',
  vivo: 'M3 12h4l3-8 4 16 3-8h4',
  inicio: 'M9 11l3 3 8-8M20 12v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h11',
  contacto: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1',
  portada: 'M3 11l9-7 9 7M5 10v10h14V10',
  capas: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5',
  pasos: 'M4 6h3M4 12h3M4 18h3M10 6h10M10 12h10M10 18h10',
  preguntas: 'M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4.5M12 18h.01M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18',
  chat: 'M4 5h16v11H8l-4 4z',
  reloj: 'M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18',
  ojo: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
  meta: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8M12 12h.01',
};

type Vista = 'resumen' | 'visitas' | 'comportamiento' | 'vivo' | 'e-inicio' | 'e-contacto' | 'e-portada' | 'e-servicios' | 'e-pasos' | 'e-preguntas' | 'e-mensaje' | 'e-publicaciones';
const VISTAS: { id: Vista; grupo: 'Métricas' | 'Editar la web'; titulo: string; desc: string; icono: string }[] = [
  { id: 'resumen', grupo: 'Métricas', titulo: 'Resumen', desc: 'Cómo va la web: visitas, clics a WhatsApp y la tendencia por día.', icono: ICONOS.resumen },
  { id: 'visitas', grupo: 'Métricas', titulo: 'Visitas y fuentes', desc: 'De dónde llegan las visitas (redes, Google, campañas) y cuántas terminan en WhatsApp.', icono: ICONOS.visitas },
  { id: 'comportamiento', grupo: 'Métricas', titulo: 'Comportamiento', desc: 'Qué servicios y zonas eligen, hasta dónde bajan y dónde deciden escribir.', icono: ICONOS.comportamiento },
  { id: 'vivo', grupo: 'Métricas', titulo: 'Actividad en vivo', desc: 'Cada acción de los visitantes, al instante. Sin datos personales.', icono: ICONOS.vivo },
  { id: 'e-inicio', grupo: 'Editar la web', titulo: 'Pendientes', desc: 'Lo que falta para tener la web completa y cómo publicar cambios.', icono: ICONOS.inicio },
  { id: 'e-contacto', grupo: 'Editar la web', titulo: 'Contacto', desc: 'WhatsApp, correo y horario que se muestran en la web.', icono: ICONOS.contacto },
  { id: 'e-portada', grupo: 'Editar la web', titulo: 'Portada', desc: 'El título y el texto que se ven al entrar.', icono: ICONOS.portada },
  { id: 'e-servicios', grupo: 'Editar la web', titulo: 'Servicios y fotos', desc: 'Nombre, descripción, botón y fotos del carrusel de cada servicio.', icono: ICONOS.capas },
  { id: 'e-pasos', grupo: 'Editar la web', titulo: 'Cómo trabajamos', desc: 'Los cuatro pasos del proceso.', icono: ICONOS.pasos },
  { id: 'e-preguntas', grupo: 'Editar la web', titulo: 'Preguntas frecuentes', desc: 'Preguntas y respuestas que se muestran al final de la página.', icono: ICONOS.preguntas },
  { id: 'e-mensaje', grupo: 'Editar la web', titulo: 'Mensaje de WhatsApp', desc: 'La frase con la que termina el mensaje que llega a WhatsApp.', icono: ICONOS.chat },
  { id: 'e-publicaciones', grupo: 'Editar la web', titulo: 'Publicaciones', desc: 'Las últimas versiones publicadas, para volver a una anterior.', icono: ICONOS.reloj },
];
function desdeHash(h: string): Vista {
  const x = h.replace(/^#/, '');
  if (x === 'editar') return 'e-inicio';
  const id = (x.startsWith('editar/') ? `e-${x.slice(7)}` : x) as Vista;
  return VISTAS.some((v) => v.id === id) ? id : 'resumen';
}

type FiltroFeed = 'todo' | 'whatsapp' | 'visitas' | 'formulario';
const NOMBRE_FILTRO: Record<FiltroFeed, string> = { todo: 'Todo', whatsapp: 'WhatsApp', visitas: 'Visitas', formulario: 'Formulario' };
const GRUPO_FEED: Record<Exclude<FiltroFeed, 'todo'>, string[]> = {
  whatsapp: ['whatsapp_click', 'copiar_mensaje'],
  visitas: ['visita', 'seccion', 'scroll', 'faq'],
  formulario: ['select_service', 'select_zone', 'quote_start', 'quote_error', 'medidas'],
};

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
  // Secciones del panel en el hash: #resumen, #visitas… y #editar/contacto…
  const [vista, setVista] = useState<Vista>('resumen');
  const [editorAbierto, setEditorAbierto] = useState(false);
  const [dias, setDias] = useState(30);
  const [filtroFeed, setFiltroFeed] = useState<FiltroFeed>('todo');
  // Con el editor abierto, una sesión vencida no lo cierra: se perdería lo que no se ha guardado.
  const conEditor = useRef(false);
  const [vencida, setVencida] = useState(false);
  useEffect(() => { if (vista.startsWith('e-')) { setEditorAbierto(true); conEditor.current = true; } }, [vista]);
  useEffect(() => {
    const leer = () => setVista(desdeHash(location.hash));
    leer();
    addEventListener('hashchange', leer);
    return () => removeEventListener('hashchange', leer);
  }, []);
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
        if (r.status === 401) {
          // Se sigue consultando: al entrar de nuevo en otra pestaña, el aviso se quita solo.
          if (conEditor.current) { setVencida(true); return; }
          setEstado('entrar'); setEventos([]); clearInterval(id); return;
        }
        setVencida(false);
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
      feed: [...filtrados].reverse().filter((e) => e.e !== 'campo').slice(0, 80),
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
    conEditor.current = false; setEditorAbierto(false); setVencida(false);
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

  const ver = (v: Vista) => { history.replaceState(null, '', `#${v.replace('e-', 'editar/')}`); setVista(v); window.scrollTo({ top: 0 }); };
  const info = VISTAS.find((x) => x.id === vista)!;
  const enEditor = vista.startsWith('e-');
  const enVivo = vista === 'resumen' || vista === 'comportamiento' || vista === 'vivo';
  const feedVisible = filtroFeed === 'todo' ? m.feed : m.feed.filter((e) => GRUPO_FEED[filtroFeed].includes(e.e));

  return (
    <div className="admin-app">
      {cabeza}
      <aside className="admin-lado" aria-label="Menú del panel">
        <div className="lado-marca">
          <span className="lado-logo" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24"><path d="M4 3h7v18H4zM13 3h7v8h-7zM13 13h7v8h-7z" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg></span>
          <span><strong>Kairos <b>Glass</b></strong><small>Panel de la web</small></span>
        </div>
        <nav className="lado-nav">
          {(['Métricas', 'Editar la web'] as const).map((g) => (
            <div key={g} className="lado-grupo">
              <p className="lado-titulo">{g}</p>
              <ul>
                {VISTAS.filter((x) => x.grupo === g).map((x) => (
                  <li key={x.id}>
                    <a href={`#${x.id.replace('e-', 'editar/')}`} aria-current={vista === x.id ? 'page' : undefined}
                      onClick={(e) => { e.preventDefault(); ver(x.id); }}>
                      <Icono d={x.icono} />
                      <span>{x.titulo}</span>
                      {x.id === 'vivo' && m.feed.length > 0 && <span className="lado-num">{m.feed.length}</span>}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="lado-pie">
          <span className={`pulso ${estado}`} aria-live="polite">
            {estado === 'vivo' ? (remoto ? 'En vivo' : 'En vivo · modo local') : estado === 'error' ? 'Sin conexión' : 'Conectando…'}
          </span>
          <div className="lado-fila">
            <SelectorTema />
            <Link className="btn btn-borde btn-chico" to="/" target="_blank">Ver la web ↗</Link>
          </div>
          {correo && (
            <div className="admin-cuenta">
              <span className="avatar" aria-hidden="true">{correo[0]?.toUpperCase()}</span>
              <span className="texto-suave" title={correo}>{correo}</span>
              <button type="button" className="btn btn-t btn-chico" onClick={cerrarSesion}>Salir</button>
            </div>
          )}
        </div>
      </aside>

      <main className="admin-main" id="contenido">
        <header className="admin-top">
          <div>
            <p className="eti">{info.grupo}</p>
            <h1>{info.grupo === 'Editar la web' && info.id === 'e-inicio' ? 'Editar la web' : info.titulo}</h1>
            <p className="texto-suave admin-desc">{info.desc}</p>
          </div>
          {enVivo && (
            <div className="segmentos" role="radiogroup" aria-label="Periodo">
              {(['hora', 'hoy', 'todo'] as Periodo[]).map((p) => (
                <button key={p} type="button" role="radio" aria-checked={periodo === p} onClick={() => setPeriodo(p)}>
                  {p === 'hora' ? 'Última hora' : p === 'hoy' ? 'Hoy' : 'Recientes'}
                </button>
              ))}
            </div>
          )}
        </header>

        {vencida && (
          <p className="acceso-aviso" role="alert">
            La sesión venció. Lo que escribió sigue aquí: <a href="/api/auth/entrar" target="_blank" rel="noopener">entre con Google en otra pestaña</a> y vuelva a esta para guardar.
          </p>
        )}

        {/* El editor queda montado al cambiar de sección para no perder cambios sin guardar. */}
        {(editorAbierto || enEditor) && (
          <div hidden={!enEditor}>
            <Suspense fallback={<p className="pulso" role="status">Cargando el editor…</p>}>
              <Editor seccion={(enEditor ? vista.slice(2) : 'inicio') as SeccionEditor} irA={(x) => ver(`e-${x}` as Vista)} />
            </Suspense>
          </div>
        )}

        {vista === 'resumen' && <>
          <section className="kpis" aria-label="Resumen del periodo">
            <Kpi titulo="Visitas" valor={m.sesiones} nota="sesiones anónimas" d={ICONOS.ojo} />
            <Kpi titulo="Clics a WhatsApp" valor={m.clics} nota="intención de contacto" d={ICONOS.chat} />
            <Kpi titulo="Conversión" valor={`${m.conversion} %`} nota="visitas que abrieron WhatsApp" d={ICONOS.meta} />
            <Kpi titulo="Servicio más pedido" valor={m.servicios[0] ? nombreServicio(m.servicios[0][0]) : '—'} nota={m.servicios[0] ? `${m.servicios[0][1]} ${m.servicios[0][1] === 1 ? 'selección' : 'selecciones'}` : 'sin datos aún'} d={ICONOS.capas} texto />
          </section>
          <div className="admin-grid">
            <Historial eventos={eventos} nuevo={nuevo} parte="tendencia" n={dias} setN={setDias} />
            <section className="tarjeta-admin" aria-labelledby="t-embudo">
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
            <section className="tarjeta-admin" aria-labelledby="t-ultimo">
              <div className="feed-cab">
                <h2 id="t-ultimo">Lo último</h2>
                <button type="button" className="btn btn-t btn-chico" onClick={() => ver('vivo')}>Ver todo</button>
              </div>
              <Feed eventos={m.feed.slice(0, 6)} vacio="Aún no hay actividad en este periodo." />
            </section>
          </div>
        </>}

        {vista === 'visitas' && (
          <div className="admin-grid">
            <Historial eventos={eventos} nuevo={nuevo} parte="fuentes" n={dias} setN={setDias} />
            <Lista titulo="Dispositivos" datos={m.dispositivos} nombre={(k) => DISPOSITIVO[k] ?? k} />
          </div>
        )}

        {vista === 'comportamiento' && <>
          <h2 className="admin-sub">Qué buscan</h2>
          <div className="admin-grid">
            <Lista titulo="Servicios elegidos" datos={m.servicios} nombre={nombreServicio} />
            <Lista titulo="Zonas elegidas" datos={m.zonas} nombre={nombreZona} base={m.sesiones} unidad="visitas" />
            <Lista titulo="Tamaño de los proyectos" datos={m.medidas} nombre={(k) => RANGO[k] ?? k} />
          </div>
          <h2 className="admin-sub">Cómo recorren la página</h2>
          <div className="admin-grid">
            <Lista titulo="Secciones vistas" datos={m.secciones} nombre={(k) => SECCION[k] ?? k} base={m.sesiones} unidad="visitas" />
            <Lista titulo="Hasta dónde bajan" datos={m.scroll} nombre={(k) => `${k} % de la página`} orden={false} base={m.sesiones} unidad="visitas" />
            <Lista titulo="Preguntas frecuentes abiertas" datos={m.preguntas} nombre={pregunta} />
          </div>
          <h2 className="admin-sub">Dónde deciden escribir</h2>
          <div className="admin-grid">
            <Lista titulo="Desde dónde abren WhatsApp" datos={m.lugares} nombre={(k) => LUGAR[k] ?? k} />
            <Lista titulo="Errores del formulario" datos={m.errores} nombre={(k) => ERROR[k] ?? k} />
            <Lista titulo="Tema elegido a mano" datos={m.temas} nombre={(k) => ({ claro: 'Claro', oscuro: 'Oscuro', sistema: 'Sistema' }[k] ?? k)} />
          </div>
        </>}

        {vista === 'vivo' && (
          <section className="tarjeta-admin ancho" aria-labelledby="t-feed">
            <div className="feed-cab">
              <h2 id="t-feed">Actividad en vivo</h2>
              <div className="historial-acc">
                <div className="segmentos" role="radiogroup" aria-label="Tipo de actividad">
                  {(Object.keys(NOMBRE_FILTRO) as FiltroFeed[]).map((f) => (
                    <button key={f} type="button" role="radio" aria-checked={filtroFeed === f} onClick={() => setFiltroFeed(f)}>{NOMBRE_FILTRO[f]}</button>
                  ))}
                </div>
                {!remoto && <button type="button" className="btn btn-t btn-chico" onClick={borrar}>Borrar datos de prueba</button>}
              </div>
            </div>
            <Feed eventos={feedVisible} vacio={`Abra la web en otra pestaña${remoto ? ' o en un celular' : ''} y toque un servicio, una zona del mapa o el botón de WhatsApp. Los eventos aparecen aquí al instante.`} />
          </section>
        )}

        {!enEditor && (
          <p className="admin-nota texto-suave">
            Solo se registran códigos (servicio, zona, sección y dispositivo). No se guardan nombres, teléfonos ni mensajes.
            Un clic a WhatsApp indica intención: las conversaciones recibidas, las cotizaciones y los pedidos los confirma el taller.
          </p>
        )}
      </main>
    </div>
  );
}

function Feed({ eventos, vacio }: { eventos: Evento[]; vacio: string }) {
  if (!eventos.length) return <p className="texto-suave vacio">{vacio}</p>;
  return (
    <ul className="feed">
      {eventos.map((ev, i) => (
        <li key={`${ev.t}-${i}`} className={`feed-${ev.e}`}>
          <time>{hora(ev.t)}</time>
          <span className="feed-e">{ETIQUETA[ev.e] ?? ev.e}</span>
          <span className="feed-d">{describir(ev)}</span>
          <span className="feed-disp">{DISPOSITIVO[ev.d]}</span>
        </li>
      ))}
    </ul>
  );
}

function Icono({ d }: { d: string }) {
  return <svg className="ico" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path d={d} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function Kpi({ titulo, valor, nota, d, texto }: { titulo: string; valor: string | number; nota: string; d: string; texto?: boolean }) {
  return (
    <div className="kpi">
      <p><Icono d={d} />{titulo}</p>
      <strong className={texto ? 'kpi-txt' : undefined}>{valor}</strong>
      <span>{nota}</span>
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
