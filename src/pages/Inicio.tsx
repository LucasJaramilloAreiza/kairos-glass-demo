import { Head } from 'vite-react-ssg';
import { sitio } from '../content/sitio';
import Hero from '../components/secciones/Hero';
import Servicios from '../components/secciones/Servicios';
import Pasos from '../components/secciones/Pasos';
import Cierre from '../components/secciones/Cierre';
import Cobertura from '../components/secciones/Cobertura';
import Contacto from '../components/secciones/Contacto';

const titulo = 'Kairos Glass · Vidrio templado y aluminio en Bogotá';
const descripcion =
  'Vidrio templado y aluminio en Bogotá y la Sabana. Cotice por WhatsApp con fotos y medidas. Verificamos en obra después de su aprobación.';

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
        <link rel="preload" as="image" type="image/webp" href={`/imagenes/referencia/${sitio.portada.foto.archivo}-720.webp`}
          imageSrcSet={sitio.portada.foto.anchos.map((w) => `/imagenes/referencia/${sitio.portada.foto.archivo}-${w}.webp ${w}w`).join(', ')}
          imageSizes="(min-width: 960px) 50vw, calc(100vw - 2.5rem)" fetchPriority="high" />
      </Head>
      <Hero />
      <Servicios />
      <Pasos />
      <Cierre />
      <Cobertura />
      <Contacto />
    </>
  );
}
