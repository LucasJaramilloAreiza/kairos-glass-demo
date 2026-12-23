import { sitio } from '../../content/sitio';
import { registrar } from '../../lib/medicion';

/** Preguntas frecuentes con <details>: funcionan sin JavaScript y cada apertura se mide en el panel. */
export default function Preguntas() {
  return (
    <section className="bloque preguntas" id="preguntas" aria-labelledby="preguntas-titulo">
      <div className="preguntas-cab">
        <p className="eti" data-aparecer><span className="eti-num">05</span>Preguntas frecuentes</p>
        <h2 id="preguntas-titulo" data-aparecer>Lo que suelen preguntarnos antes de cotizar</h2>
        <p className="texto-suave" data-aparecer>¿Tiene otra duda? Escríbala en el formulario y la respondemos por WhatsApp.</p>
      </div>
      <div className="acordeon" data-stagger="60">
        {sitio.preguntas.map((q) => (
          <details key={q.id} onToggle={(e) => { if ((e.currentTarget as HTMLDetailsElement).open) registrar('faq', { id: q.id }); }}>
            <summary>{q.p}<span aria-hidden="true" className="mas" /></summary>
            <p>{q.r}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
