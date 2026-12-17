import { sitio } from '../../content/sitio';
import { enlaceWhatsApp, redactarMensaje } from '../../lib/whatsapp';
import { abrirWhatsApp, elegirServicio } from '../../lib/seleccion';
import Foto from '../Foto';

/** Servicios con acceso directo desde la portada (los decide el taller por margen y capacidad). */
const ATAJOS = ['banos', 'ventaneria'];

export default function Hero() {
  const p = sitio.portada;
  const texto = redactarMensaje();
  const url = enlaceWhatsApp(texto);

  return (
    <section className="hero" aria-labelledby="hero-titulo">
      <div className="hero-txt">
        <p className="eti">{p.zona}</p>
        <h1 id="hero-titulo">
          <span className="l">{p.titulo[0]}</span> <span className="l">{p.titulo[1]}</span>{' '}
          <em className="l">{p.destacado}</em>
        </h1>
        <p className="lead">{p.texto}</p>
        <div className="ctas">
          <a
            className="btn btn-p"
            href={url}
            target="_blank"
            rel="noopener"
            onClick={(e) => { e.preventDefault(); abrirWhatsApp(texto, url, { placement: 'portada' }); }}
          >
            Cotizar por WhatsApp
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><path d="M5 11 11 5M6 5h5v5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
          </a>
          <a className="btn btn-s" href="#servicios">Ver servicios</a>
        </div>
      </div>
      <div className="hero-foto">
        <Foto foto={p.foto} principal sizes="(min-width: 960px) 50vw, calc(100vw - 2.5rem)" />
      </div>
      <div className="hero-atajos">
        <p className="hero-atajos-t" id="atajos-t">Cotice directo</p>
        <ul aria-labelledby="atajos-t">
          {ATAJOS.map((id) => sitio.servicios.find((s) => s.id === id)).filter(Boolean).map((s) => (
            <li key={s!.id}>
              <a className="chip" href="#contacto" onClick={(e) => { e.preventDefault(); elegirServicio(s!.id, 'portada'); }}>
                {s!.titulo}
                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16"><path d="M5 11 11 5M6 5h5v5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
              </a>
            </li>
          ))}
          <li><a className="chip" href="#servicios">Ver todos</a></li>
        </ul>
      </div>
    </section>
  );
}
