// Vercel (demo). La lógica vive en servidor/contenido.ts.
import { publicarContenido } from '../servidor/contenido.js';
import { type Entorno } from '../servidor/panel.js';

const env = () => (globalThis as unknown as { process: { env: Entorno } }).process.env;
export const POST = (req: Request) => publicarContenido(req, env());
