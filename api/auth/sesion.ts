// Vercel (demo). La lógica vive en servidor/panel.ts.
import { estadoSesion, type Entorno } from '../../servidor/panel.js';

const env = () => (globalThis as unknown as { process: { env: Entorno } }).process.env;

export const GET = (req: Request) => estadoSesion(req, env());
