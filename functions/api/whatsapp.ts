// Cloudflare Pages Functions. Agente de WhatsApp: la lógica vive en servidor/agente/ (la misma de api/).
import { recibirWebhook, verificarWebhook } from '../../servidor/agente/whatsapp.js';
import { type Entorno } from '../../servidor/panel.js';

type Contexto = { request: Request; env: Entorno };
export const onRequestGet = ({ request, env }: Contexto) => verificarWebhook(request, env);
export const onRequestPost = ({ request, env }: Contexto) => recibirWebhook(request, env);
