// Vercel (demo). La lógica vive en servidor/panel.ts y es la misma que usa Cloudflare (functions/).
import { borrarEventos, guardarEvento, leerEventos, type Entorno } from '../servidor/panel.js';

const env = () => (globalThis as unknown as { process: { env: Entorno } }).process.env;
export const POST = (req: Request) => guardarEvento(req, env());
export const GET = (req: Request) => leerEventos(req, env());
export const DELETE = (req: Request) => borrarEventos(req, env());
