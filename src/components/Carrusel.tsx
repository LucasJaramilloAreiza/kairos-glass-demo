import { useRef, useState } from 'react';
import { type Foto as TFoto } from '../content/sitio';
import Foto from './Foto';

interface Props {
  fotos: TFoto[];
  titulo: string;
  sizes: string;
  /** En el hero: la primera foto carga de inmediato y con prioridad alta (es el LCP). */
  principal?: boolean;
}

/**
 * Carrusel liviano de modelos por servicio (pedido de Nicolás, 19/12/2026).
 * - Sin librerías: desplazamiento horizontal con scroll-snap. En celular se desliza con el dedo.
 * - Solo baja la primera foto; las demás tienen loading="lazy" y el navegador las pide al acercarse.
 * - Sin JavaScript se puede desplazar igual. Con una sola foto no muestra controles.
 */
export default function Carrusel({ fotos, titulo, sizes, principal = false }: Props) {
  const pista = useRef<HTMLDivElement>(null);
  const [actual, setActual] = useState(0);

  if (fotos.length <= 1) return fotos[0] ? <Foto foto={fotos[0]} sizes={sizes} principal={principal} /> : null;

  const ir = (i: number) => {
    const el = pista.current;
    if (!el) return;
    const n = (i + fotos.length) % fotos.length;
    el.scrollTo({ left: n * el.clientWidth, behavior: document.documentElement.dataset.movimiento === 'soft' ? 'auto' : 'smooth' });
  };

  const alDesplazar = () => {
    const el = pista.current;
    if (el && el.clientWidth) setActual(Math.round(el.scrollLeft / el.clientWidth));
  };

  return (
    <div className="carrusel" role="region" aria-roledescription="carrusel" aria-label={`Modelos de ${titulo.toLowerCase()}`}>
      <div className="carrusel-pista" ref={pista} onScroll={alDesplazar} tabIndex={0}>
        {fotos.map((f, i) => (
          <div key={`${f.archivo}-${i}`} className="carrusel-item" role="group" aria-roledescription="modelo" aria-label={`${i + 1} de ${fotos.length}`}>
            <Foto foto={f} sizes={sizes} principal={principal && i === 0} />
          </div>
        ))}
      </div>
      <button type="button" className="carrusel-btn ant" aria-label="Modelo anterior" onClick={() => ir(actual - 1)}>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
      </button>
      <button type="button" className="carrusel-btn sig" aria-label="Modelo siguiente" onClick={() => ir(actual + 1)}>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><path d="m6 3 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
      </button>
      <p className="carrusel-puntos" aria-hidden="true">
        {fotos.map((_, i) => <span key={i} className={i === actual ? 'activo' : ''} />)}
      </p>
      <p className="carrusel-n" aria-live="polite">{actual + 1} / {fotos.length}</p>
    </div>
  );
}
