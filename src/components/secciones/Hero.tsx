import { useEffect, useRef } from 'react';
import { enlaceWhatsApp } from '../../lib/whatsapp';
import { iniciarEscena } from '../../motion/escena';
import { modoActual } from '../../motion/motion';

export default function Hero() {
  const lienzo = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!lienzo.current) return;
    const escena = iniciarEscena(lienzo.current, { suave: () => modoActual() === 'soft' });
    (window as unknown as { __escena?: typeof escena }).__escena = escena;
    return () => escena.detener();
  }, []);

  return (
    <section className="hero" aria-labelledby="hero-titulo">
      <canvas ref={lienzo} className="hero-escena" aria-hidden="true" />
      <div className="hero-txt">
        <p className="eti">Bogotá y la Sabana</p>
        <h1 id="hero-titulo">
          <span className="l">Vidrio templado</span> <span className="l">y aluminio,</span>{' '}
          <em className="l">a la medida de su obra.</em>
        </h1>
        <p className="lead">
          Divisiones de baño, ventanería, fachadas y espejos. Visitamos la obra para tomar medidas y le enviamos la propuesta.
        </p>
        <div className="ctas">
          <a className="btn btn-p" href={enlaceWhatsApp({})} target="_blank" rel="noopener">Cotizar por WhatsApp</a>
          <a className="btn btn-s" href="#servicios">Ver servicios</a>
        </div>
      </div>
    </section>
  );
}
