import { Head } from 'vite-react-ssg';
import { sitio } from '../content/sitio';
import Hero from '../components/secciones/Hero';
import Servicios from '../components/secciones/Servicios';
import Pasos from '../components/secciones/Pasos';
import Cobertura from '../components/secciones/Cobertura';
import Contacto from '../components/secciones/Contacto';

const titulo = 'Kairos Glass · Vidrio templado y aluminio en Bogotá';
const descripcion =
  'Divisiones de baño, ventanería en aluminio, fachadas y espejos a la medida en Bogotá y la Sabana. Escríbanos por WhatsApp.';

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
      </Head>
      <Hero />
      <Servicios />
      <Pasos />
      <Cobertura />
      <Contacto />
    </>
  );
}
