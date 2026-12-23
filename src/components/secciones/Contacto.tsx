import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { definido, esDemo, servicioPorId, sitio } from '../../content/sitio';
import { registrar } from '../../lib/medicion';
import { abrirWhatsApp, actualizar, irAlFormulario, useSeleccion } from '../../lib/seleccion';
import { enlaceWhatsApp, redactarMensaje, telefonoLegible } from '../../lib/whatsapp';
import Medidas, { medidaValida, rangoArea } from '../Medidas';

type Error = 'servicio' | 'servicioOtro' | 'zona' | 'zonaOtra' | 'autorizo';

const MENSAJES: Record<Error, string> = {
  servicio: 'Elija el servicio que quiere cotizar.',
  servicioOtro: 'Cuéntenos qué servicio necesita.',
  zona: 'Elija el municipio de la obra.',
  zonaOtra: 'Escriba el municipio o barrio de la obra.',
  autorizo: 'Para continuar, autorice el tratamiento de sus datos.',
};

/** Formulario que arma el mensaje y abre WhatsApp. No guarda datos en ningún servidor. */
export default function Contacto() {
  const { servicio, zona } = useSeleccion();
  const [servicioOtro, setServicioOtro] = useState('');
  const [zonaOtra, setZonaOtra] = useState('');
  const [nombre, setNombre] = useState('');
  const [detalle, setDetalle] = useState('');
  const [ancho, setAncho] = useState('');
  const [alto, setAlto] = useState('');
  const medidasEnviadas = useRef('');
  const [autorizo, setAutorizo] = useState(false);
  const [errores, setErrores] = useState<Error[]>([]);
  const [listo, setListo] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const empezado = useRef(false);
  const campos = useRef(new Set<string>());
  const seccion = useRef<HTMLElement>(null);
  const detener = useRef<() => void>(() => {});
  const datosContacto = ([['WhatsApp', telefonoLegible(sitio.contacto.whatsapp)], ['Correo', sitio.contacto.correo], ['Horario', sitio.contacto.horario]] as const)
    .filter(([, v]) => definido(v));

  // Si la persona tocó el formulario antes de que cargara el JavaScript (el HTML llega primero),
  // se recogen esos valores para no perderlos.
  useEffect(() => {
    const valor = (id: string) => (document.getElementById(id) as HTMLInputElement | HTMLSelectElement | null)?.value ?? '';
    const s = valor('f-servicio'), z = valor('f-zona');
    if (s || z) actualizar({ ...(s ? { servicio: s } : {}), ...(z ? { zona: z } : {}) });
    if (valor('f-nombre')) setNombre(valor('f-nombre'));
    if (valor('f-detalle')) setDetalle(valor('f-detalle'));
    if ((document.getElementById('f-autorizo') as HTMLInputElement | null)?.checked) setAutorizo(true);
    setListo(true);
    // Desde la página de un servicio: /?servicio=banos#contacto llega con el servicio elegido.
    const pedido = new URLSearchParams(location.search).get('servicio');
    if (pedido && servicioPorId(pedido)) {
      actualizar({ servicio: pedido });
      history.replaceState(null, '', `${location.pathname}#contacto`);
      setTimeout(irAlFormulario, 50);
    }
  }, []);

  // «Cotizar una división» o una zona del mapa: mostrar el formulario y enfocar lo que falta.
  useEffect(() => {
    const ir = () => requestAnimationFrame(() => {
      const suave = document.documentElement.dataset.movimiento !== 'soft';
      const s = document.getElementById('f-servicio') as HTMLSelectElement | null;
      const z = document.getElementById('f-zona') as HTMLSelectElement | null;
      const destino = (!s?.value ? s : !z?.value ? z : document.getElementById('f-enviar')) as HTMLElement | null;
      if (!destino) { seccion.current?.scrollIntoView({ block: 'start' }); return; }
      // Las secciones de arriba usan content-visibility: su alto real aparece al acercarse,
      // así que se centra el campo y, si el diseño se movió, se corrige al terminar.
      destino.scrollIntoView({ behavior: suave ? 'smooth' : 'auto', block: 'center' });
      destino.focus({ preventScroll: true });
      const corregir = () => {
        const r = destino.getBoundingClientRect();
        if (r.top < 0 || r.bottom > innerHeight) destino.scrollIntoView({ behavior: 'auto', block: 'center' });
      };
      // Se espera a que el desplazamiento termine (scrollY quieto) antes de corregir.
      // Si la persona toca, desplaza o escribe mientras tanto, no se corrige nada.
      detener.current();
      let antes = -1, quieto = 0, vueltas = 0;
      const vigilar = setInterval(() => {
        quieto = scrollY === antes ? quieto + 1 : 0;
        antes = scrollY;
        if (quieto >= 2 || ++vueltas > 30) { parar(); corregir(); }
      }, 100);
      const eventos = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
      const parar = () => { clearInterval(vigilar); eventos.forEach((n) => removeEventListener(n, parar)); detener.current = () => {}; };
      setTimeout(() => eventos.forEach((n) => addEventListener(n, parar, { passive: true })), 0);
      detener.current = parar;
    });
    addEventListener('kg-ir-formulario', ir);
    return () => removeEventListener('kg-ir-formulario', ir);
  }, []);

  const conMedidas = medidaValida(Number(ancho)) && medidaValida(Number(alto));
  const datos = { nombre, servicio, servicioOtro, zona, zonaOtra, detalle, ...(conMedidas ? { ancho: Number(ancho), alto: Number(alto) } : {}) };
  // Una medición por par de medidas distinto: solo la franja de área, nunca las medidas.
  const medirMedidas = () => {
    if (!conMedidas) return;
    const clave = `${ancho}x${alto}`;
    if (medidasEnviadas.current === clave) return;
    medidasEnviadas.current = clave;
    registrar('medidas', { service_id: servicio || 'sin_elegir', rango: rangoArea(Number(ancho), Number(alto)) });
  };
  const texto = redactarMensaje(datos);
  const ayuda = servicioPorId(servicio)?.ayuda ?? 'Medidas aproximadas, tipo de vidrio, fecha deseada…';

  const empezar = (campo: string) => {
    if (!empezado.current) { empezado.current = true; registrar('quote_start', { service_id: servicio || 'sin_elegir' }); }
    if (!campos.current.has(campo)) { campos.current.add(campo); registrar('campo', { id: campo }); }
  };
  const quitarError = (e: Error) => setErrores((l) => l.filter((x) => x !== e));
  const invalido = (e: Error) => errores.includes(e);

  const enviar = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const faltan: Error[] = [];
    if (!servicio) faltan.push('servicio');
    if (servicio === 'otro' && !servicioOtro.trim()) faltan.push('servicioOtro');
    if (!zona) faltan.push('zona');
    if (zona === 'otra' && !zonaOtra.trim()) faltan.push('zonaOtra');
    if (!autorizo) faltan.push('autorizo');
    setErrores(faltan);
    if (faltan.length) {
      registrar('quote_error', { motivo: faltan[0] });
      const id = { servicio: 'f-servicio', servicioOtro: 'f-servicio-otro', zona: 'f-zona', zonaOtra: 'f-zona-otra', autorizo: 'f-autorizo' }[faltan[0]];
      document.getElementById(id)?.focus();
      return;
    }
    medirMedidas();
    abrirWhatsApp(texto, enlaceWhatsApp(texto), { placement: 'formulario', service_id: servicio, zone: zona });
    empezado.current = false;
  };

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2200);
      registrar('copiar_mensaje', { placement: 'formulario' });
    } catch { /* sin permiso de portapapeles */ }
  };

  const desc = (e: Error) => (invalido(e) ? `err-${e}` : undefined);

  return (
    <section ref={seccion} className="bloque contacto" id="contacto" aria-labelledby="contacto-titulo">
      <div className="contacto-cab">
        <p className="eti" data-aparecer><span className="eti-num">06</span>Cotización</p>
        <h2 id="contacto-titulo" data-aparecer>Cuéntenos su proyecto</h2>
        <p className="texto-suave" data-aparecer>
          Solo necesitamos el servicio y el municipio de la obra. Lo demás es opcional y lo puede contar por WhatsApp.
        </p>
      </div>
      <div className="contacto-extra">
        <div className="burbuja-caja" data-aparecer aria-live="polite">
          <p className="burbuja-eti">Mensaje preparado</p>
          {servicio && zona ? (
            <p className="burbuja">{texto}</p>
          ) : (
            <p className="burbuja burbuja-vacia">Elija el servicio y el municipio, y aquí verá el mensaje antes de enviarlo.</p>
          )}
        </div>
        {datosContacto.length > 0 && (
          <dl className="datos" data-aparecer>
            {datosContacto.map(([dt, dd]) => <div key={dt}><dt>{dt}</dt><dd>{dd}</dd></div>)}
          </dl>
        )}
      </div>

      <form className="formulario panel-vidrio" onSubmit={enviar} noValidate data-aparecer>
        <div className="campo">
          <label htmlFor="f-servicio">Servicio</label>
          <select
            id="f-servicio" value={servicio} aria-invalid={invalido('servicio') || undefined} aria-describedby={desc('servicio')}
            onFocus={() => empezar('servicio')}
            onChange={(e) => { actualizar({ servicio: e.target.value }); quitarError('servicio'); registrar('select_service', { service_id: e.target.value, placement: 'formulario' }); }}
          >
            <option value="" disabled>Elija una opción</option>
            {sitio.servicios.map((s) => <option key={s.id} value={s.id}>{s.titulo}</option>)}
            <option value="otro">Otro</option>
          </select>
          {invalido('servicio') && <p id="err-servicio" className="error">{MENSAJES.servicio}</p>}
        </div>
        {servicio === 'otro' && (
          <div className="campo">
            <label htmlFor="f-servicio-otro">¿Qué servicio necesita?</label>
            <input id="f-servicio-otro" value={servicioOtro} maxLength={60} aria-invalid={invalido('servicioOtro') || undefined} aria-describedby={desc('servicioOtro')}
              onFocus={() => empezar('servicio_otro')} onChange={(e) => { setServicioOtro(e.target.value); quitarError('servicioOtro'); }} />
            {invalido('servicioOtro') && <p id="err-servicioOtro" className="error">{MENSAJES.servicioOtro}</p>}
          </div>
        )}
        <div className="campo">
          <label htmlFor="f-zona">Municipio de la obra</label>
          <select
            id="f-zona" value={zona} aria-invalid={invalido('zona') || undefined} aria-describedby={desc('zona')}
            onFocus={() => empezar('zona')}
            onChange={(e) => { actualizar({ zona: e.target.value }); quitarError('zona'); registrar('select_zone', { zone: e.target.value, placement: 'formulario' }); }}
          >
            <option value="" disabled>Elija una opción</option>
            {sitio.zonas.map((z) => <option key={z.id} value={z.id}>{z.nombre}</option>)}
            <option value="otra">Otro lugar</option>
          </select>
          {invalido('zona') && <p id="err-zona" className="error">{MENSAJES.zona}</p>}
        </div>
        {zona === 'otra' && (
          <div className="campo">
            <label htmlFor="f-zona-otra">¿Dónde queda la obra?</label>
            <input id="f-zona-otra" value={zonaOtra} maxLength={60} aria-invalid={invalido('zonaOtra') || undefined} aria-describedby={`nota-zona ${desc('zonaOtra') ?? ''}`.trim()}
              onFocus={() => empezar('zona_otra')} onChange={(e) => { setZonaOtra(e.target.value); quitarError('zonaOtra'); }} />
            <p id="nota-zona" className="nota">Revisamos la disponibilidad antes de confirmar.</p>
            {invalido('zonaOtra') && <p id="err-zonaOtra" className="error">{MENSAJES.zonaOtra}</p>}
          </div>
        )}
        <details className="mas-datos" onToggle={(e) => { if ((e.currentTarget as HTMLDetailsElement).open) empezar('mas_datos'); }}>
          <summary>Agregar medidas, nombre o detalles <span className="opcional">(opcional)</span></summary>
        <Medidas servicio={servicio} ancho={ancho} alto={alto} onAncho={setAncho} onAlto={setAlto}
          onFoco={() => empezar('medidas')} onListo={medirMedidas} />
        <div className="campo">
          <label htmlFor="f-nombre">Nombre <span className="opcional">(opcional)</span></label>
          <input id="f-nombre" value={nombre} maxLength={60} autoComplete="given-name" onFocus={() => empezar('nombre')} onChange={(e) => setNombre(e.target.value)} />
        </div>
        <div className="campo">
          <label htmlFor="f-detalle">Detalles <span className="opcional">(opcional)</span></label>
          <textarea id="f-detalle" rows={3} maxLength={400} value={detalle} placeholder={ayuda} onFocus={() => empezar('detalle')} onChange={(e) => setDetalle(e.target.value)} />
        </div>
        </details>
        <p className="aviso">
          Kairos Glass usará estos datos solo para responder su solicitud por WhatsApp, según la{' '}
          <Link to="/politica-de-datos">política de tratamiento de datos</Link>. Este formulario no guarda información.
        </p>
        <div className="casilla">
          <input id="f-autorizo" type="checkbox" checked={autorizo} aria-invalid={invalido('autorizo') || undefined} aria-describedby={desc('autorizo')}
            onFocus={() => empezar('autorizo')} onChange={(e) => { setAutorizo(e.target.checked); quitarError('autorizo'); }} />
          <label htmlFor="f-autorizo">Autorizo el tratamiento de mis datos para responder esta solicitud (Ley 1581 de 2012).</label>
        </div>
        {invalido('autorizo') && <p id="err-autorizo" className="error" role="alert">{MENSAJES.autorizo}</p>}
        <div className="acciones">
          <button id="f-enviar" className="btn btn-p" type="submit" disabled={!listo}>
            {esDemo() ? 'Ver mensaje para WhatsApp' : 'Continuar en WhatsApp'}
          </button>
          <button className="btn btn-t" type="button" onClick={copiar} disabled={!listo}>
            {copiado ? 'Mensaje copiado' : 'Copiar mensaje'}
          </button>
        </div>
        <noscript>
          <p className="aviso">
            Sin JavaScript, escríbanos directamente: <a href={enlaceWhatsApp()}>abrir WhatsApp</a>.
          </p>
        </noscript>
      </form>
    </section>
  );
}
