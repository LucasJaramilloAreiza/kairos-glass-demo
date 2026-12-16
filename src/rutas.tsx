import type { RouteRecord } from 'vite-react-ssg';
import Layout from './components/Layout';
import Inicio from './pages/Inicio';
import Politica from './pages/Politica';
import NoEncontrada from './pages/NoEncontrada';

export const routes: RouteRecord[] = [
  {
    path: '/',
    element: <Layout />,
    entry: 'src/components/Layout.tsx',
    children: [
      { index: true, element: <Inicio /> },
      { path: 'politica-de-datos', element: <Politica /> },
      { path: '404', element: <NoEncontrada /> },
      { path: '*', element: <NoEncontrada /> },
    ],
  },
];
