import { sitio } from '../../content/sitio';

export default function Pasos() {
  return (
    <section className="bloque" id="como-trabajamos" aria-labelledby="pasos-titulo">
      <p className="eti" data-aparecer>Cómo trabajamos</p>
      <h2 id="pasos-titulo" data-aparecer>{sitio.pasos.length === 4 ? 'Cuatro pasos' : 'Paso a paso'}, de su mensaje a la instalación</h2>
      <ol className="pasos" data-stagger="110">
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
