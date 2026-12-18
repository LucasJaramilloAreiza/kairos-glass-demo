// Cloudflare Pages Functions. La lógica vive en servidor/panel.ts.
import { estadoSesion, type Entorno } from '../../../servidor/panel.js';

export const onRequestGet = ({ request, env }: { request: Request; env: Entorno }) => estadoSesion(request, env);
