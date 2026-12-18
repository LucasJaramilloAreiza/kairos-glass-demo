import { useId } from 'react';

/**
 * Medidas aproximadas con un dibujo a escala en vivo: el vidrio junto a una persona de 1,70 m
 * (o en planta, para techos). No calcula precios ni recomienda espesores: solo ayuda a describir
 * el espacio, y las medidas viajan en el mensaje de WhatsApp. Las exactas se toman en obra.
 */

/** Silueta de pie de 100 unidades de alto, pies en y = 0 y centrada en x = 0 (se escala a 1,70 m). */
const SILUETA = 'M-2.6 -85.5 L-4 -83.6 L-7.5 -82.6 L-11 -81.4 L-13 -80 L-14.2 -77.5 L-14.8 -73 L-15.6 -64 L-16.2 -55.5 L-16.4 -51.5 L-15.6 -48.6 L-14.2 -47.8 L-13.2 -49.2 L-13.1 -52.5 L-12.6 -62 L-11.6 -70.5 L-10.9 -66 L-10.6 -58 L-10.4 -52 L-10.2 -47 L-9.4 -38 L-8.6 -27 L-8.1 -18 L-7.6 -8 L-7.5 -3 L-8.6 -1.2 L-8.4 0 L-2.6 0 L-2.4 -3 L-2.2 -10 L-1.9 -20 L-1.4 -32 L-0.7 -41 L0 -43 L0.7 -41 L1.4 -32 L1.9 -20 L2.2 -10 L2.4 -3 L2.6 0 L8.4 0 L8.6 -1.2 L7.5 -3 L7.6 -8 L8.1 -18 L8.6 -27 L9.4 -38 L10.2 -47 L10.4 -52 L10.6 -58 L10.9 -66 L11.6 -70.5 L12.6 -62 L13.1 -52.5 L13.2 -49.2 L14.2 -47.8 L15.6 -48.6 L16.4 -51.5 L16.2 -55.5 L15.6 -64 L14.8 -73 L14.2 -77.5 L13 -80 L11 -81.4 L7.5 -82.6 L4 -83.6 L2.6 -85.5 Z';

export const MIN_CM = 10;
export const MAX_CM = 1500;

export const medidaValida = (n: number) => Number.isFinite(n) && n >= MIN_CM && n <= MAX_CM;

/** Rango de área para el panel (sin medidas exactas: solo la franja). */
export function rangoArea(ancho: number, alto: number): string {
  const m2 = (ancho * alto) / 10000;
  return m2 < 1 ? 'menos-1m2' : m2 < 3 ? '1-3m2' : m2 < 6 ? '3-6m2' : 'mas-6m2';
}

export const formatoM2 = (ancho: number, alto: number) =>
  ((ancho * alto) / 10000).toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

interface Props {
  servicio: string;
  ancho: string;
  alto: string;
  onAncho: (v: string) => void;
  onAlto: (v: string) => void;
  onListo: () => void;
  onFoco: () => void;
}

export default function Medidas({ servicio, ancho, alto, onAncho, onAlto, onListo, onFoco }: Props) {
  const id = useId();
  const planta = servicio === 'techos';
  const a = Number(ancho), h = Number(alto);
  const ok = medidaValida(a) && medidaValida(h);
  const etiquetaAlto = planta ? 'Fondo' : servicio === 'pasamanos' ? 'Alto de la baranda' : 'Alto';
  const fueraDeRango = (v: string) => v !== '' && !medidaValida(Number(v));

  return (
    <fieldset className="medidas">
      <legend>Medidas aproximadas <span className="opcional">(opcional)</span></legend>
      <div className="medidas-campos">
        <div className="campo">
          <label htmlFor={`${id}-ancho`}>Ancho (cm)</label>
          <input id={`${id}-ancho`} type="number" inputMode="numeric" min={MIN_CM} max={MAX_CM} step={1} placeholder="120"
            value={ancho} aria-invalid={fueraDeRango(ancho) || undefined} aria-describedby={`${id}-nota`}
            onFocus={onFoco} onChange={(e) => onAncho(e.target.value)} onBlur={onListo} />
        </div>
        <span className="medidas-x" aria-hidden="true">×</span>
        <div className="campo">
          <label htmlFor={`${id}-alto`}>{etiquetaAlto} (cm)</label>
          <input id={`${id}-alto`} type="number" inputMode="numeric" min={MIN_CM} max={MAX_CM} step={1} placeholder={planta ? '300' : '190'}
            value={alto} aria-invalid={fueraDeRango(alto) || undefined} aria-describedby={`${id}-nota`}
            onFocus={onFoco} onChange={(e) => onAlto(e.target.value)} onBlur={onListo} />
        </div>
      </div>
      <Dibujo servicio={servicio} ancho={ok ? a : 0} alto={ok ? h : 0} planta={planta} />
      <p id={`${id}-nota`} className="nota" aria-live="polite">
        {ok
          ? <>Área aproximada: <b>{formatoM2(a, h)} m²</b>. Las medidas exactas se toman en obra.</>
          : fueraDeRango(ancho) || fueraDeRango(alto)
            ? `Use medidas entre ${MIN_CM} y ${MAX_CM} cm.`
            : 'Escriba ancho y alto para ver la proporción a escala. Si no las sabe, puede seguir sin ellas.'}
      </p>
    </fieldset>
  );
}

/** Dibujo a escala en SVG. Sin medidas, muestra una silueta de ejemplo en línea punteada. */
function Dibujo({ servicio, ancho, alto, planta }: { servicio: string; ancho: number; alto: number; planta: boolean }) {
  const vacio = !ancho || !alto;
  const W = 320, H = 190, suelo = 172;
  const desc = vacio ? 'Dibujo de ejemplo sin medidas.' : planta
    ? `Vista en planta de una cubierta de ${ancho} por ${alto} centímetros.`
    : `Vidrio de ${ancho} por ${alto} centímetros junto a una persona de 1,70 metros.`;

  if (planta) {
    const aw = vacio ? 220 : ancho, ah = vacio ? 140 : alto;
    const k = Math.min(250 / aw, 140 / ah);
    const w = aw * k, h = ah * k, x = (W - w) / 2, y = (H - h) / 2 - 6;
    const lineas = Math.max(1, Math.round(aw / 100));
    return (
      <svg className={`dibujo${vacio ? ' vacio' : ''}`} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={desc}>
        <Defs />
        <rect className="vidrio" x={x} y={y} width={w} height={h} rx="3" />
        {Array.from({ length: lineas - 1 }, (_, i) => <line key={i} className="perfil" x1={x + (w / lineas) * (i + 1)} y1={y} x2={x + (w / lineas) * (i + 1)} y2={y + h} />)}
        <rect className="brillo" x={x} y={y} width={w} height={h} rx="3" />
        {!vacio && <>
          <text className="cota" x={x + w / 2} y={y + h + 16} textAnchor="middle">{ancho} cm</text>
          <text className="cota" x={x + w + 8} y={y + h / 2} dominantBaseline="middle">{alto} cm</text>
        </>}
        <text className="cota suave" x={W - 6} y={14} textAnchor="end">Vista en planta</text>
      </svg>
    );
  }

  const aw = vacio ? 110 : ancho, ah = vacio ? 190 : alto;
  const persona = 170;
  // Espejos y ventanas bajas van a 90 cm del suelo (repisa o antepecho); el resto, desde el suelo.
  const base = (servicio === 'espejos' || servicio === 'ventaneria') && ah <= 140 ? 90 : 0;
  const k = Math.min((suelo - 14) / Math.max(ah + base, persona), 230 / aw);
  const w = aw * k, h = ah * k;
  // Centra el conjunto persona + vidrio + cota en el recuadro.
  const corrido = Math.max(0, (W - (74 + w + 52)) / 2);
  const x = 74 + corrido, y = suelo - base * k - h;
  const pH = persona * k, px = 34 + corrido;

  return (
    <svg className={`dibujo${vacio ? ' vacio' : ''}`} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={desc}>
      <Defs />
      <line className="suelo" x1="8" y1={suelo} x2={W - 8} y2={suelo} />
      {/* Persona de referencia (1,70 m), silueta de escala como en un plano de arquitectura */}
      <g className="persona" transform={`translate(${px} ${suelo}) scale(${pH / 100})`}>
        <circle cx="0" cy="-92.6" r="6.6" />
        <path d={SILUETA} />
      </g>
      {/* Vidrio */}
      <rect className={servicio === 'espejos' ? 'espejo' : 'vidrio'} x={x} y={y} width={w} height={h} rx={servicio === 'espejos' ? 6 : 2} />
      {servicio === 'banos' && <>
        <line className="perfil" x1={x + w * 0.55} y1={y} x2={x + w * 0.55} y2={y + h} />
        <line className="herraje" x1={x + w * 0.55 + 5} y1={y + h * 0.45} x2={x + w * 0.55 + 5} y2={y + h * 0.6} />
      </>}
      {servicio === 'ventaneria' && <>
        <rect className="marco" x={x} y={y} width={w} height={h} rx="2" />
        <line className="perfil grueso" x1={x + w / 2} y1={y} x2={x + w / 2} y2={y + h} />
      </>}
      {servicio === 'fachadas' && [1, 2, 3].map((i) => <line key={i} className="perfil" x1={x + (w / 4) * i} y1={y} x2={x + (w / 4) * i} y2={y + h} />)}
      {servicio === 'pasamanos' && <>
        <line className="marco" x1={x - 2} y1={y} x2={x + w + 2} y2={y} />
        {[0, 1].map((i) => <line key={i} className="perfil grueso" x1={x + 4 + (w - 8) * i} y1={y} x2={x + 4 + (w - 8) * i} y2={suelo} />)}
      </>}
      <rect className="brillo" x={x} y={y} width={w} height={h} rx="2" />
      {/* Cotas */}
      {!vacio && <>
        <line className="cota-l" x1={x} y1={suelo + 6} x2={x + w} y2={suelo + 6} />
        <text className="cota" x={x + w / 2} y={suelo + 16} textAnchor="middle">{ancho} cm</text>
        <line className="cota-l" x1={x + w + 9} y1={y} x2={x + w + 9} y2={y + h} />
        <text className="cota" x={x + w + 13} y={y + h / 2} dominantBaseline="middle">{alto} cm</text>
      </>}
      <text className="cota suave" x={px} y={suelo - pH - 6} textAnchor="middle">1,70 m</text>
    </svg>
  );
}

/** Degradado del espejo y el reflejo que cruza el vidrio («luz a través del vidrio»). */
function Defs() {
  return (
    <defs>
      <linearGradient id="kg-espejo" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="currentColor" stopOpacity=".28" />
        <stop offset=".55" stopColor="currentColor" stopOpacity=".08" />
        <stop offset="1" stopColor="currentColor" stopOpacity=".22" />
      </linearGradient>
      <linearGradient id="kg-barrido" x1="-1" y1="0" x2="0" y2="0" gradientUnits="objectBoundingBox">
        <stop offset=".35" stopColor="#fff" stopOpacity="0" />
        <stop offset=".5" stopColor="#fff" stopOpacity=".28" />
        <stop offset=".65" stopColor="#fff" stopOpacity="0" />
        <animate attributeName="x1" values="-1;1" dur="4.5s" repeatCount="indefinite" />
        <animate attributeName="x2" values="0;2" dur="4.5s" repeatCount="indefinite" />
      </linearGradient>
    </defs>
  );
}
