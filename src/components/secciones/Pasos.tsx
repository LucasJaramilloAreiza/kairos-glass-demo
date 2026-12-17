import { sitio } from '../../content/sitio';

export default function Pasos() {
  return (
    <section className="bloque" id="como-trabajamos" aria-labelledby="pasos-titulo">
      <p className="eti" data-aparecer>Cómo trabajamos</p>
      <h2 id="pasos-titulo" data-aparecer>Primero cotizamos por chat. Después verificamos en obra.</h2>
      <ol className="pasos" data-stagger="90">
        {sitio.pasos.map((p) => (
          <li key={p.titulo} className="lamina">
            <h3>{p.titulo}</h3>
            <p>{p.texto}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
