import { sitio } from '../../content/sitio';

export default function Pasos() {
  return (
    <section className="bloque" id="como-trabajamos" aria-labelledby="pasos-titulo">
      <div className="pasos-cab">
        <p className="eti" data-aparecer><span className="eti-num">02</span>Cómo trabajamos</p>
        <h2 id="pasos-titulo" data-aparecer>Primero cotizamos por chat. Después verificamos en obra.</h2>
        <p className="texto-suave" data-aparecer>Cuatro pasos, sin visitas a ciegas ni compromisos antes de ver la propuesta.</p>
      </div>
      <ol className="pasos" data-stagger="90">
        {sitio.pasos.map((p, i) => (
          <li key={p.titulo} className="lamina">
            <span className="lamina-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
            <div>
              <h3>{p.titulo}</h3>
              <p>{p.texto}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
