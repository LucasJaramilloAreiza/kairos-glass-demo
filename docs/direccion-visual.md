# Dirección visual elegida

**A · Luz a través del vidrio, con escena 3D** (elegida por Lucas el 16/12/2026).
Prototipo: `docs/direcciones/a-luz-vidrio-3d.html`.

- Paleta (desde el 21/12, pedido de Nicolás): azul noche #08111d, aluminio #b6c4d6, blanco hielo #f1f6fc, vidrio azul cielo #74bdf2. Antes era verde (#8fd6c6). Se ajusta al logo.
- Tipografía (OFL), según la guía de marca del 22/12/2026: Montserrat para títulos e Inter para texto. Antes era Sora.
- Hero: fachada curva de 9 paneles de vidrio en canvas 2D con proyección 3D hecha a mano (sin WebGL ni librerías). Marco de aluminio con efecto Fresnel, canto verde, reflejo especular que se mueve con el giro, reflejo en el piso y banda de luz que recorre los paneles. Gira con el puntero y se aleja e inclina con el scroll. Se pausa fuera de pantalla y queda en un cuadro fijo con `prefers-reduced-motion`.
- Tarjetas de servicio: inclinación 3D con el puntero (solo puntero fino), capas con `translateZ` y reflejo que sigue al puntero.
- Pasos: láminas de vidrio que se levantan en 3D al entrar en pantalla.
- Títulos con `aparecer`, destello `barrido` en el CTA y barra de progreso.
