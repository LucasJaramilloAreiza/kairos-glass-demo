# kairos-glass

Sitio web de Kairos Glass (React + Vite + vite-react-ssg). Las reglas del proyecto están en `CLAUDE.md`.

## Comandos
- `npm run dev`: desarrollo
- `npm run build`: build con HTML prerenderizado en `dist/`
- `npm run preview`: sirve `dist/` en el puerto 4173
- `npm run verify`: tipos, pruebas unitarias, build, chequeo de prerender y e2e (Playwright + axe)
- `npm run lhci`: Lighthouse CI

Para usar un Chrome ya instalado en el e2e: `CHROME_PATH=/ruta/al/chrome npm run verify`.

## Datos del cliente
Todos en `src/content/sitio.ts`. Busque `POR-DEFINIR` para ver lo pendiente.
