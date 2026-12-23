import { useState, type MouseEvent } from 'react';
import { sitio } from '../../content/sitio';
import { mapa } from '../../content/mapa';
import { elegirZona, useSeleccion } from '../../lib/seleccion';

/**
 * Mapa de Bogotá y la Sabana con los límites reales de los municipios (DANE, MGN 2018), en SVG propio:
 * sin API de mapas ni teselas externas. Tocar un municipio abre el formulario con esa zona elegida.
 */
export default function Cobertura() {
  const { zona } = useSeleccion();
  const [encima, setEncima] = useState('');
  const elegir = (id: string, lugar: string) => (e: MouseEvent) => { e.preventDefault(); elegirZona(id, lugar); };

  return (
    <section className="bloque cobertura" id="cobertura" aria-labelledby="cobertura-titulo">
      <div className="cobertura-txt">
        <p className="eti" data-aparecer><span className="eti-num">04</span>Cobertura</p>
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
        <svg viewBox={`0 0 ${mapa.ancho} ${mapa.alto}`} role="group" aria-labelledby="mapa-titulo">
          <title id="mapa-titulo">Mapa de Bogotá y la Sabana con los 11 municipios donde trabajamos</title>
          <defs>
            <radialGradient id="mapa-luz" cx="45%" cy="55%" r="65%">
              <stop offset="0" className="luz-a" />
              <stop offset="1" className="luz-b" />
            </radialGradient>
          </defs>
          <rect width={mapa.ancho} height={mapa.alto} fill="url(#mapa-luz)" />
          <path className="mapa-vecinos" d={mapa.contexto} />
          {sitio.zonas.map((z) => {
            const m = mapa.zonas[z.id];
            if (!m) return null;
            return (
              <a key={z.id} href="#contacto" aria-label={`Cotizar en ${z.nombre}`} onClick={elegir(z.id, 'mapa')}
                onMouseEnter={() => setEncima(z.id)} onMouseLeave={() => setEncima('')} onFocus={() => setEncima(z.id)} onBlur={() => setEncima('')}
                className={`muni${z.id === 'bogota' ? ' principal' : ''}${zona === z.id ? ' activa' : ''}${encima === z.id ? ' encima' : ''}`}>
                <path d={m.d} />
              </a>
            );
          })}
          {/* Nombres encima de todos los municipios para que ningún borde los tape. */}
          <g className="mapa-nombres" aria-hidden="true">
            {sitio.zonas.map((z) => {
              const m = mapa.zonas[z.id];
              if (!m) return null;
              return (
                <g key={z.id} className={`nombre${z.id === 'bogota' ? ' principal' : ''}${zona === z.id ? ' activa' : ''}${encima === z.id ? ' encima' : ''}`}>
                  <circle cx={m.x} cy={m.y} r={z.id === 'bogota' ? 11 : 7} />
                  <text x={m.x} y={m.y + (z.id === 'bogota' ? 46 : 38)} textAnchor="middle">{z.nombre}</text>
                </g>
              );
            })}
          </g>
          <g className="norte" transform={`translate(${mapa.ancho - 60} 70)`}>
            <path className="norte-flecha" d="M0 -34 L-14 6 L0 -4 L14 6 Z" />
            <text y="34" textAnchor="middle">N</text>
          </g>
        </svg>
        <figcaption>Límites municipales: DANE, MGN 2018 · toque un municipio para cotizar</figcaption>
      </figure>
    </section>
  );
}
