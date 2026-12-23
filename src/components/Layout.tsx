import { useEffect, useRef, useState } from 'react';
import { Head } from 'vite-react-ssg';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { esDemo, sitio } from '../content/sitio';
import { enlaceWhatsApp, redactarMensaje } from '../lib/whatsapp';
import { abrirWhatsApp } from '../lib/seleccion';
import { iniciarMedicion, registrar } from '../lib/medicion';
import { seguirSistema } from '../lib/tema';
import { imagenCompartir } from '../lib/seo';
import { aplicarModo, iniciarMovimiento, modoActual, type Modo } from '../motion/motion';
import IconoWhatsApp from './IconoWhatsApp';
import SelectorTema from './SelectorTema';
import DialogoMensaje from './DialogoMensaje';

const menu = [
  { href: '/#servicios', texto: 'Servicios' },
  { href: '/#como-trabajamos', texto: 'Proceso' },
  { href: '/#cobertura', texto: 'Cobertura' },
  { href: '/#contacto', texto: 'Contacto' },
];

export default function Layout() {
  const { pathname } = useLocation();
  const admin = pathname.startsWith('/admin');
  const [modo, setModo] = useState<Modo>('full');
  const [abierto, setAbierto] = useState(false);
  const [flotante, setFlotante] = useState(false);
  const [arriba, setArriba] = useState(true);
  const boton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => { setModo(modoActual()); return seguirSistema(); }, []);
  useEffect(() => {
    if (admin) return;
    const fin = iniciarMovimiento();
    const finMedicion = iniciarMedicion();
    return () => { fin(); finMedicion(); };
  }, [pathname, admin]);

  // Cabecera: fondo de vidrio al bajar. Botón fijo: aparece cuando el CTA de la portada sale de pantalla.
  useEffect(() => {
    const alScroll = () => setArriba(scrollY < 24);
    addEventListener('scroll', alScroll, { passive: true });
    alScroll();
    // El botón fijo se esconde mientras se ve el CTA de la portada o del servicio, o el formulario (allí tapaba texto y campos).
    const vistos = new Set<Element>();
    const vigilados = [document.querySelector('.hero .ctas'), document.querySelector('.servicio-cab .servicio-acc'), document.querySelector('#contacto')].filter(Boolean) as Element[];
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => (e.isIntersecting ? vistos.add(e.target) : vistos.delete(e.target)));
      setFlotante(vistos.size === 0);
    }, { threshold: 0 });
    vigilados.forEach((v) => io.observe(v));
    if (!vigilados.length) setFlotante(true);
    return () => { removeEventListener('scroll', alScroll); io.disconnect(); };
  }, [pathname]);

  // Menú móvil: Escape cierra y devuelve el foco al botón; un clic fuera también cierra.
  useEffect(() => {
    if (!abierto) return;
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') { setAbierto(false); boton.current?.focus(); } };
    const fuera = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !boton.current?.contains(t)) setAbierto(false);
    };
    addEventListener('keydown', tecla);
    addEventListener('pointerdown', fuera);
    panel.current?.querySelector('a')?.focus();
    return () => { removeEventListener('keydown', tecla); removeEventListener('pointerdown', fuera); };
  }, [abierto]);

  const cambiarModo = () => {
    const nuevo: Modo = modo === 'full' ? 'soft' : 'full';
    aplicarModo(nuevo, true);
    setModo(nuevo);
    registrar('movimiento', { valor: nuevo });
  };

  const textoDirecto = redactarMensaje();
  const urlDirecta = enlaceWhatsApp(textoDirecto);

  if (admin) return <Outlet />;

  return (
    <>
      <Head htmlAttributes={{ lang: 'es-CO' }}>
        <meta property="og:locale" content="es_CO" />
        <meta property="og:site_name" content={sitio.nombre} />
        <meta property="og:image" content={imagenCompartir.url} />
        <meta property="og:image:secure_url" content={imagenCompartir.url} />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content={String(imagenCompartir.ancho)} />
        <meta property="og:image:height" content={String(imagenCompartir.alto)} />
        <meta property="og:image:alt" content={imagenCompartir.alt} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:image" content={imagenCompartir.url} />
        {__NO_INDEXAR__ && <meta name="robots" content="noindex" />}
      </Head>
      <div className="progreso" aria-hidden="true" />
      <a className="saltar" href="#contenido">Saltar al contenido</a>
      <header className={`cabecera${arriba ? '' : ' fija'}${abierto ? ' abierta' : ''}`}>
        <div className="cabecera-in">
        <Link to="/" className="marca" aria-label={`${sitio.nombre}, inicio`}>
          Kairos <b>Glass</b>
        </Link>
        <nav aria-label="Principal" className="nav-escritorio">
          <ul>
            {menu.map((m) => (
              <li key={m.href}><a href={m.href}>{m.texto}</a></li>
            ))}
          </ul>
        </nav>
        <div className="cabecera-acc">
          <SelectorTema />
          <a className="btn btn-borde btn-chico cotizar-cab" href="/#contacto">
            Cotizar
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16"><path d="M5 11 11 5M6 5h5v5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
          </a>
          <button
            ref={boton}
            type="button"
            className="btn btn-borde btn-chico boton-menu"
            aria-expanded={abierto}
            aria-controls="menu-movil"
            onClick={() => { setAbierto((a) => !a); if (!abierto) registrar('menu', { accion: 'abrir' }); }}
          >
            {abierto ? 'Cerrar' : 'Menú'}
          </button>
        </div>
        </div>
        <div id="menu-movil" ref={panel} className="menu-movil" hidden={!abierto}>
          <nav aria-label="Menú móvil">
            <ul>
              {menu.map((m) => (
                <li key={m.href}><a href={m.href} onClick={() => setAbierto(false)}>{m.texto}</a></li>
              ))}
            </ul>
          </nav>
          <a className="btn btn-p" href="/#contacto" onClick={() => setAbierto(false)}>Cotizar por WhatsApp</a>
          <div className="menu-tema"><span>Tema</span><SelectorTema /></div>
        </div>
      </header>
      <main id="contenido">
        <Outlet />
      </main>
      <footer className="pie">
        <div className="pie-marca">
          <p className="marca">Kairos <b>Glass</b></p>
          <p>{sitio.eslogan}.</p>
          <a className="btn btn-borde btn-chico" href="/#contacto">Cotizar por WhatsApp</a>
          <p className="pie-ia">Las imágenes marcadas «Ref. IA» son referencias generadas con IA, no obras de Kairos Glass.</p>
        </div>
        <nav aria-label="Servicios" className="pie-col">
          <p className="pie-t">Servicios</p>
          <ul>
            {sitio.servicios.map((s) => <li key={s.id}><Link to={`/servicios/${s.id}/`}>{s.titulo}</Link></li>)}
          </ul>
        </nav>
        <div className="pie-col">
          <p className="pie-t">Cobertura</p>
          <p className="pie-zonas">{sitio.zonas.map((z) => z.nombre).join(' · ')}</p>
        </div>
        <ul className="pie-col pie-legal">
          <li><Link to="/politica-de-datos">Política de tratamiento de datos</Link></li>
          <li>
            <button type="button" className="boton-modo" onClick={cambiarModo} aria-pressed={modo === 'soft'}>
              {modo === 'soft' ? 'Activar animaciones' : 'Reducir animaciones'}
            </button>
          </li>
        </ul>
        <p className="legal">© {sitio.nombre}.{esDemo() ? ' Vista previa con datos ficticios.' : ''}</p>
      </footer>
      <a
        className={`wa-flotante${flotante ? ' visible' : ''}`}
        href={urlDirecta}
        target="_blank"
        rel="noopener"
        aria-label="Escribir a Kairos Glass por WhatsApp"
        tabIndex={flotante ? undefined : -1}
        onClick={(e) => { e.preventDefault(); abrirWhatsApp(textoDirecto, urlDirecta, { placement: 'fijo' }); }}
      >
        <IconoWhatsApp tam={26} />
      </a>
      <DialogoMensaje />
    </>
  );
}
