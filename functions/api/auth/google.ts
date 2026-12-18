// Cloudflare Pages Functions. La lógica vive en servidor/panel.ts.
import { volverDeGoogle, type Entorno } from '../../../servidor/panel.js';

export const onRequestGet = ({ request, env }: { request: Request; env: Entorno }) => volverDeGoogle(request, env);
