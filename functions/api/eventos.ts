// Cloudflare Pages Functions. La lógica vive en servidor/panel.ts (la misma que usa Vercel en api/).
import { borrarEventos, guardarEvento, leerEventos, type Entorno } from '../../servidor/panel.js';

type Contexto = { request: Request; env: Entorno };
export const onRequestPost = ({ request, env }: Contexto) => guardarEvento(request, env);
export const onRequestGet = ({ request, env }: Contexto) => leerEventos(request, env);
export const onRequestDelete = ({ request, env }: Contexto) => borrarEventos(request, env);
