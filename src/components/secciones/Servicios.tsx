import { sitio } from '../../content/sitio';

export default function Servicios() {
  return (
    <section className="bloque" id="servicios" aria-labelledby="servicios-titulo">
      <p className="eti" data-aparecer>Servicios</p>
      <h2 id="servicios-titulo" data-aparecer>Lo que fabricamos e instalamos</h2>
      <ul className="tarjetas" data-stagger="90">
        {sitio.servicios.map((s) => (
          <li key={s.id} className="tarjeta foco">
            <div className="foto-marco">
            {s.foto ? (
              <img className="foto" src={s.foto} alt={s.titulo} width={800} height={600} loading="lazy" decoding="async" data-parallax="0.05" />
            ) : (
              <div className="foto foto-pendiente" data-parallax="0.05" role="img" aria-label={`${s.titulo}: foto de obra real pendiente`}>
                <span aria-hidden="true">Foto de obra real · pendiente</span>
              </div>
            )}
            </div>
            <h3>{s.titulo}</h3>
            <p>{s.resumen}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
