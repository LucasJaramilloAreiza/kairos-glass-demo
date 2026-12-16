import { useEffect, useState } from 'react';
import { Head } from 'vite-react-ssg';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { sitio } from '../content/sitio';
import { enlaceWhatsApp } from '../lib/whatsapp';
import { aplicarModo, iniciarMovimiento, modoActual, type Modo } from '../motion/motion';
import IconoWhatsApp from './IconoWhatsApp';

const menu = [
  { href: '/#servicios', texto: 'Servicios' },
  { href: '/#como-trabajamos', texto: 'Cómo trabajamos' },
  { href: '/#cobertura', texto: 'Cobertura' },
  { href: '/#contacto', texto: 'Contacto' },
];

export default function Layout() {
  const { pathname } = useLocation();
  const [modo, setModo] = useState<Modo>('full');

  useEffect(() => { setModo(modoActual()); }, []);
  useEffect(() => iniciarMovimiento(), [pathname]);

  const cambiarModo = () => {
    const nuevo: Modo = modo === 'full' ? 'soft' : 'full';
    aplicarModo(nuevo, true);
    setModo(nuevo);
  };

  return (
    <>
      <Head htmlAttributes={{ lang: 'es-CO' }}>
        <meta property="og:locale" content="es_CO" />
        <meta property="og:site_name" content={sitio.nombre} />
      </Head>
      <div className="progreso" aria-hidden="true" />
      <a className="saltar" href="#contenido">Saltar al contenido</a>
      <header className="cabecera">
        <Link to="/" className="marca" aria-label={`${sitio.nombre}, inicio`}>
          Kairos <b>Glass</b>
        </Link>
        <nav aria-label="Principal">
          <ul>
            {menu.map((m) => (
              <li key={m.href}><a href={m.href}>{m.texto}</a></li>
            ))}
          </ul>
        </nav>
      </header>
      <main id="contenido">
        <Outlet />
      </main>
      <footer className="pie">
        <div>
          <p className="marca">Kairos <b>Glass</b></p>
          <p>{sitio.eslogan}.</p>
        </div>
        <ul>
          <li><Link to="/politica-de-datos">Política de tratamiento de datos</Link></li>
          <li>
            <button type="button" className="boton-modo" onClick={cambiarModo} aria-pressed={modo === 'soft'}>
              {modo === 'soft' ? 'Activar animaciones' : 'Reducir animaciones'}
            </button>
          </li>
        </ul>
        <p className="legal">© {sitio.nombre}. Vista previa con datos ficticios.</p>
      </footer>
      <a className="wa-flotante" href={enlaceWhatsApp()} target="_blank" rel="noopener" aria-label="Escribir a Kairos Glass por WhatsApp">
        <IconoWhatsApp tam={26} />
      </a>
    </>
  );
}
