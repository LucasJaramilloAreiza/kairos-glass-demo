import { definido, sitio } from '../../content/sitio';

/**
 * Por qué Kairos Glass. Las razones salen del proceso y del material. Las cifras y los testimonios
 * solo aparecen cuando Nicolás los confirme (en sitio.ts siguen como POR-DEFINIR o vacíos).
 */
const ICONOS = [
  // propuesta por escrito
  <path key="a" d="M7 4h7l4 4v12H7zM14 4v4h4M10 12h5M10 15.5h5" />,
  // medida
  <path key="b" d="M4 15 15 4l5 5L9 20zM8 11l2 2M11 8l2 2M14 5l2 2" />,
  // escudo
  <path key="c" d="M12 3.5 19 6v5.5c0 4.2-2.9 7.6-7 9-4.1-1.4-7-4.8-7-9V6zM9 12l2 2 4-4.5" />,
  // ubicación
  <path key="d" d="M12 21s6.5-5.7 6.5-11a6.5 6.5 0 1 0-13 0C5.5 15.3 12 21 12 21zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" />,
];

export default function Confianza() {
  const { razones, cifras, testimonios } = sitio.confianza;
  const cifrasReales = cifras.filter((c) => definido(c.valor));
  return (
    <section className="bloque confianza" id="confianza" aria-labelledby="confianza-titulo">
      <p className="eti" data-aparecer>Por qué Kairos Glass</p>
      <h2 id="confianza-titulo" data-aparecer>Un trabajo en vidrio se decide con calma y se instala una sola vez.</h2>
      <ul className="razones" data-stagger="80">
        {razones.map((r, i) => (
          <li key={r.titulo} className="razon">
            <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{ICONOS[i % ICONOS.length]}</svg>
            <h3>{r.titulo}</h3>
            <p>{r.texto}</p>
          </li>
        ))}
      </ul>
      {cifrasReales.length > 0 && (
        <dl className="cifras" data-aparecer>
          {cifrasReales.map((c) => <div key={c.etiqueta}><dt>{c.etiqueta}</dt><dd>{c.valor}</dd></div>)}
        </dl>
      )}
      {testimonios.length > 0 && (
        <ul className="testimonios" data-stagger="80">
          {testimonios.map((t) => (
            <li key={t.autor}><blockquote><p>«{t.texto}»</p><footer>{t.autor} · {t.lugar}</footer></blockquote></li>
          ))}
        </ul>
      )}
    </section>
  );
}
