import { Head } from 'vite-react-ssg';
import { sitio } from '../content/sitio';
import { datosEstructurados } from '../lib/seo';
import Hero from '../components/secciones/Hero';
import Servicios from '../components/secciones/Servicios';
import Pasos from '../components/secciones/Pasos';
import Cierre from '../components/secciones/Cierre';
import Cobertura from '../components/secciones/Cobertura';
import Contacto from '../components/secciones/Contacto';
import Confianza from '../components/secciones/Confianza';
import Preguntas from '../components/secciones/Preguntas';

const titulo = 'Kairos Glass · Vidrio templado y aluminio en Bogotá';
const descripcion =
  'Vidrio templado y aluminio en Bogotá y la Sabana. Cotice por WhatsApp: díganos qué necesita y dónde queda la obra. Verificamos medidas al aprobar.';

export default function Inicio() {
  return (
    <>
      <Head>
        <title>{titulo}</title>
        <meta name="description" content={descripcion} />
        <link rel="canonical" href={`${sitio.url}/`} />
        <meta property="og:title" content={titulo} />
        <meta property="og:description" content={descripcion} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={`${sitio.url}/`} />
        <meta name="twitter:title" content={titulo} />
        <meta name="twitter:description" content={descripcion} />
        <script type="application/ld+json">{JSON.stringify(datosEstructurados())}</script>
      </Head>
      <Hero />
      <Servicios />
      <Pasos />
      <Confianza />
      <Cierre />
      <Cobertura />
      <Preguntas />
      <Contacto />
    </>
  );
}
