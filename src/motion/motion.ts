/**
 * Sistema de movimiento (port adaptado de kaizen-web/src/scripts/motion.ts).
 * - Modos «full» y «soft». «soft» si el sistema pide menos movimiento o el usuario lo eligió.
 * - Sin JavaScript todo el contenido se ve: las entradas solo se activan con la clase .js.
 * - Entradas al hacer scroll con escalonado (data-stagger), barra de progreso
 *   e inclinación 3D de tarjetas (.foco) con reflejo que sigue al puntero.
 */

const CLAVE = 'kg-movimiento';
export type Modo = 'full' | 'soft';

export function modoInicial(): Modo {
  const guardado = localStorage.getItem(CLAVE);
  if (guardado === 'full' || guardado === 'soft') return guardado;
  return matchMedia('(prefers-reduced-motion: reduce)').matches ? 'soft' : 'full';
}

export function aplicarModo(modo: Modo, guardar = false) {
  document.documentElement.dataset.movimiento = modo;
  if (guardar) localStorage.setItem(CLAVE, modo);
}

export function modoActual(): Modo {
  return document.documentElement.dataset.movimiento === 'soft' ? 'soft' : 'full';
}

export function iniciarMovimiento(): () => void {
  const raiz = document.documentElement;
  raiz.classList.add('js');
  const limpiar: Array<() => void> = [];

  // Entradas al hacer scroll.
  const io = new IntersectionObserver(
    (entradas) => entradas.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
    }),
    { threshold: 0.2, rootMargin: '0px 0px -5% 0px' },
  );
  document.querySelectorAll<HTMLElement>('[data-aparecer]').forEach((el) => io.observe(el));
  document.querySelectorAll<HTMLElement>('[data-stagger]').forEach((grupo) => {
    const paso = Number(grupo.dataset.stagger) || 90;
    Array.from(grupo.children).forEach((hijo, i) => (hijo as HTMLElement).style.setProperty('--retraso', `${i * paso}ms`));
    io.observe(grupo);
  });
  limpiar.push(() => io.disconnect());

  // Barra de progreso.
  const barra = document.querySelector<HTMLElement>('.progreso');
  const alScroll = () => {
    if (!barra) return;
    const max = document.documentElement.scrollHeight - innerHeight;
    barra.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  };
  addEventListener('scroll', alScroll, { passive: true });
  alScroll();
  limpiar.push(() => removeEventListener('scroll', alScroll));

  // Parallax suave en espacios de foto (data-parallax). Apagado en móvil y en modo soft.
  const capas = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax]'));
  let pendiente = false;
  const parallax = () => {
    pendiente = false;
    const activo = innerWidth >= 900 && modoActual() === 'full';
    for (const el of capas) {
      if (!activo) { el.style.setProperty('--py', '0px'); continue; }
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) continue;
      const k = Number(el.dataset.parallax) || 0.06;
      const centro = r.top + r.height / 2 - innerHeight / 2;
      el.style.setProperty('--py', `${(-centro * k).toFixed(1)}px`);
    }
  };
  const pedirParallax = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(parallax); } };
  if (capas.length) {
    addEventListener('scroll', pedirParallax, { passive: true });
    addEventListener('resize', pedirParallax);
    parallax();
    limpiar.push(() => { removeEventListener('scroll', pedirParallax); removeEventListener('resize', pedirParallax); });
  }

  // Tarjetas .foco: inclinación 3D y reflejo. Solo con puntero fino y modo full.
  if (matchMedia('(pointer: fine)').matches) {
    document.querySelectorAll<HTMLElement>('.foco').forEach((el) => {
      const mover = (e: PointerEvent) => {
        if (modoActual() === 'soft') return;
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.classList.add('activo');
        el.style.setProperty('--ry', `${(x - 0.5) * 14}deg`);
        el.style.setProperty('--rx', `${(0.5 - y) * 10}deg`);
        el.style.setProperty('--mx', `${x * 100}%`);
        el.style.setProperty('--my', `${y * 100}%`);
      };
      const salir = () => {
        el.classList.remove('activo');
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
      };
      el.addEventListener('pointermove', mover);
      el.addEventListener('pointerleave', salir);
      limpiar.push(() => { el.removeEventListener('pointermove', mover); el.removeEventListener('pointerleave', salir); });
    });
  }

  return () => limpiar.forEach((f) => f());
}
