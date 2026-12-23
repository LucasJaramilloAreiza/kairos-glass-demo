// Vercel. Agente de WhatsApp: la lógica vive en servidor/agente/ y es la misma que usa Cloudflare (functions/).
import { recibirWebhook, verificarWebhook } from '../servidor/agente/whatsapp.js';
import { type Entorno } from '../servidor/panel.js';

const env = () => (globalThis as unknown as { process: { env: Entorno } }).process.env;
export const maxDuration = 60;
export const GET = (req: Request) => verificarWebhook(req, env());
export const POST = (req: Request) => recibirWebhook(req, env());
