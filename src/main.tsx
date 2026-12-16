import { ViteReactSSG } from 'vite-react-ssg';
import { routes } from './rutas';
import './styles/tokens.css';
import './styles/base.css';

export const createRoot = ViteReactSSG({ routes });
