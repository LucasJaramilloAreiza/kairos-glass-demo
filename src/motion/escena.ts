/**
 * Escena 3D del hero: fachada curva de paneles de vidrio con marco de aluminio,
 * reflejo en el piso y una banda de luz que la recorre.
 * Canvas 2D con proyección hecha a mano: sin WebGL ni dependencias.
 * Gira con el puntero (solo puntero fino) y se aleja con el scroll.
 * Se pausa fuera de pantalla y en modo «soft» dibuja un solo cuadro.
 */

interface Panel { a: number; w: number; h: number }
type Punto = [number, number, number];

export interface Escena { detener: () => void; congelar: (ms: number, yaw?: number) => void }

export function iniciarEscena(c: HTMLCanvasElement, opciones: { suave: () => boolean }): Escena {
  const g = c.getContext('2d');
  if (!g) return { detener() {}, congelar() {} };
  const fino = matchMedia('(pointer: fine)').matches;
  let W = 0, H = 0, F = 0, t = 0, visible = true, raf = 0, vivo = true, ultimo = 0;
  // Modo ligero (celulares y puntero táctil): sin reflejo en el piso ni franja especular, a ~24 cuadros por segundo.
  const ligero = () => !fino || W < 760;
  const cam = { yaw: -0.35, pitch: 0.08, ty: -0.35, tp: 0.08, dist: 10, td: 10 };
  const N = 9, R = 6.5, BASE = -1.6;
  const paneles: Panel[] = Array.from({ length: N }, (_, i) => ({
    a: (i / (N - 1) - 0.5) * 1.7,
    w: 1.25,
    h: 3.3 + Math.sin(i * 1.7) * 0.35,
  }));
  const movil = () => W < 760;

  function tam() {
    W = c.clientWidth; H = c.clientHeight;
    const r = Math.min(devicePixelRatio || 1, ligero() ? 1.5 : 2);
    c.width = W * r; c.height = H * r;
    g!.setTransform(r, 0, 0, r, 0, 0);
    F = Math.min(W, H) * (movil() ? 0.95 : 1.05);
  }

  function proyectar(x: number, y: number, z: number): Punto {
    const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
    const y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
    const d = z2 + cam.dist, s = F / d;
    const ox = movil() ? W * 0.5 : W * 0.74, oy = movil() ? H * 0.25 : H * 0.44;
    return [ox + x1 * s, oy - y1 * s, d];
  }

  function esquinas(p: Panel, espejo: boolean): Punto[] {
    const cx = Math.sin(p.a) * R, cz = R - Math.cos(p.a) * R, ux = Math.cos(p.a), uz = Math.sin(p.a);
    const hw = p.w / 2;
    return ([[-hw, 0], [hw, 0], [hw, p.h], [-hw, p.h]] as const).map(([u, v]) =>
      proyectar(cx + ux * u, espejo ? BASE - v : BASE + v, cz + uz * u));
  }

  function trazo(q: Punto[]) {
    g!.beginPath();
    q.forEach(([x, y], k) => (k ? g!.lineTo(x, y) : g!.moveTo(x, y)));
    g!.closePath();
  }

  function dibujar(p: Panel, espejo: boolean, banda: number) {
    const q = esquinas(p, espejo);
    const frente = Math.abs(Math.cos(p.a + cam.yaw));
    const luz = Math.max(0, 1 - Math.abs(banda - p.a) * 2.2);
    const k = movil() ? 0.7 : 1;
    trazo(q);
    const gr = g!.createLinearGradient(q[0][0], q[2][1], q[1][0], q[0][1]);
    gr.addColorStop(0, `rgba(143,214,198,${(0.05 + luz * 0.28) * k})`);
    gr.addColorStop(0.55, `rgba(242,247,249,${(0.02 + (1 - frente) * 0.08 + luz * 0.16) * k})`);
    gr.addColorStop(1, `rgba(143,214,198,${0.02 * k})`);
    g!.fillStyle = gr;
    g!.fill();
    if (!espejo && !ligero()) {
      // Reflejo especular: franja diagonal que se desliza con el giro.
      g!.save();
      g!.clip();
      const ancho = q[1][0] - q[0][0];
      const desp = (((cam.yaw + p.a) * 1.4 + 1.5) % 2 + 2) % 2;
      const x0 = q[0][0] + ancho * (desp - 0.4), x1 = x0 + ancho * 0.5;
      const sg = g!.createLinearGradient(x0, q[3][1], x1, q[0][1]);
      sg.addColorStop(0, 'rgba(255,255,255,0)');
      sg.addColorStop(0.5, `rgba(255,255,255,${(0.06 + luz * 0.12) * k})`);
      sg.addColorStop(1, 'rgba(255,255,255,0)');
      g!.fillStyle = sg;
      g!.fillRect(Math.min(q[0][0], q[3][0]) - 50, Math.min(q[2][1], q[3][1]) - 50, Math.abs(ancho) + 100, Math.abs(q[0][1] - q[3][1]) + 100);
      g!.restore();
    }
    // Marco de aluminio, más brillante en los cantos que no miran a cámara (Fresnel).
    g!.lineWidth = espejo ? 1 : 1.4;
    g!.strokeStyle = `rgba(214,226,232,${(0.22 + (1 - frente) * 0.35 + luz * 0.4) * k})`;
    trazo(q);
    g!.stroke();
    // Canto del vidrio en verde.
    g!.strokeStyle = `rgba(143,214,198,${(0.15 + luz * 0.5) * k})`;
    g!.lineWidth = 2.2;
    g!.beginPath();
    g!.moveTo(q[1][0], q[1][1]);
    g!.lineTo(q[2][0], q[2][1]);
    g!.stroke();
  }

  function cuadro() {
    g!.clearRect(0, 0, W, H);
    const banda = ((t * 0.00009) % 1.8) - 0.9;
    const orden = [...paneles].sort((a, b) => esquinas(b, false)[0][2] - esquinas(a, false)[0][2]);
    if (ligero()) { for (const p of orden) dibujar(p, false, banda); return; }
    g!.save();
    g!.globalAlpha = 0.18;
    for (const p of orden) dibujar(p, true, banda);
    g!.restore();
    // Desvanecer el reflejo hacia abajo.
    const piso = proyectar(0, BASE, 0)[1];
    g!.save();
    g!.globalCompositeOperation = 'destination-out';
    const m = g!.createLinearGradient(0, piso, 0, piso + H * 0.22);
    m.addColorStop(0, 'rgba(0,0,0,0)');
    m.addColorStop(1, 'rgba(0,0,0,1)');
    g!.fillStyle = m;
    g!.fillRect(0, piso, W, H);
    g!.restore();
    for (const p of orden) dibujar(p, false, banda);
  }

  function bucle(ts: number) {
    if (!vivo) return;
    if (visible && !opciones.suave() && !(ligero() && ts - ultimo < 40)) {
      ultimo = ts;
      t = ts;
      const auto = Math.sin(ts * 0.00012) * 0.18;
      cam.yaw += (cam.ty + auto - cam.yaw) * 0.05;
      cam.pitch += (cam.tp - cam.pitch) * 0.05;
      cam.dist += (cam.td - cam.dist) * 0.08;
      cuadro();
    }
    raf = requestAnimationFrame(bucle);
  }

  const alMover = (e: PointerEvent) => {
    cam.ty = -0.35 + (e.clientX / innerWidth - 0.5) * 0.9;
    cam.tp = 0.08 + (e.clientY / innerHeight - 0.5) * 0.3;
  };
  const alScroll = () => {
    const k = Math.min(1, scrollY / innerHeight);
    cam.td = 10 + k * 6;
    cam.tp = 0.08 + k * 0.35;
  };
  const alCambiarTam = () => { tam(); cuadro(); };

  tam();
  t = 5000;
  cuadro();
  addEventListener('resize', alCambiarTam);
  addEventListener('scroll', alScroll, { passive: true });
  if (fino) addEventListener('pointermove', alMover);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
  io.observe(c);
  // Arranca la animación cuando la página ya cargó y el hilo principal está libre (no compite con el LCP ni la hidratación).
  const arrancar = () => { if (vivo) raf = requestAnimationFrame(bucle); };
  const espera = setTimeout(() => {
    if ('requestIdleCallback' in window) requestIdleCallback(arrancar, { timeout: 1500 });
    else arrancar();
  }, 1200);

  return {
    detener() {
      vivo = false;
      clearTimeout(espera);
      cancelAnimationFrame(raf);
      io.disconnect();
      removeEventListener('resize', alCambiarTam);
      removeEventListener('scroll', alScroll);
      removeEventListener('pointermove', alMover);
    },
    congelar(ms, yaw) {
      visible = false;
      t = ms;
      if (yaw != null) cam.yaw = yaw;
      cuadro();
    },
  };
}
