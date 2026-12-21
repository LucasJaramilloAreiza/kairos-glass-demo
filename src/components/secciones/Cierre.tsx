import { useEffect, useRef } from 'react';
import { iniciarEscena } from '../../motion/escena';
import { modoActual } from '../../motion/motion';
import { irAlFormulario } from '../../lib/seleccion';

/**
 * Cierre con la escena de luz sobre el vidrio como gesto secundario (la portada ahora enseña el producto).
 * La banda queda oscura en ambos temas para que la luz se lea. Se pausa fuera de pantalla.
 */
export default function Cierre() {
  const lienzo = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!lienzo.current) return;
    const escena = iniciarEscena(lienzo.current, { suave: () => modoActual() === 'soft' });
    (window as unknown as { __escena?: typeof escena }).__escena = escena;
    return () => escena.detener();
  }, []);

  return (
    <section className="cierre tinta" aria-labelledby="cierre-titulo">
      <canvas ref={lienzo} className="cierre-escena" aria-hidden="true" />
      <div className="cierre-txt">
        <p className="eti">Empiece con la ubicación</p>
        <h2 id="cierre-titulo" data-aparecer>Díganos qué necesita y dónde queda la obra. Con eso empezamos.</h2>
        <p data-aparecer>Le cotizamos por WhatsApp. Si tiene una foto o medidas aproximadas, también sirven. Cuando apruebe, verificamos en obra.</p>
        <a className="btn btn-p" href="#contacto" onClick={(e) => { e.preventDefault(); irAlFormulario(); }}>
          Preparar mi mensaje
        </a>
      </div>
    </section>
  );
}
