# kairos-glass

Sitio web de Kairos Glass (React + Vite + vite-react-ssg). Las reglas del proyecto están en `CLAUDE.md`.

## Estado (16/12/2026)

Fases 0 a 4 hechas: vista previa lista para el jueves 17/12, demo en https://kairos-glass-vista.vercel.app.
Faltan los datos de Nicolás (fase 5) y la decisión de hosting (fase 6). PR #1 a #4 apilados: fusionar en orden.

**Para retomar desde otro computador, lea `extras/ESTADO.md`** y pegue `extras/PROMPT-RETOMAR.md` en una sesión nueva de Claude Code.

## Comandos
- `npm run dev`: desarrollo
- `npm run build`: build con HTML prerenderizado en `dist/`
- `npm run preview`: sirve `dist/` en el puerto 4173
- `npm run verify`: tipos, pruebas unitarias, build, chequeo de prerender y e2e (Playwright + axe)
- `npm run lhci`: Lighthouse CI

Para usar un Chrome ya instalado en el e2e: `CHROME_PATH=/ruta/al/chrome npm run verify`.

## Datos del cliente
Todos en `src/content/sitio.ts`. Busque `POR-DEFINIR` para ver lo pendiente.
