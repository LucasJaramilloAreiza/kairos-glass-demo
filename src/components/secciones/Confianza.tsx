import { definido, sitio } from '../../content/sitio';

/**
 * Por qué Kairos Glass. Las razones salen del proceso y del material. Las cifras y los testimonios
 * solo aparecen cuando Nicolás los confirme (en sitio.ts siguen como POR-DEFINIR o vacíos).
 */
export default function Confianza() {
  const { razones, cifras, testimonios } = sitio.confianza;
  const cifrasReales = cifras.filter((c) => definido(c.valor));
  return (
    <section className="bloque confianza" id="confianza" aria-labelledby="confianza-titulo">
      <div className="confianza-cab">
        <p className="eti" data-aparecer><span className="eti-num">03</span>Por qué Kairos Glass</p>
        <h2 id="confianza-titulo" data-aparecer>Un trabajo en vidrio se decide con calma y se instala una sola vez.</h2>
      </div>
      <ul className="razones" data-stagger="80">
        {razones.map((r, i) => (
          <li key={r.titulo} className="razon">
            <span className="razon-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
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
