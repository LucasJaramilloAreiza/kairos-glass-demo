/// <reference types="vite/client" />


/** true en vistas previas (Vercel, ramas de Cloudflare Pages): añade noindex. */
declare const __NO_INDEXAR__: boolean;

/** Origen de esta copia (demo de Vercel o rama de Cloudflare) para la imagen al compartir. Vacío = sitio.url. */
declare const __URL_PUBLICA__: string;

/** true en Vercel y Cloudflare Pages (o PANEL_REMOTO=1): panel con servidor e inicio de sesión con Google. */
declare const __PANEL_REMOTO__: boolean;
