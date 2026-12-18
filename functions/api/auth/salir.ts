// Cloudflare Pages Functions. La lógica vive en servidor/panel.ts.
import { salir } from '../../../servidor/panel.js';

export const onRequestPost = () => salir();
