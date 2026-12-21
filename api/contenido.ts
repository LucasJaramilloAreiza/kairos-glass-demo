// Vercel (demo). La lógica vive en servidor/contenido.ts y es la misma que usa Cloudflare (functions/).
import { guardarContenido, leerContenido } from '../servidor/contenido.js';
import { type Entorno } from '../servidor/panel.js';

const env = () => (globalThis as unknown as { process: { env: Entorno } }).process.env;
export const GET = (req: Request) => leerContenido(req, env());
export const PUT = (req: Request) => guardarContenido(req, env());
