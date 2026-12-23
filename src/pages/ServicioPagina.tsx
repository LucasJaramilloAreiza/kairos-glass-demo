import type { CSSProperties } from 'react';
import { Head } from 'vite-react-ssg';
import { Link } from 'react-router-dom';
import { sitio } from '../content/sitio';
import { registrar } from '../lib/medicion';
import { enlaceWhatsApp, redactarMensaje } from '../lib/whatsapp';
import { abrirWhatsApp } from '../lib/seleccion';
import Carrusel from '../components/Carrusel';
import Foto from '../components/Foto';
import EsquemaTipo, { deducirEsquema } from '../components/EsquemaTipo';
import Muestra from '../components/Muestra';
import IconoWhatsApp from '../components/IconoWhatsApp';
import NoEncontrada from './NoEncontrada';
import '../styles/servicio.css';

/**
 * Página de un servicio: qué tipos hay, especificaciones habituales, acabados, usos y preguntas.
 * El botón lleva al formulario de la portada con el servicio ya elegido (?servicio=…#contacto).
 */
export default function ServicioPagina({ id }: { id: string }) {
  const s = sitio.servicios.find((x) => x.id === id);
  const d = s?.detalle;
  if (!s || !d) return <NoEncontrada />;
  const url = `${sitio.url}/servicios/${id}/`;
  const titulo = `${d.tituloSeo} · ${sitio.nombre}`;
  const cotizar = `/?servicio=${id}#contacto`;
  const otros = sitio.servicios.filter((x) => x.id !== id && x.detalle);
  const ld = [
    {
      '@context': 'https://schema.org', '@type': 'Service', name: s.titulo, description: d.descripcion, url,
      serviceType: s.titulo, provider: { '@id': `${sitio.url}/#negocio`, '@type': 'HomeAndConstructionBusiness', name: sitio.nombre },
      areaServed: sitio.zonas.map((z) => ({ '@type': 'City', name: z.nombre })),
    },
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${sitio.url}/` },
        { '@type': 'ListItem', position: 2, name: s.titulo, item: url },
      ],
    },
    {
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: d.preguntas.map((q) => ({ '@type': 'Question', name: q.p, acceptedAnswer: { '@type': 'Answer', text: q.r } })),
    },
  ];
  const alCotizar = (lugar: string) => registrar('select_service', { service_id: id, placement: lugar });
  const textoWa = redactarMensaje({ servicio: id });
  const urlWa = enlaceWhatsApp(textoWa);
  const flecha = <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>;

  return (
    <>
      <Head>
        <title>{titulo}</title>
        <meta name="description" content={d.descripcion} />
        <link rel="canonical" href={url} />
        <meta property="og:title" content={titulo} />
        <meta property="og:description" content={d.descripcion} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={url} />
        <meta name="twitter:title" content={titulo} />
        <meta name="twitter:description" content={d.descripcion} />
        <script type="application/ld+json">{JSON.stringify(ld)}</script>
      </Head>

      <article className="servicio-pag">
        <nav className="migas" aria-label="Ruta">
          <ol>
            <li><Link to="/">Inicio</Link></li>
            <li><a href="/#servicios">Servicios</a></li>
            <li aria-current="page">{s.titulo}</li>
          </ol>
        </nav>

        <header className="servicio-cab">
          <div className="servicio-cab-txt">
            <p className="eti">Servicio</p>
            <h1>{s.titulo}</h1>
            <p className="servicio-entrada">{d.entrada}</p>
            <div className="servicio-acc">
              <a className="btn btn-p" href={cotizar} onClick={() => alCotizar('pagina_servicio')}>{s.cta}</a>
              <a className="servicio-enlace" href="#especificaciones">Ver especificaciones {flecha}</a>
            </div>
            <p className="servicio-nota texto-suave">Cotización por WhatsApp. Si aprueba, verificamos las medidas en obra antes de fabricar.</p>
          </div>
          <div className="servicio-cab-foto">
            {s.fotos.length ? <Carrusel fotos={s.fotos} titulo={s.titulo} principal sizes="(min-width: 900px) 54vw, calc(100vw - 2.5rem)" /> : (
              <div className="foto-caja foto-pendiente" role="img" aria-label={`${s.titulo}: foto de obra real pendiente`}><span aria-hidden="true">Foto de obra real · pendiente</span></div>
            )}
          </div>
        </header>

        <section className="bloque servicio-sec" aria-labelledby="t-tipos">
          <p className="eti">Opciones</p>
          <h2 id="t-tipos">Tipos de {s.titulo.toLowerCase()}</h2>
          <ul className="servicio-tipos">
            {d.tipos.map((t, i) => (
              <li key={t.nombre} className="tipo">
                <div className="tipo-esquema"><EsquemaTipo clave={t.esquema ?? deducirEsquema(t.nombre, id)} /></div>
                <div className="tipo-txt">
                  <span className="tipo-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  <h3>{t.nombre}</h3>
                  <p>{t.texto}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="bloque servicio-sec servicio-specs" id="especificaciones" aria-labelledby="t-specs">
          <div>
            <p className="eti">Ficha técnica</p>
            <h2 id="t-specs">Especificaciones habituales</h2>
            <p className="texto-suave">Son las opciones más usadas en este tipo de trabajo. La especificación final se define al verificar en obra, según el espacio y el uso.</p>
          </div>
          <dl className="ficha">
            {d.especificaciones.map((e) => (
              <div key={e.dato}><dt>{e.dato}</dt><dd>{e.valor}</dd></div>
            ))}
          </dl>
        </section>

        <section className="bloque servicio-sec servicio-doble" aria-label="Acabados y usos">
          <div>
            <h2>Acabados y colores</h2>
            <ul className="muestras">{d.acabados.map((a) => <Muestra key={a} texto={a} />)}</ul>
          </div>
          <div>
            <h2>Dónde se usa</h2>
            <ul className="lista-check">{d.usos.map((u) => <li key={u}>{u}</li>)}</ul>
          </div>
        </section>

        <section className="bloque servicio-sec servicio-proceso" aria-labelledby="t-proceso">
          <div className="servicio-proceso-cab">
            <div>
              <p className="eti">Proceso</p>
              <h2 id="t-proceso">Cómo trabajamos</h2>
            </div>
            <a className="servicio-enlace" href="/#como-trabajamos">Ver el proceso completo {flecha}</a>
          </div>
          <ol className="servicio-pasos">
            {sitio.pasos.map((p, i) => (
              <li key={p.titulo}><span aria-hidden="true">{String(i + 1).padStart(2, '0')}</span><strong>{p.titulo}</strong></li>
            ))}
          </ol>
        </section>

        <section className="bloque servicio-sec" aria-labelledby="t-preguntas">
          <p className="eti">Preguntas</p>
          <h2 id="t-preguntas">Preguntas sobre {s.titulo.toLowerCase()}</h2>
          <div className="acordeon servicio-faq">
            {d.preguntas.map((q) => (
              <details key={q.p}><summary>{q.p}<span aria-hidden="true" className="mas" /></summary><p>{q.r}</p></details>
            ))}
          </div>
        </section>

        <section className="servicio-cta" aria-labelledby="t-cta">
          <p className="eti">Cotización</p>
          <h2 id="t-cta">¿Le cotizamos {s.objeto}?</h2>
          <p>Díganos en qué municipio queda la obra. Le respondemos por WhatsApp.</p>
          <div className="servicio-cta-acc">
            <a className="btn btn-p" href={cotizar} onClick={() => alCotizar('pagina_servicio_cierre')}>{s.cta}</a>
            <a className="btn btn-s" href={urlWa} target="_blank" rel="noopener"
              onClick={(e) => { e.preventDefault(); abrirWhatsApp(textoWa, urlWa, { placement: 'pagina_servicio_cierre', service_id: id }); }}>
              <IconoWhatsApp tam={18} /> Escribir por WhatsApp
            </a>
          </div>
        </section>

        <nav className="bloque servicio-otros" aria-labelledby="t-otros">
          <h2 id="t-otros">Otros servicios</h2>
          <ul style={{ '--n': Math.max(1, Math.min(otros.length, 5)) } as CSSProperties}>
            {otros.map((o) => (
              <li key={o.id}>
                <Link to={`/servicios/${o.id}/`}>
                  {o.fotos[0] ? <Foto foto={o.fotos[0]} sizes="(min-width: 1100px) 15vw, (min-width: 640px) 30vw, 70vw" /> : (
                    <div className="foto-caja otros-esquema"><EsquemaTipo clave={o.detalle?.tipos[0]?.esquema} /></div>
                  )}
                  <strong>{o.titulo}</strong>
                  <span className="texto-suave">{o.resumen}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </article>
    </>
  );
}
