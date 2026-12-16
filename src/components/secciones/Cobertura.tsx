import { sitio } from '../../content/sitio';

/** Mapa ilustrado ligero (SVG propio, sin API de mapas). Las posiciones son aproximadas. */
export default function Cobertura() {
  return (
    <section className="bloque cobertura" id="cobertura" aria-labelledby="cobertura-titulo">
      <div className="cobertura-txt">
        <p className="eti" data-aparecer>Cobertura</p>
        <h2 id="cobertura-titulo" data-aparecer>Trabajamos en Bogotá y la Sabana</h2>
        <p className="texto-suave" data-aparecer>Si su municipio no aparece, escríbanos y le confirmamos.</p>
        <ul className="municipios" data-stagger="50">
          {sitio.municipios.map((m) => <li key={m.nombre}>{m.nombre}</li>)}
        </ul>
      </div>
      <figure className="mapa" data-aparecer>
        <svg viewBox="0 0 100 90" role="img" aria-labelledby="mapa-titulo">
          <title id="mapa-titulo">Mapa ilustrativo de los municipios donde trabajamos</title>
          <defs>
            <radialGradient id="mapa-luz" cx="50%" cy="55%" r="60%">
              <stop offset="0" stopColor="rgb(143 214 198 / .18)" />
              <stop offset="1" stopColor="rgb(143 214 198 / 0)" />
            </radialGradient>
          </defs>
          <path className="mapa-sabana" d="M10 58 C 14 34, 30 10, 48 6 C 64 4, 80 18, 84 40 C 88 60, 76 84, 54 86 C 32 88, 8 80, 10 58 Z" />
          <rect width="100" height="90" fill="url(#mapa-luz)" />
          {sitio.municipios.map((m) => (
            <g key={m.nombre} className={m.nombre === 'Bogotá' ? 'punto principal' : 'punto'}>
              <circle cx={m.x} cy={m.y} r={m.nombre === 'Bogotá' ? 2.4 : 1.4} />
              <text x={m.x + 3} y={m.y + 1.2}>{m.nombre}</text>
            </g>
          ))}
        </svg>
        <figcaption>Ilustrativo · no está a escala</figcaption>
      </figure>
    </section>
  );
}
