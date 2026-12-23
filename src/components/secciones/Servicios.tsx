import { sitio } from '../../content/sitio';
import { elegirServicio } from '../../lib/seleccion';
import Carrusel from '../Carrusel';

export default function Servicios() {
  return (
    <section className="bloque" id="servicios" aria-labelledby="servicios-titulo">
      <div className="bloque-cab">
        <div>
          <p className="eti" data-aparecer><span className="eti-num">01</span>Servicios</p>
          <h2 id="servicios-titulo" data-aparecer>¿Qué quiere cotizar?</h2>
        </div>
        <p className="texto-suave bloque-nota" data-aparecer>
          Elija un servicio y le preparamos el mensaje. Solo le pediremos el municipio de la obra.
        </p>
      </div>
      <ul className="tarjetas" data-stagger="70">
        {sitio.servicios.map((s, i) => (
          <li key={s.id} className="tarjeta foco">
            {s.fotos.length ? (
              <Carrusel fotos={s.fotos} titulo={s.titulo} sizes="(min-width: 1000px) 31vw, (min-width: 640px) 46vw, 76vw" />
            ) : (
              <div className="foto-caja foto-pendiente" role="img" aria-label={`${s.titulo}: foto de obra real pendiente`}>
                <span aria-hidden="true">Foto de obra real · pendiente</span>
              </div>
            )}
            <div className="tarjeta-txt">
              <p className="tarjeta-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</p>
              {/* Toda la tarjeta lleva a la página del servicio; «Cotizar» queda encima como acción directa. */}
              <h3><a className="tarjeta-enlace" href={`/servicios/${s.id}/`}>{s.titulo}</a></h3>
              <p>{s.resumen}</p>
              <span className="enlace-detalle" aria-hidden="true">Ver tipos y especificaciones</span>
              <a
                className="enlace-cta"
                href="#contacto"
                data-servicio={s.id}
                onClick={(e) => { e.preventDefault(); elegirServicio(s.id, 'servicios'); }}
              >
                {s.cta}
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
              </a>
            </div>
          </li>
        ))}
      </ul>
      <p className="deslice" aria-hidden="true">
        Deslice para ver los {sitio.servicios.length} servicios
        <svg width="16" height="16" viewBox="0 0 16 16"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
      </p>
    </section>
  );
}
