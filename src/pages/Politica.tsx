import { Head } from 'vite-react-ssg';
import { mostrar, sitio } from '../content/sitio';

/**
 * Plantilla de política de tratamiento de datos (Ley 1581 de 2012 y Decreto 1377 de 2013).
 * Faltan los datos del titular, que llegan de Nicolás. Revisar con asesoría legal antes de publicar.
 */
export default function Politica() {
  const t = sitio.titular;
  return (
    <>
      <Head>
        <title>Política de tratamiento de datos · Kairos Glass</title>
        <meta name="description" content="Cómo Kairos Glass trata los datos personales según la Ley 1581 de 2012." />
        <link rel="canonical" href={`${sitio.url}/politica-de-datos/`} />
        <meta property="og:title" content="Política de tratamiento de datos · Kairos Glass" />
        <meta property="og:description" content="Cómo Kairos Glass trata los datos personales según la Ley 1581 de 2012." />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={`${sitio.url}/politica-de-datos/`} />
      </Head>
      <article className="legal-texto">
        <p className="eti">Ley 1581 de 2012</p>
        <h1>Política de tratamiento de datos personales</h1>
        <p className="aviso-plantilla">Plantilla en revisión. Los datos marcados «Por definir» llegan del titular.</p>

        <h2>1. Responsable del tratamiento</h2>
        <ul>
          <li>Razón social: {mostrar(t.razonSocial)}</li>
          <li>NIT: {mostrar(t.nit)}</li>
          <li>Dirección: {mostrar(t.direccion)}</li>
          <li>Correo para consultas y reclamos: {mostrar(t.correo)}</li>
        </ul>

        <h2>2. Datos que recogemos</h2>
        <p>Nombre, municipio, servicio de interés y el mensaje que usted escriba. El formulario del sitio no guarda estos datos: arma un mensaje que usted envía por WhatsApp.</p>

        <h2>3. Finalidad</h2>
        <p>Responder su solicitud, coordinar la visita a la obra, enviar la propuesta y hacer seguimiento al servicio.</p>

        <h2>4. Derechos del titular</h2>
        <p>Usted puede conocer, actualizar y rectificar sus datos; pedir prueba de la autorización; ser informado sobre el uso de sus datos; presentar quejas ante la Superintendencia de Industria y Comercio; revocar la autorización o pedir la supresión de sus datos cuando no exista un deber legal de conservarlos; y acceder gratis a sus datos.</p>

        <h2>5. Cómo ejercer sus derechos</h2>
        <p>Escriba a {mostrar(t.correo)}. Las consultas se responden en máximo diez (10) días hábiles y los reclamos en máximo quince (15) días hábiles, según los artículos 14 y 15 de la Ley 1581 de 2012.</p>

        <h2>6. Vigencia</h2>
        <p>Esta política rige desde {mostrar(t.fechaPolitica)}.</p>
      </article>
    </>
  );
}
