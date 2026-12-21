import { useEffect, useMemo, useState } from 'react';
import { remoto, type Evento } from '../../lib/medicion';

/**
 * Historial por día, fuentes de tráfico y enlaces para la pauta.
 * Lo estándar en paneles de analítica (p. ej. Plausible): gráfico por día con comparación frente al
 * periodo anterior, de dónde llegan las visitas (redes, buscadores, campañas UTM) y exportar.
 * En la reunión del 19/12 se pidió para medir el efecto de las campañas en Instagram y Facebook.
 */

interface Dia { fecha: string; datos: Record<string, number> }

const NOMBRE_FUENTE: Record<string, string> = {
  instagram: 'Instagram', facebook: 'Facebook', google: 'Google', bing: 'Bing', whatsapp: 'WhatsApp', tiktok: 'TikTok',
  linkedin: 'LinkedIn', youtube: 'YouTube', directo: 'Directo (escribió la dirección o un enlace guardado)', 'otro-sitio': 'Otro sitio web',
};
export const nombreFuente = (k: string) => NOMBRE_FUENTE[k] ?? k;

const DIA_MS = 86_400_000;
const fechaBogota = (t: number) => new Date(t - 5 * 3600_000).toISOString().slice(0, 10);
const corta = (f: string) => { const [, m, d] = f.split('-'); return `${Number(d)}/${Number(m)}`; };

/** Sin servidor (local y pruebas): arma los días con los eventos de este navegador. */
function diasLocales(eventos: Evento[], n: number): Dia[] {
  const hoy = Date.now();
  const fechas = Array.from({ length: n * 2 }, (_, i) => fechaBogota(hoy - (n * 2 - 1 - i) * DIA_MS));
  const m = new Map<string, Record<string, number>>(fechas.map((f) => [f, {}]));
  const sumar = (f: string, c: string) => { const d = m.get(f); if (d) d[c] = (d[c] ?? 0) + 1; };
  for (const ev of eventos) {
    const f = fechaBogota(ev.t);
    const fuente = typeof ev.p.fuente === 'string' ? ev.p.fuente : 'directo';
    if (ev.e === 'visita' && ev.p.nueva === 1) { sumar(f, 'visitas'); sumar(f, `f:${fuente}`); if (ev.p.campana) sumar(f, `c:${ev.p.campana}`); }
    if (ev.e === 'whatsapp_click') { sumar(f, 'whatsapp'); sumar(f, `wf:${fuente}`); if (ev.p.campana) sumar(f, `wc:${ev.p.campana}`); }
    if (ev.e === 'quote_start') sumar(f, 'cotizaciones');
  }
  return fechas.map((fecha) => ({ fecha, datos: m.get(fecha)! }));
}

function sumaDe(dias: Dia[], campo: string) { return dias.reduce((a, d) => a + (d.datos[campo] ?? 0), 0); }
function porPrefijo(dias: Dia[], prefijo: string) {
  const m = new Map<string, number>();
  for (const d of dias) for (const [k, v] of Object.entries(d.datos)) if (k.startsWith(prefijo)) m.set(k.slice(prefijo.length), (m.get(k.slice(prefijo.length)) ?? 0) + v);
  return m;
}

function cambio(actual: number, antes: number, n: number): { texto: string; tipo: 'sube' | 'baja' | 'igual' } {
  if (!antes) return { texto: 'sin datos del periodo anterior', tipo: 'igual' };
  const p = Math.round(((actual - antes) / antes) * 100);
  return { texto: `${p > 0 ? '+' : ''}${p} % frente a los ${n} días anteriores`, tipo: p > 0 ? 'sube' : p < 0 ? 'baja' : 'igual' };
}

export default function Historial({ eventos, nuevo, parte, n, setN }: { eventos: Evento[]; nuevo: number; parte: 'tendencia' | 'fuentes'; n: number; setN: (n: number) => void }) {
  const [dias, setDias] = useState<Dia[] | null>(null);
  const [error, setError] = useState(false);
  // Las fechas dependen del reloj: se dibuja solo en el navegador para no chocar con el HTML del build.
  const [montado, setMontado] = useState(false);
  useEffect(() => setMontado(true), []);

  useEffect(() => {
    if (!remoto) return;
    let vivo = true;
    const traer = async () => {
      try {
        const r = await fetch(`/api/resumen?dias=${n}`, { cache: 'no-store', credentials: 'same-origin' });
        const j = await r.json() as { ok: boolean; dias?: Dia[] };
        if (!vivo) return;
        if (!j.ok || !j.dias) { setError(true); return; }
        setError(false); setDias(j.dias);
      } catch { if (vivo) setError(true); }
    };
    traer();
    const id = setInterval(() => { if (document.visibilityState === 'visible') traer(); }, 30_000);
    return () => { vivo = false; clearInterval(id); };
  }, [n]);

  const todos = useMemo(() => (remoto ? dias : diasLocales(eventos, n)), [dias, eventos, n, nuevo]);
  if (!montado || !todos) return <section className="tarjeta-admin ancho"><p className="pulso" role="status">{error ? 'No se pudo leer el historial.' : 'Cargando el historial…'}</p></section>;

  const actual = todos.slice(n);
  const antes = todos.slice(0, n);
  const visitas = sumaDe(actual, 'visitas'), visitasAntes = sumaDe(antes, 'visitas');
  const wa = sumaDe(actual, 'whatsapp'), waAntes = sumaDe(antes, 'whatsapp');
  const conv = visitas ? Math.round((wa / visitas) * 100) : 0;
  const convAntes = visitasAntes ? Math.round((waAntes / visitasAntes) * 100) : 0;
  const fuentes = porPrefijo(actual, 'f:');
  const waFuente = porPrefijo(actual, 'wf:');
  const filasFuente = [...new Set([...fuentes.keys(), ...waFuente.keys()])]
    .map((k) => ({ k, v: fuentes.get(k) ?? 0, w: waFuente.get(k) ?? 0 }))
    .sort((a, b) => b.v - a.v || b.w - a.w);
  const waCampana = porPrefijo(actual, 'wc:');
  const campanas = [...porPrefijo(actual, 'c:').entries()].sort((a, b) => b[1] - a[1]);

  const exportar = () => {
    const filas = [['fecha', 'visitas', 'clics_whatsapp', 'cotizaciones_empezadas', ...filasFuente.map((f) => `visitas_${f.k}`)]];
    for (const d of actual) filas.push([d.fecha, d.datos.visitas ?? 0, d.datos.whatsapp ?? 0, d.datos.cotizaciones ?? 0, ...filasFuente.map((f) => d.datos[`f:${f.k}`] ?? 0)].map(String));
    const url = URL.createObjectURL(new Blob(['\ufeff' + filas.map((f) => f.join(';')).join('\n')], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = `kairos-glass-ultimos-${n}-dias-${fechaBogota(Date.now())}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const cV = cambio(visitas, visitasAntes, n), cW = cambio(wa, waAntes, n);
  const dif = conv - convAntes;

  const cab = (titulo: string, id: string) => (
    <div className="feed-cab">
      <h2 id={id}>{titulo}</h2>
      <div className="historial-acc">
        <div className="segmentos" role="radiogroup" aria-label="Días del historial">
          {[7, 30, 90].map((x) => (
            <button key={x} type="button" role="radio" aria-checked={n === x} onClick={() => setN(x)}>{x} días</button>
          ))}
        </div>
        <button type="button" className="btn btn-borde btn-chico" onClick={exportar}>Exportar CSV</button>
      </div>
    </div>
  );

  if (parte === 'tendencia') return (
      <section className="tarjeta-admin ancho historial" aria-labelledby="t-historial">
        {cab(`Últimos ${n} días`, 't-historial')}
        <div className="historial-kpis">
          <Dato titulo="Visitas" valor={visitas} nota={cV.texto} tipo={cV.tipo} />
          <Dato titulo="Clics a WhatsApp" valor={wa} nota={cW.texto} tipo={cW.tipo} />
          <Dato titulo="Conversión a WhatsApp" valor={`${conv} %`} nota={visitasAntes ? `${dif > 0 ? '+' : ''}${dif} puntos frente a los ${n} días anteriores` : 'sin datos del periodo anterior'} tipo={!visitasAntes ? 'igual' : dif > 0 ? 'sube' : dif < 0 ? 'baja' : 'igual'} />
        </div>
        <Barras titulo="Visitas por día" dias={actual} campo="visitas" unidad="visitas" />
        <Barras titulo="Clics a WhatsApp por día" dias={actual} campo="whatsapp" unidad="clics" />
        <details className="historial-tabla">
          <summary>Ver como tabla</summary>
          <div className="tabla-caja tabla-dias" tabIndex={0} role="region" aria-label="Visitas y clics por día"><table>
            <thead><tr><th scope="col">Día</th><th scope="col">Visitas</th><th scope="col">Clics a WhatsApp</th><th scope="col">Cotizaciones empezadas</th></tr></thead>
            <tbody>
              {[...actual].reverse().map((d) => (
                <tr key={d.fecha}><th scope="row">{d.fecha}</th><td>{d.datos.visitas ?? 0}</td><td>{d.datos.whatsapp ?? 0}</td><td>{d.datos.cotizaciones ?? 0}</td></tr>
              ))}
            </tbody>
          </table></div>
        </details>
      </section>
  );

  return (
    <>
      <section className="tarjeta-admin ancho historial" aria-labelledby="t-fuentes">
        {cab(`De dónde llegan las visitas · últimos ${n} días`, 't-fuentes')}
        {filasFuente.length === 0 ? <p className="texto-suave vacio">Sin datos aún. Cuando arranque la pauta, aquí se ve cuántas visitas y clics trae cada red.</p> : (
          <div className="tabla-caja" tabIndex={0} role="region" aria-label="Tabla de fuentes"><table className="tabla-fuentes">
            <thead><tr><th scope="col">Fuente</th><th scope="col">Visitas</th><th scope="col">Clics a WhatsApp</th><th scope="col">Conversión</th></tr></thead>
            <tbody>
              {filasFuente.map((f) => (
                <tr key={f.k}>
                  <th scope="row">{nombreFuente(f.k)}</th>
                  <td data-eti="Visitas"><span className="barra mini"><span style={{ width: `${(f.v / Math.max(1, filasFuente[0].v)) * 100}%` }} /></span>{f.v}</td>
                  <td data-eti="Clics a WhatsApp">{f.w}</td>
                  <td data-eti="Conversión">{f.v ? `${Math.round((f.w / f.v) * 100)} %` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
        {campanas.length > 0 && (
          <>
            <h3 className="sub-admin">Campañas (enlaces con utm_campaign)</h3>
            <div className="tabla-caja" tabIndex={0} role="region" aria-label="Tabla de campañas"><table className="tabla-fuentes">
              <thead><tr><th scope="col">Campaña</th><th scope="col">Visitas</th><th scope="col">Clics a WhatsApp</th><th scope="col">Conversión</th></tr></thead>
              <tbody>
                {campanas.slice(0, 10).map(([k, v]) => {
                  const w = waCampana.get(k) ?? 0;
                  return (
                    <tr key={k}>
                      <th scope="row">{nombreCampana(k)}</th>
                      <td data-eti="Visitas"><span className="barra mini"><span style={{ width: `${(v / campanas[0][1]) * 100}%` }} /></span>{v}</td>
                      <td data-eti="Clics a WhatsApp">{w}</td>
                      <td data-eti="Conversión">{v ? `${Math.round((w / v) * 100)} %` : '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table></div>
          </>
        )}
      </section>

      <EnlacePauta />
    </>
  );
}

function Dato({ titulo, valor, nota, tipo }: { titulo: string; valor: number | string; nota: string; tipo: 'sube' | 'baja' | 'igual' }) {
  return (
    <div className="kpi">
      <p>{titulo}</p>
      <strong>{valor}</strong>
      <span className={`cambio ${tipo}`}>{tipo === 'sube' ? '▲ ' : tipo === 'baja' ? '▼ ' : ''}{nota}</span>
    </div>
  );
}

/** Barras por día: una serie por gráfico (sin doble eje), con valor al pasar el puntero o enfocar. */
function Barras({ titulo, dias, campo, unidad }: { titulo: string; dias: Dia[]; campo: string; unidad: string }) {
  const [activo, setActivo] = useState<number | null>(null);
  const valores = dias.map((d) => d.datos[campo] ?? 0);
  const max = Math.max(1, ...valores);
  const W = 720, H = 120, abajo = 1, arriba = 4;
  const paso = W / dias.length;
  const ancho = Math.max(2, Math.min(18, paso - 2));
  const y = (v: number) => H - abajo - ((H - abajo - arriba) * v) / max;
  const marcas = dias.length <= 7 ? dias.map((_, i) => i) : [0, Math.floor(dias.length / 2), dias.length - 1];
  const i = activo;
  return (
    <figure className="barras">
      <figcaption>
        <span>{titulo}</span>
        <span className="texto-suave" aria-live="polite">{i !== null ? `${corta(dias[i].fecha)}: ${valores[i]} ${unidad}` : `Total: ${valores.reduce((a, b) => a + b, 0)} · día más alto: ${valores.some(Boolean) ? max : 0}`}</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`${titulo}. Total ${valores.reduce((a, b) => a + b, 0)} ${unidad}.`} onMouseLeave={() => setActivo(null)}>
        <line x1="0" x2={W} y1={H - abajo} y2={H - abajo} className="eje" />
        {valores.map((v, j) => {
          const x = j * paso + (paso - ancho) / 2;
          const alto = Math.max(v ? 3 : 0, H - abajo - y(v));
          return (
            <g key={dias[j].fecha} onMouseEnter={() => setActivo(j)} onFocus={() => setActivo(j)} onBlur={() => setActivo(null)} tabIndex={-1}>
              <rect className="zona" x={j * paso} y={0} width={paso} height={H - abajo} />
              <rect className={`barra-dia${activo === j ? ' activa' : ''}`} x={x} y={H - abajo - alto} width={ancho} height={alto} />
            </g>
          );
        })}
      </svg>
      <p className="barras-eje" aria-hidden="true">
        {marcas.map((j) => <span key={j}>{corta(dias[j].fecha)}</span>)}
      </p>
    </figure>
  );
}

const REDES = [
  { id: 'instagram', nombre: 'Instagram', medio: 'social' },
  { id: 'facebook', nombre: 'Facebook', medio: 'social' },
  { id: 'google', nombre: 'Google Ads', medio: 'cpc' },
  { id: 'whatsapp', nombre: 'WhatsApp (estados o difusión)', medio: 'mensaje' },
  { id: 'tarjeta', nombre: 'Tarjeta, volante o QR', medio: 'impreso' },
];

/** Enlace con parámetros UTM para cada anuncio: así el panel sabe qué campaña trajo cada visita. */
/** «divisiones-enero» → «Divisiones enero». */
const nombreCampana = (k: string) => { const t = k.replace(/[-_]+/g, ' ').trim(); return t.charAt(0).toUpperCase() + t.slice(1); };

function EnlacePauta() {
  const [red, setRed] = useState('instagram');
  const [campana, setCampana] = useState('');
  const [copiado, setCopiado] = useState(false);
  const r = REDES.find((x) => x.id === red)!;
  const slug = campana.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  const base = typeof location === 'undefined' ? 'https://kairosglass.com' : location.origin;
  const url = `${base}/?utm_source=${r.id}&utm_medium=${r.medio}${slug ? `&utm_campaign=${slug}` : ''}`;
  const copiar = async () => {
    try { await navigator.clipboard.writeText(url); setCopiado(true); setTimeout(() => setCopiado(false), 2000); } catch { /* sin permiso */ }
  };
  return (
    <section className="tarjeta-admin ancho" aria-labelledby="t-enlace">
      <h2 id="t-enlace">Enlace para un anuncio</h2>
      <p className="texto-suave editor-nota">Use este enlace en cada anuncio o publicación. Así la tabla de arriba muestra qué red y qué campaña trajo las visitas y los clics.</p>
      <div className="editor-fila">
        <label className="campo">
          <span>Dónde lo va a poner</span>
          <select value={red} onChange={(e) => setRed(e.target.value)}>
            {REDES.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
          </select>
        </label>
        <label className="campo">
          <span>Nombre de la campaña <span className="opcional">(opcional)</span></span>
          <input value={campana} maxLength={40} placeholder="Ej.: divisiones enero" onChange={(e) => setCampana(e.target.value)} />
        </label>
      </div>
      <div className="enlace-caja">
        <code>{url}</code>
        <button type="button" className="btn btn-p btn-chico" onClick={copiar}>{copiado ? 'Copiado' : 'Copiar enlace'}</button>
      </div>
    </section>
  );
}
