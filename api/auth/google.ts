// Vercel (demo). La lógica vive en servidor/panel.ts.
import { volverDeGoogle, type Entorno } from '../../servidor/panel.js';

const env = () => (globalThis as unknown as { process: { env: Entorno } }).process.env;

export const GET = (req: Request) => volverDeGoogle(req, env());
