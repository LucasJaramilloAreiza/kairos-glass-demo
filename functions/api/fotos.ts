// Cloudflare Pages Functions. La lógica vive en servidor/contenido.ts.
import { subirFoto, verFoto } from '../../servidor/contenido.js';
import { type Entorno } from '../../servidor/panel.js';

type Contexto = { request: Request; env: Entorno };
export const onRequestGet = ({ request, env }: Contexto) => verFoto(request, env);
export const onRequestPost = ({ request, env }: Contexto) => subirFoto(request, env);
