// Cloudflare Pages Functions. La lógica vive en servidor/contenido.ts (la misma que usa Vercel en api/).
import { guardarContenido, leerContenido } from '../../servidor/contenido.js';
import { type Entorno } from '../../servidor/panel.js';

type Contexto = { request: Request; env: Entorno };
export const onRequestGet = ({ request, env }: Contexto) => leerContenido(request, env);
export const onRequestPut = ({ request, env }: Contexto) => guardarContenido(request, env);
