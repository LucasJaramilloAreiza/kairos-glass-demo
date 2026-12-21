// Cloudflare Pages Functions. La lógica vive en servidor/contenido.ts.
import { publicarContenido } from '../../servidor/contenido.js';
import { type Entorno } from '../../servidor/panel.js';

type Contexto = { request: Request; env: Entorno };
export const onRequestPost = ({ request, env }: Contexto) => publicarContenido(request, env);
