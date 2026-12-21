import type { RouteRecord } from 'vite-react-ssg';
import Layout from './components/Layout';
import Inicio from './pages/Inicio';
import Politica from './pages/Politica';
import NoEncontrada from './pages/NoEncontrada';
import Admin from './pages/Admin';
import ServicioPagina from './pages/ServicioPagina';
import { sitioBase } from './content/sitio';

export const routes: RouteRecord[] = [
  {
    path: '/',
    element: <Layout />,
    entry: 'src/components/Layout.tsx',
    children: [
      { index: true, element: <Inicio /> },
      { path: 'politica-de-datos', element: <Politica /> },
      // Una página por servicio, prerenderizada: /servicios/banos/, /servicios/ventaneria/…
      ...sitioBase.servicios.map((s) => ({ path: `servicios/${s.id}`, element: <ServicioPagina id={s.id} /> })),
      { path: 'admin', element: <Admin /> },
      { path: '404', element: <NoEncontrada /> },
      { path: '*', element: <NoEncontrada /> },
    ],
  },
];
