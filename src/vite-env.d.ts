/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** «1» solo en la demo de Vercel: envía los eventos anónimos a /api/eventos para el panel. */
  readonly VITE_PANEL_REMOTO?: string;
}

/** true en vistas previas (Vercel, ramas de Cloudflare Pages): añade noindex. */
declare const __NO_INDEXAR__: boolean;
