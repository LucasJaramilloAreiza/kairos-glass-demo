// Vercel (demo). La lógica vive en servidor/contenido.ts.
import { subirFoto, verFoto } from '../servidor/contenido.js';
import { type Entorno } from '../servidor/panel.js';

const env = () => (globalThis as unknown as { process: { env: Entorno } }).process.env;
export const GET = (req: Request) => verFoto(req, env());
export const POST = (req: Request) => subirFoto(req, env());
