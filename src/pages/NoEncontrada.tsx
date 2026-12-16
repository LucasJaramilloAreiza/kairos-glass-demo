import { Head } from 'vite-react-ssg';
import { Link } from 'react-router-dom';

export default function NoEncontrada() {
  return (
    <>
      <Head>
        <title>Página no encontrada · Kairos Glass</title>
        <meta name="robots" content="noindex" />
      </Head>
      <section className="texto">
        <h1>Página no encontrada</h1>
        <p><Link to="/">Volver al inicio</Link></p>
      </section>
    </>
  );
}
