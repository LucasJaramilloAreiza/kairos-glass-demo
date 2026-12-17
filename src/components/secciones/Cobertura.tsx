import type { MouseEvent } from 'react';
import { sitio } from '../../content/sitio';
import { elegirZona, useSeleccion } from '../../lib/seleccion';

/**
 * Croquis de Bogotá y la Sabana (SVG propio, sin API de mapas): cerros orientales, río Bogotá y vías
 * principales. Tocar una zona abre el formulario con esa zona elegida. No está a escala.
 */
export default function Cobertura() {
  const { zona } = useSeleccion();
  const elegir = (id: string, lugar: string) => (e: MouseEvent) => { e.preventDefault(); elegirZona(id, lugar); };

  return (
    <section className="bloque cobertura" id="cobertura" aria-labelledby="cobertura-titulo">
      <div className="cobertura-txt">
        <p className="eti" data-aparecer>Cobertura</p>
        <h2 id="cobertura-titulo" data-aparecer>Bogotá y 10 municipios de la Sabana</h2>
        <p className="texto-suave" data-aparecer>Elija su zona y la llevamos al formulario.</p>
        <ul className="municipios" data-stagger="40">
          {sitio.zonas.map((z) => (
            <li key={z.id}>
              <a href="#contacto" className={zona === z.id ? 'activa' : undefined} aria-current={zona === z.id ? 'true' : undefined} onClick={elegir(z.id, 'cobertura')}>
                {z.nombre}
              </a>
            </li>
          ))}
        </ul>
        <p className="otra-zona texto-suave">
          ¿Su obra queda en otro lugar?{' '}
          <a href="#contacto" onClick={elegir('otra', 'cobertura')}>Consulte disponibilidad</a>
        </p>
      </div>
      <figure className="mapa" data-aparecer>
        <svg viewBox="0 0 100 100" role="group" aria-labelledby="mapa-titulo">
          <title id="mapa-titulo">Croquis de Bogotá y la Sabana con las 11 zonas donde trabajamos</title>
          <defs>
            <pattern id="cerro" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
              <line x1="0" y1="0" x2="0" y2="2.4" className="cerro-linea" />
            </pattern>
            <radialGradient id="mapa-luz" cx="55%" cy="58%" r="55%">
              <stop offset="0" className="luz-a" />
              <stop offset="1" className="luz-b" />
            </radialGradient>
          </defs>
          <rect width="100" height="100" fill="url(#mapa-luz)" />
          <path className="mapa-sabana" d="M8 50 C 10 26, 26 4, 46 2 C 66 1, 84 14, 88 38 C 92 62, 82 92, 56 96 C 30 99, 6 80, 8 50 Z" />
          {/* Cerros orientales */}
          <path className="cerros" d="M62 0 L70 0 L71 22 L69 40 L70 58 L68 78 L71 100 L63 100 L61 80 L63 60 L62 40 L64 22 Z" />
          <text className="mapa-rot" x="72.5" y="66" transform="rotate(84 72.5 66)">Cerros Orientales</text>
          {/* Río Bogotá */}
          <path className="rio" d="M38 0 C 36 15, 40 25, 36 38 S 29 55, 31 70 S 29 90, 25 100" />
          <text className="mapa-rot" x="17" y="86" transform="rotate(-72 17 86)">Río Bogotá</text>
          {/* Mancha urbana de Bogotá */}
          <path className="ciudad" d="M50 54 C 54 50, 61 51, 62 56 C 63 62, 62 70, 57 74 C 52 76, 47 71, 48 64 C 48 60, 47 57, 50 54 Z" />
          {/* Vías principales */}
          <g className="vias">
            <path d="M56 56 L52 45 L49 34 L51 23 L45 9" />
            <path d="M54 58 L41 43 L32 31" />
            <path d="M52 64 L30 53 L24 62" />
            <path d="M54 70 L40 85" />
            <path d="M61 57 L76 46" />
            <path d="M51 28 L66 26" />
          </g>
          {sitio.zonas.map((z) => {
            const der = z.lado === 'der';
            const principal = z.id === 'bogota';
            return (
              <a
                key={z.id}
                href="#contacto"
                className={`punto${principal ? ' principal' : ''}${zona === z.id ? ' activa' : ''}`}
                aria-label={`Cotizar en ${z.nombre}`}
                onClick={elegir(z.id, 'mapa')}
              >
                <circle className="punto-area" cx={z.x} cy={z.y} r="5" />
                <circle className="punto-halo" cx={z.x} cy={z.y} r={principal ? 3.6 : 2.6} />
                <circle cx={z.x} cy={z.y} r={principal ? 1.9 : 1.25} />
                <text x={der ? z.x + 3.2 : z.x - 3.2} y={z.y + 1.2} textAnchor={der ? 'start' : 'end'}>{z.nombre}</text>
              </a>
            );
          })}
          <text className="norte" x="93" y="9" textAnchor="middle">N</text>
          <path className="norte-flecha" d="M93 11 L91.4 15 L93 14 L94.6 15 Z" />
        </svg>
        <figcaption>Croquis ilustrativo · no está a escala</figcaption>
      </figure>
    </section>
  );
}
