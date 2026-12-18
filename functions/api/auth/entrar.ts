// Cloudflare Pages Functions. La lógica vive en servidor/panel.ts.
import { entrar, type Entorno } from '../../../servidor/panel.js';

export const onRequestGet = ({ request, env }: { request: Request; env: Entorno }) => entrar(request, env);
