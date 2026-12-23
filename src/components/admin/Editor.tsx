import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { combinar, sitioBase, src } from '../../content/sitio';
import {
  ANCHOS_PANEL, LIMITES, MAX_BYTES_FOTO, MAX_FOTOS_SERVICIO, correoValido, extension, normalizarWhatsapp, sanearContenido, whatsappValido,
  MAX_LISTA, type Contenido, type FotoSubida, type PaginaEditable, type ServicioEditable,
} from '../../content/editable';
import { detalleServicios } from '../../content/detalle-servicios';
import { remoto } from '../../lib/medicion';

/**
 * «Editar la web»: Nicolás cambia textos, datos de contacto, servicios y fotos sin depender de Kaizen
 * (reunión del 19/12/2026).
 * - Guardar deja un borrador en el servidor; la web no cambia.
 * - Publicar copia el borrador y reconstruye la web (1 a 2 minutos). La página sigue prerenderizada.
 * - En local (sin servidor) todo queda en este navegador, para probar.
 */

const CLAVE_LOCAL = 'kg-contenido-borrador';
const CLAVE_HISTORIAL_LOCAL = 'kg-contenido-historial';
const fotosLocales = new Map<string, string>(); // id → URL temporal, solo en modo local

const SESION_VENCIDA = 'La sesión venció. Entre con Google en otra pestaña y vuelva a intentarlo: lo que escribió sigue aquí.';

type Estado = 'cargando' | 'listo' | 'guardando' | 'publicando' | 'error';

const punto = (t: string) => (t.endsWith('.') ? t : `${t}.`);
const hora = (t?: number) => (t ? new Date(t).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' }) : '');

/** Recorta al centro en 3:2 y reduce a cada ancho. WebP si el navegador sabe; si no (Safari), JPEG. */
async function prepararFoto(archivo: File): Promise<{ partes: Record<string, string>; formato?: 'jpg'; vista: string }> {
  const bmp = await createImageBitmap(archivo);
  const [pw, ph] = [3, 2];
  const escala = Math.min(bmp.width / pw, bmp.height / ph);
  const sw = pw * escala, sh = ph * escala, sx = (bmp.width - sw) / 2, sy = (bmp.height - sh) / 2;
  const partes: Record<string, string> = {};
  let formato: 'jpg' | undefined;
  let vista = '';
  for (const w of ANCHOS_PANEL) {
    const h = Math.round((w * ph) / pw);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    g.drawImage(bmp, sx, sy, sw, sh, 0, 0, w, h);
    let calidad = 0.82;
    let blob = await new Promise<Blob | null>((r) => c.toBlob(r, formato === 'jpg' ? 'image/jpeg' : 'image/webp', calidad));
    if (blob && blob.type !== 'image/webp' && !formato) {
      formato = 'jpg';
      blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', calidad));
    }
    while (blob && blob.size > MAX_BYTES_FOTO && calidad > 0.4) {
      calidad -= 0.12;
      blob = await new Promise<Blob | null>((r) => c.toBlob(r, formato === 'jpg' ? 'image/jpeg' : 'image/webp', calidad));
    }
    if (!blob || blob.size > MAX_BYTES_FOTO) throw new Error('No se pudo reducir la foto.');
    const b64 = await new Promise<string>((r) => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(',')[1]); fr.readAsDataURL(blob!); });
    partes[String(w)] = b64;
    if (w === ANCHOS_PANEL[0]) vista = URL.createObjectURL(blob);
  }
  bmp.close();
  return { partes, formato, vista };
}

const vistaFoto = (f: FotoSubida) => fotosLocales.get(f.id) ?? (remoto ? `/api/fotos?id=${f.id}&w=480` : `/imagenes/panel/${f.id}-480.${extension(f)}`);

export type SeccionEditor = 'inicio' | 'contacto' | 'portada' | 'servicios' | 'pasos' | 'preguntas' | 'mensaje' | 'publicaciones';

export default function Editor({ seccion, irA }: { seccion: SeccionEditor; irA: (s: SeccionEditor) => void }) {
  const [estado, setEstado] = useState<Estado>('cargando');
  const [c, setC] = useState<Contenido>({ version: 1 });
  const [publicado, setPublicado] = useState<Contenido | null>(null);
  const [historial, setHistorial] = useState<Contenido[]>([]);
  const [publicarActivo, setPublicarActivo] = useState(false);
  const [cambios, setCambios] = useState(false);
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  // Cuenta las ediciones: si alguien escribe mientras se guarda, la respuesta no pisa lo nuevo.
  const ediciones = useRef(0);
  /** Marca de tiempo del borrador que se ve en pantalla. */
  const marca = useRef<number | undefined>(undefined);
  const [subiendo, setSubiendo] = useState('');
  const [servicioActivo, setServicioActivo] = useState(sitioBase.servicios[0]?.id ?? '');

  useEffect(() => {
    (async () => {
      if (!remoto) {
        try { setC(sanearContenido(JSON.parse(localStorage.getItem(CLAVE_LOCAL) ?? '{}'))); } catch { /* vacío */ }
        try { setHistorial((JSON.parse(localStorage.getItem(CLAVE_HISTORIAL_LOCAL) ?? '[]') as unknown[]).map(sanearContenido)); } catch { /* vacío */ }
        setEstado('listo');
        return;
      }
      try {
        const r = await fetch('/api/contenido', { cache: 'no-store', credentials: 'same-origin' });
        const j = await r.json() as { ok: boolean; borrador: Contenido | null; publicado: Contenido | null; historial?: Contenido[]; publicarActivo: boolean };
        if (!j.ok) throw new Error();
        setC(j.borrador ?? j.publicado ?? { version: 1 });
        marca.current = j.borrador?.actualizado;
        setPublicado(j.publicado);
        setHistorial(j.historial ?? []);
        setPublicarActivo(j.publicarActivo);
        setEstado('listo');
      } catch { setEstado('error'); }
    })();
  }, []);

  // Avisar si se sale con cambios sin guardar.
  useEffect(() => {
    if (!cambios) return;
    const f = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    addEventListener('beforeunload', f);
    return () => removeEventListener('beforeunload', f);
  }, [cambios]);

  const cambiar = (f: (x: Contenido) => Contenido) => {
    setC((x) => f(structuredClone(x)));
    ediciones.current++;
    setCambios(true);
    setAviso(null);
  };

  const vista = useMemo(() => combinar(sanearContenido(c)), [c]);
  const errores = useMemo(() => {
    const e: string[] = [];
    const wa = c.contacto?.whatsapp;
    if (wa && !whatsappValido(normalizarWhatsapp(wa))) e.push('Revise el WhatsApp: escriba los 10 dígitos del celular (ej.: 300 123 4567). El 57 se agrega solo.');
    const correo = c.contacto?.correo;
    if (correo && !correoValido(correo)) e.push('Revise el correo de contacto.');
    return e;
  }, [c]);

  const guardar = async (): Promise<boolean> => {
    if (errores.length) { setAviso({ tipo: 'error', texto: errores[0] }); return false; }
    setEstado('guardando');
    const limpio = sanearContenido(c);
    const alGuardar = ediciones.current;
    let sigueEditando = false;
    try {
      if (remoto) {
        const enviar = async () => {
          const r = await fetch('/api/contenido', { method: 'PUT', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(limpio) });
          return await r.json() as { ok: boolean; contenido?: Contenido; error?: string };
        };
        let j = await enviar();
        if (j.error === 'conflicto' && j.contenido) {
          const otro = `${j.contenido.por ?? 'Otra persona'} guardó cambios después de que usted abrió el panel (${hora(j.contenido.actualizado)}).`;
          if (!confirm(`${otro}\n\n¿Reemplazarlos con lo que usted tiene en pantalla?`)) throw new Error(`${otro} No se guardó nada: recargue la página para ver esos cambios.`);
          limpio.actualizado = j.contenido.actualizado;
          j = await enviar();
        }
        if (!j.ok || !j.contenido) throw new Error(j.error === 'sesion' ? SESION_VENCIDA : 'No se pudo guardar.');
        const guardado = j.contenido;
        sigueEditando = ediciones.current !== alGuardar;
        setC(sigueEditando ? (x) => ({ ...x, actualizado: guardado.actualizado, por: guardado.por }) : guardado);
        marca.current = guardado.actualizado;
      } else {
        limpio.actualizado = Date.now();
        localStorage.setItem(CLAVE_LOCAL, JSON.stringify(limpio));
        setC(limpio);
      }
      setCambios(sigueEditando);
      setEstado('listo');
      setAviso({ tipo: 'ok', texto: sigueEditando ? 'Borrador guardado. Lo que escribió mientras tanto aún no: guarde de nuevo.' : 'Borrador guardado. La web todavía no cambia: use «Publicar cambios» cuando esté listo.' });
      return true;
    } catch (e) {
      setEstado('listo');
      setAviso({ tipo: 'error', texto: (e as Error).message || 'No se pudo guardar.' });
      return false;
    }
  };

  const publicar = async () => {
    if (!confirm('¿Publicar los cambios en la web? Los verán todos los visitantes en 1 a 2 minutos.')) return;
    if (cambios && !(await guardar())) return;
    if (!remoto) {
      const v = { ...sanearContenido(c), actualizado: Date.now() };
      const h = [v, ...historial].slice(0, 15);
      try { localStorage.setItem(CLAVE_HISTORIAL_LOCAL, JSON.stringify(h)); } catch { /* lleno */ }
      setHistorial(h); setPublicado(v);
      setAviso({ tipo: 'ok', texto: 'Modo local: aquí no se publica. En la web publicada este botón actualiza la página.' });
      return;
    }
    setEstado('publicando');
    try {
      const r = await fetch('/api/publicar', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ actualizado: marca.current }) });
      const j = await r.json() as { ok: boolean; error?: string; desplegando?: boolean; sinCambios?: boolean; contenido?: Contenido };
      if (!j.ok) throw new Error(j.error === 'sesion' ? SESION_VENCIDA
        : j.error === 'sin-borrador' ? 'Todavía no hay cambios guardados para publicar.'
        : j.error === 'conflicto' ? 'Otra persona guardó cambios en el borrador. Recargue la página, revíselos y publique.'
        : 'No se pudo publicar. Inténtelo de nuevo.');
      setPublicado(j.contenido ?? null);
      if (j.contenido && !j.sinCambios) setHistorial((h) => [j.contenido!, ...h].slice(0, 15));
      setAviso({
        tipo: 'ok',
        texto: j.sinCambios && j.desplegando
          ? 'No había cambios nuevos: se volvió a actualizar la web con la versión publicada.'
          : j.desplegando
          ? 'Publicado. La web se está actualizando y queda lista en 1 a 2 minutos.'
          : 'Quedó guardado como versión publicada, pero falta conectar la actualización automática (DEPLOY_HOOK_URL). Avísele a Kaizen.',
      });
    } catch (e) {
      setAviso({ tipo: 'error', texto: e instanceof SyntaxError || e instanceof TypeError ? 'No se pudo publicar. Revise la conexión e inténtelo de nuevo.' : (e as Error).message });
    }
    setEstado('listo');
  };

  const subir = async (servicio: string, archivos: FileList | null, origen: 'banco' | 'obra') => {
    if (!archivos?.length) return;
    const actuales = c.servicios?.[servicio]?.fotos?.length ?? 0;
    const total = archivos.length; // el campo se vacía mientras suben: FileList queda en 0
    const lista = [...archivos].slice(0, Math.max(0, MAX_FOTOS_SERVICIO - actuales));
    if (!lista.length) { setAviso({ tipo: 'error', texto: `Cada servicio admite hasta ${MAX_FOTOS_SERVICIO} fotos.` }); return; }
    const fallidas: string[] = [];
    for (const [i, archivo] of lista.entries()) {
      setSubiendo(`${servicio}: foto ${i + 1} de ${lista.length}…`);
      try {
        const { partes, formato, vista: url } = await prepararFoto(archivo);
        let id: string;
        if (remoto) {
          const r = await fetch('/api/fotos', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(partes) });
          const j = await r.json() as { ok: boolean; id?: string };
          if (!j.ok || !j.id) throw new Error();
          id = j.id;
        } else {
          id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => 'abcdefghijklmnopqrstuvwxyz0123456789'[n % 36]).join('');
        }
        fotosLocales.set(id, url);
        cambiar((x) => {
          const s = (x.servicios ??= {})[servicio] ??= {};
          (s.fotos ??= []).push({ id, alt: '', origen, ...(formato ? { formato } : {}) });
          return x;
        });
      } catch {
        fallidas.push(`«${archivo.name}»`);
      }
    }
    setSubiendo('');
    // Al final, para que la siguiente foto no borre el aviso.
    const avisos = [
      fallidas.length ? `No se pudo subir ${fallidas.join(', ')}. Use fotos JPG, PNG o WebP.` : '',
      total > lista.length ? `Cada servicio admite hasta ${MAX_FOTOS_SERVICIO} fotos: se omitieron ${total - lista.length}.` : '',
    ].filter(Boolean);
    if (avisos.length) setAviso({ tipo: 'error', texto: avisos.join(' ') });
  };

  if (estado === 'cargando') return <p className="pulso" role="status">Cargando el contenido…</p>;
  if (estado === 'error') return <p className="acceso-aviso" role="alert">No se pudo cargar el contenido. Recargue la página.</p>;

  const b = sitioBase;
  const s = (id: string): ServicioEditable => c.servicios?.[id] ?? {};
  const setServicio = (id: string, f: (e: ServicioEditable) => void) => cambiar((x) => { f((x.servicios ??= {})[id] ??= {}); return x; });
  const ocupado = estado === 'guardando' || estado === 'publicando' || !!subiendo;

  return (
    <div className="editor">
      <div className="editor-barra panel-vidrio" role="region" aria-label="Guardar y publicar">
        <div className="editor-estado">
          <strong>{cambios ? 'Cambios sin guardar' : c.actualizado ? 'Borrador guardado' : 'Sin cambios'}</strong>
          <span className="texto-suave">
            {c.actualizado ? `Borrador: ${punto(hora(c.actualizado) + (c.por ? ` · ${c.por}` : ''))} ` : ''}
            {publicado?.actualizado ? `Publicado: ${punto(hora(publicado.actualizado))}` : remoto ? 'Aún no se ha publicado nada desde el panel.' : 'Modo local: se guarda en este navegador.'}
          </span>
        </div>
        <div className="editor-acc">
          <button type="button" className="btn btn-borde btn-chico" onClick={guardar} disabled={ocupado || !cambios}>
            {estado === 'guardando' ? 'Guardando…' : 'Guardar borrador'}
          </button>
          <button type="button" className="btn btn-p btn-chico" onClick={publicar} disabled={ocupado}>
            {estado === 'publicando' ? 'Publicando…' : 'Publicar cambios'}
          </button>
        </div>
        {(aviso || subiendo) && (
          <p className={`editor-aviso ${aviso?.tipo ?? ''}`} role={aviso?.tipo === 'error' ? 'alert' : 'status'}>{subiendo || aviso?.texto}</p>
        )}
        {remoto && !publicarActivo && (
          <p className="editor-aviso error">Falta conectar la actualización automática de la web (variable DEPLOY_HOOK_URL). Puede guardar, pero publicar no cambiará la página.</p>
        )}
      </div>

      {seccion === 'inicio' && <>
        <Pendientes c={c} vista={vista} irA={irA} />
        <section className="tarjeta-admin ancho editor-bloque" aria-labelledby="t-como">
          <h2 id="t-como">Cómo funciona</h2>
          <ol className="editor-pasos-ayuda">
            <li><strong>Edite</strong><span className="texto-suave">Elija una sección en el menú. Si deja un campo vacío, la web usa el texto que trae por defecto (el que se ve en gris).</span></li>
            <li><strong>Guarde el borrador</strong><span className="texto-suave">Queda guardado para seguir después. La web todavía no cambia.</span></li>
            <li><strong>Publique</strong><span className="texto-suave">«Publicar cambios» actualiza la web en 1 a 2 minutos. Cada publicación queda en «Publicaciones» por si quiere volver atrás.</span></li>
          </ol>
        </section>
      </>}

      {seccion === 'contacto' && <Bloque titulo="Datos de contacto" nota="El WhatsApp real reemplaza el número de prueba: los botones abren ese chat.">
        <Campo etiqueta="WhatsApp (celular)" valor={c.contacto?.whatsapp ?? ''} ejemplo="300 123 4567" max={20} modo="tel"
          onCambio={(v) => cambiar((x) => { (x.contacto ??= {}).whatsapp = v.replace(/[^0-9]/g, ''); return x; })} />
        <Campo etiqueta="Correo" valor={c.contacto?.correo ?? ''} ejemplo="contacto@kairosglass.com" max={254} modo="email"
          onCambio={(v) => cambiar((x) => { (x.contacto ??= {}).correo = v.trim(); return x; })} />
        <Campo etiqueta="Horario" valor={c.contacto?.horario ?? ''} ejemplo="Lunes a sábado, 8:00 a. m. a 5:00 p. m." max={LIMITES.titulo}
          onCambio={(v) => cambiar((x) => { (x.contacto ??= {}).horario = v; return x; })} />
      </Bloque>}

      {seccion === 'portada' && <Bloque titulo="Portada" nota="Lo primero que ve el visitante. A la derecha, cómo queda.">
        <div className="editor-con-vista">
        <div className="editor-campos">
        <div className="editor-fila">
          <Campo etiqueta="Título, línea 1" valor={c.portada?.titulo1 ?? ''} ejemplo={b.portada.titulo[0]} max={LIMITES.corto}
            onCambio={(v) => cambiar((x) => { (x.portada ??= {}).titulo1 = v; return x; })} />
          <Campo etiqueta="Título, línea 2" valor={c.portada?.titulo2 ?? ''} ejemplo={b.portada.titulo[1]} max={LIMITES.corto}
            onCambio={(v) => cambiar((x) => { (x.portada ??= {}).titulo2 = v; return x; })} />
          <Campo etiqueta="Palabra destacada" valor={c.portada?.destacado ?? ''} ejemplo={b.portada.destacado} max={LIMITES.corto}
            onCambio={(v) => cambiar((x) => { (x.portada ??= {}).destacado = v; return x; })} />
        </div>
        <Campo etiqueta="Texto" valor={c.portada?.texto ?? ''} ejemplo={b.portada.texto} max={LIMITES.texto} largo
          onCambio={(v) => cambiar((x) => { (x.portada ??= {}).texto = v; return x; })} />
        </div>
        <figure className="vista-portada" aria-label="Vista previa de la portada">
          <figcaption>Vista previa</figcaption>
          <p className="vista-eti">{sitioBase.nombre}</p>
          <p className="vista-titulo">{vista.portada.titulo[0]}<br />{vista.portada.titulo[1]} <b>{vista.portada.destacado}</b></p>
          <p className="vista-texto">{vista.portada.texto}</p>
          <span className="vista-btn">Cotizar por WhatsApp</span>
        </figure>
        </div>
      </Bloque>}

      {seccion === 'servicios' && <Bloque titulo="Servicios" nota={`Cada servicio muestra sus fotos en un carrusel (hasta ${MAX_FOTOS_SERVICIO}). Las fotos se recortan solas en formato 3:2.`}>
        <div className="editor-selector" role="tablist" aria-label="Servicio a editar">
          {b.servicios.map((base) => {
            const e = s(base.id);
            const n = (e.fotos?.length ?? 0) + (base.foto && !e.sinFotoBase ? 1 : 0);
            return (
              <button key={base.id} type="button" role="tab" aria-selected={servicioActivo === base.id} onClick={() => setServicioActivo(base.id)}
                className={e.visible === false ? 'oculto' : ''}>
                <strong>{e.titulo || base.titulo}</strong>
                <small>{e.visible === false ? 'Oculto' : `${n} foto${n === 1 ? '' : 's'}`}</small>
              </button>
            );
          })}
        </div>
        {b.servicios.filter((base) => base.id === servicioActivo).map((base) => {
          const e = s(base.id);
          const visible = e.visible !== false;
          const fotos = e.fotos ?? [];
          return (
            <article key={base.id} className={`editor-servicio${visible ? '' : ' oculto'}`}>
              <header className="editor-servicio-cab">
                <h3>{e.titulo || base.titulo}</h3>
                <label className="interruptor">
                  <input type="checkbox" checked={visible} onChange={(ev) => setServicio(base.id, (x) => { x.visible = ev.target.checked ? undefined : false; })} />
                  <span>{visible ? 'Visible en la web' : 'Oculto'}</span>
                </label>
              </header>
              <div className="editor-fila">
                <Campo etiqueta="Nombre" valor={e.titulo ?? ''} ejemplo={base.titulo} max={LIMITES.corto} onCambio={(v) => setServicio(base.id, (x) => { x.titulo = v; })} />
                <Campo etiqueta="Texto del botón" valor={e.cta ?? ''} ejemplo={base.cta} max={LIMITES.cta} onCambio={(v) => setServicio(base.id, (x) => { x.cta = v; })} />
              </div>
              <Campo etiqueta="Descripción corta" valor={e.resumen ?? ''} ejemplo={base.resumen} max={LIMITES.texto} largo onCambio={(v) => setServicio(base.id, (x) => { x.resumen = v; })} />

              <p className="editor-sub">Fotos del carrusel</p>
              <ul className="editor-fotos">
                {base.foto && (
                  <li className={e.sinFotoBase ? 'apagada' : ''}>
                    <img src={src(base.foto, base.foto.anchos[0])} alt="" width={160} height={107} loading="lazy" />
                    <label className="editor-check">
                      <input type="checkbox" checked={!e.sinFotoBase} onChange={(ev) => setServicio(base.id, (x) => { x.sinFotoBase = ev.target.checked ? undefined : true; })} />
                      Imagen de referencia (IA)
                    </label>
                  </li>
                )}
                {fotos.map((f, i) => (
                  <li key={f.id}>
                    <img src={vistaFoto(f)} alt="" width={160} height={107} loading="lazy" />
                    <label className="editor-mini">
                      <span>Qué se ve (ayuda en Google)</span>
                      <input value={f.alt} maxLength={LIMITES.alt} placeholder="Ej.: división corrediza con perfil negro" onChange={(ev) => setServicio(base.id, (x) => { x.fotos![i].alt = ev.target.value; })} />
                    </label>
                    <label className="editor-mini">
                      <span>Origen</span>
                      <select value={f.origen} onChange={(ev) => setServicio(base.id, (x) => { x.fotos![i].origen = ev.target.value === 'obra' ? 'obra' : 'banco'; })}>
                        <option value="banco">Banco de imágenes</option>
                        <option value="obra">Foto real de obra</option>
                      </select>
                    </label>
                    <div className="editor-foto-acc">
                      <button type="button" className="btn btn-t btn-chico" disabled={i === 0} aria-label="Mover antes"
                        onClick={() => setServicio(base.id, (x) => { const l = x.fotos!; [l[i - 1], l[i]] = [l[i], l[i - 1]]; })}>←</button>
                      <button type="button" className="btn btn-t btn-chico" disabled={i === fotos.length - 1} aria-label="Mover después"
                        onClick={() => setServicio(base.id, (x) => { const l = x.fotos!; [l[i + 1], l[i]] = [l[i], l[i + 1]]; })}>→</button>
                      <button type="button" className="btn btn-t btn-chico" onClick={() => { if (confirm('¿Quitar esta foto del carrusel?')) setServicio(base.id, (x) => { x.fotos!.splice(i, 1); }); }}>Quitar</button>
                    </div>
                  </li>
                ))}
                {fotos.length < MAX_FOTOS_SERVICIO && (
                  <li className="editor-subir">
                    {(['obra', 'banco'] as const).map((o) => (
                      <label key={o}>
                        <input type="file" accept="image/jpeg,image/png,image/webp,image/heic" multiple disabled={ocupado}
                          onChange={(ev) => { subir(base.id, ev.target.files, o); ev.target.value = ''; }} />
                        <span aria-hidden="true">+</span>
                        {o === 'obra' ? 'Subir fotos reales de obra' : 'Subir fotos de banco'}
                        <small>{o === 'obra' ? 'Trabajos de Kairos Glass' : 'Se marcan «Ref.» en la web'}</small>
                      </label>
                    ))}
                  </li>
                )}
              </ul>
              <PaginaServicio id={base.id} pagina={e.pagina} cambiar={(f) => setServicio(base.id, (x) => { f(x.pagina ??= {}); })} />
            </article>
          );
        })}
      </Bloque>}

      {seccion === 'pasos' && <Bloque titulo="Cómo trabajamos (4 pasos)" nota="Los cuatro pasos que explican el proceso, en orden.">
        {b.pasos.map((p, i) => (
          <div key={i} className="editor-fila">
            <Campo etiqueta={`Paso ${i + 1}`} valor={c.pasos?.[i]?.titulo ?? ''} ejemplo={p.titulo} max={LIMITES.corto}
              onCambio={(v) => cambiar((x) => { x.pasos = (x.pasos ?? b.pasos.map(() => ({ titulo: '', texto: '' }))).map((q, j) => (j === i ? { ...q, titulo: v } : q)); return x; })} />
            <Campo etiqueta="Texto" valor={c.pasos?.[i]?.texto ?? ''} ejemplo={p.texto} max={LIMITES.texto} largo
              onCambio={(v) => cambiar((x) => { x.pasos = (x.pasos ?? b.pasos.map(() => ({ titulo: '', texto: '' }))).map((q, j) => (j === i ? { ...q, texto: v } : q)); return x; })} />
          </div>
        ))}
      </Bloque>}

      {seccion === 'preguntas' && <Bloque titulo="Preguntas frecuentes" nota="Las respuestas también ayudan a aparecer en Google.">
        {b.preguntas.map((q) => (
          <div key={q.id} className="editor-pregunta">
            <Campo etiqueta="Pregunta" valor={c.preguntas?.[q.id]?.p ?? ''} ejemplo={q.p} max={LIMITES.titulo}
              onCambio={(v) => cambiar((x) => { ((x.preguntas ??= {})[q.id] ??= {}).p = v; return x; })} />
            <Campo etiqueta="Respuesta" valor={c.preguntas?.[q.id]?.r ?? ''} ejemplo={q.r} max={LIMITES.respuesta} largo
              onCambio={(v) => cambiar((x) => { ((x.preguntas ??= {})[q.id] ??= {}).r = v; return x; })} />
          </div>
        ))}
      </Bloque>}

      {seccion === 'mensaje' && <Bloque titulo="Mensaje de WhatsApp" nota="Así termina el mensaje que el cliente le envía desde la web.">
        <Campo etiqueta="Frase final" valor={c.mensaje?.cierre ?? ''} ejemplo={b.mensaje.cierre} max={LIMITES.titulo}
          onCambio={(v) => cambiar((x) => { (x.mensaje ??= {}).cierre = v; return x; })} />
        <p className="editor-ejemplo">
          <span className="texto-suave">Ejemplo:</span> Hola, Kairos Glass. Quisiera cotizar {vista.servicios[0]?.objeto ?? 'una división de baño'} en Chía. {vista.mensaje.cierre}
        </p>
      </Bloque>}

      {seccion === 'publicaciones' && <Bloque titulo="Historial de publicaciones" nota="Las últimas 15 versiones publicadas. «Restaurar» la carga como borrador: revísela y publíquela si quiere volver a ella.">
        {historial.length === 0 ? <p className="texto-suave vacio">Aún no se ha publicado nada desde el panel.</p> : (
          <ol className="editor-historial">
            {historial.map((h, i) => (
              <li key={`${h.actualizado}-${i}`}>
                <span>
                  <strong>{hora(h.actualizado)}</strong>
                  <span className="texto-suave">{h.por ? ` · ${h.por}` : ''}{i === 0 ? ' · en la web ahora' : ''}</span>
                  <span className="texto-suave editor-resumen">{resumen(h)}</span>
                </span>
                {i > 0 && (
                  <button type="button" className="btn btn-borde btn-chico" disabled={ocupado}
                    onClick={() => { if (confirm('¿Cargar esta versión como borrador? Lo que no haya guardado se pierde.')) { cambiar((x) => ({ ...structuredClone(h), actualizado: x.actualizado, por: x.por })); setAviso({ tipo: 'ok', texto: 'Versión cargada como borrador. Revísela y use «Publicar cambios» para volver a ella.' }); } }}>
                    Restaurar
                  </button>
                )}
              </li>
            ))}
          </ol>
        )}
      </Bloque>}

    </div>
  );
}

/** Qué cambió en una versión, en pocas palabras. */
function resumen(h: Contenido): string {
  const partes: string[] = [];
  if (h.contacto && Object.values(h.contacto).some(Boolean)) partes.push('contacto');
  if (h.portada && Object.values(h.portada).some(Boolean)) partes.push('portada');
  const fotos = Object.values(h.servicios ?? {}).reduce((a, s) => a + (s.fotos?.length ?? 0), 0);
  const servicios = Object.values(h.servicios ?? {}).filter((s) => s.titulo || s.resumen || s.cta || s.visible === false).length;
  if (servicios) partes.push(`${servicios} servicio${servicios > 1 ? 's' : ''}`);
  if (fotos) partes.push(`${fotos} foto${fotos > 1 ? 's' : ''}`);
  if (h.pasos) partes.push('pasos');
  if (Object.values(h.preguntas ?? {}).some((q) => q.p || q.r)) partes.push('preguntas');
  if (h.mensaje?.cierre) partes.push('mensaje');
  return partes.length ? `Cambios en: ${partes.join(', ')}.` : 'Textos de fábrica.';
}

/** Lista de lo que falta para salir en vivo, como el «checklist de configuración» de los CMS. */
function Pendientes({ c, vista, irA }: { c: Contenido; vista: ReturnType<typeof combinar>; irA: (s: SeccionEditor) => void }) {
  const fotosReales = vista.servicios.reduce((a, s) => a + s.fotos.filter((f) => f.origen === 'obra').length, 0);
  const conCarrusel = vista.servicios.filter((s) => s.fotos.length > 1).length;
  const items: { ok: boolean; t: string; d?: string; ir: SeccionEditor }[] = [
    { ok: !!c.contacto?.whatsapp, t: 'Número de WhatsApp Business', d: c.contacto?.whatsapp ? undefined : 'Sin él, la web solo muestra el mensaje en pantalla.', ir: 'contacto' },
    { ok: !!c.contacto?.correo, t: 'Correo de contacto', ir: 'contacto' },
    { ok: !!c.contacto?.horario, t: 'Horario de atención', ir: 'contacto' },
    { ok: conCarrusel >= vista.servicios.length, t: 'Varias fotos en cada servicio', d: `${conCarrusel} de ${vista.servicios.length} servicios con carrusel.`, ir: 'servicios' },
    { ok: fotosReales > 0, t: 'Fotos reales de obras', d: fotosReales ? `${fotosReales} subidas.` : 'Generan más confianza que las de referencia.', ir: 'servicios' },
  ];
  const listos = items.filter((x) => x.ok).length;
  const pct = Math.round((listos / items.length) * 100);
  return (
    <section className="tarjeta-admin ancho editor-bloque pendientes" aria-labelledby="t-pendientes">
      <div className="pendientes-cab">
        <div className="anillo" style={{ '--p': pct } as CSSProperties} role="img" aria-label={`${listos} de ${items.length} listos`}><span>{listos}/{items.length}</span></div>
        <div>
          <h2 id="t-pendientes">Para tener la web completa</h2>
          <p className="texto-suave">{listos === items.length ? 'Todo listo.' : items.length - listos === 1 ? 'Falta 1. Tóquelo para completarlo.' : `Faltan ${items.length - listos}. Toque cada uno para completarlo.`}</p>
        </div>
      </div>
      <ul className="editor-pendientes">
        {items.map((x) => (
          <li key={x.t} className={x.ok ? 'hecho' : ''}>
            <span className="pend-ico" aria-hidden="true">{x.ok ? '✓' : ''}</span>
            <span className="pend-txt"><strong>{x.t}</strong>{x.ok ? <span className="sr-only"> (listo)</span> : <span className="sr-only"> (falta)</span>}{x.d && <span className="texto-suave">{x.d}</span>}</span>
            {!x.ok && <button type="button" className="btn btn-borde btn-chico" onClick={() => irA(x.ir)}>Completar</button>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Página propia del servicio: lo que se ve en /servicios/<id>/. Muestra lo de fábrica hasta que se edite. */
function PaginaServicio({ id, pagina, cambiar }: { id: string; pagina: PaginaEditable | undefined; cambiar: (f: (p: PaginaEditable) => void) => void }) {
  const d = detalleServicios[id];
  if (!d) return null;
  return (
    <section className="editor-pagina" aria-label="Página del servicio">
      <div className="editor-pagina-cab">
        <div>
          <p className="editor-sub">Página del servicio</p>
          <p className="texto-suave editor-nota">Lo que se ve al tocar «Ver tipos y especificaciones». Cada lista empieza con los textos de fábrica.</p>
        </div>
        <a className="btn btn-borde btn-chico" href={`/servicios/${id}/`} target="_blank" rel="noopener">Ver página ↗</a>
      </div>
      <Campo etiqueta="Texto de entrada" valor={pagina?.entrada ?? ''} ejemplo={d.entrada} max={LIMITES.texto} largo onCambio={(v) => cambiar((p) => { p.entrada = v; })} />
      <ListaPares titulo="Tipos" nombreItem="tipo" items={pagina?.tipos ?? d.tipos} max={MAX_LISTA.tipos} editado={!!pagina?.tipos}
        campos={[{ k: 'nombre', etiqueta: 'Nombre', max: LIMITES.corto }, { k: 'texto', etiqueta: 'Descripción', max: LIMITES.titulo * 2, largo: true }]}
        onCambio={(l) => cambiar((p) => { p.tipos = l; })} onRestablecer={() => cambiar((p) => { delete p.tipos; })} />
      <ListaPares titulo="Ficha técnica" nombreItem="dato" items={pagina?.especificaciones ?? d.especificaciones} max={MAX_LISTA.especificaciones} editado={!!pagina?.especificaciones}
        campos={[{ k: 'dato', etiqueta: 'Dato', max: LIMITES.corto }, { k: 'valor', etiqueta: 'Valor', max: LIMITES.titulo }]}
        onCambio={(l) => cambiar((p) => { p.especificaciones = l; })} onRestablecer={() => cambiar((p) => { delete p.especificaciones; })} />
      <div className="editor-fila">
        <ListaFrases titulo="Acabados y colores" items={pagina?.acabados ?? d.acabados} max={MAX_LISTA.acabados} editado={!!pagina?.acabados}
          onCambio={(l) => cambiar((p) => { p.acabados = l; })} onRestablecer={() => cambiar((p) => { delete p.acabados; })} />
        <ListaFrases titulo="Dónde se usa" items={pagina?.usos ?? d.usos} max={MAX_LISTA.usos} editado={!!pagina?.usos}
          onCambio={(l) => cambiar((p) => { p.usos = l; })} onRestablecer={() => cambiar((p) => { delete p.usos; })} />
      </div>
      <ListaPares titulo="Preguntas del servicio" nombreItem="pregunta" items={pagina?.preguntas ?? d.preguntas} max={MAX_LISTA.preguntas} editado={!!pagina?.preguntas}
        campos={[{ k: 'p', etiqueta: 'Pregunta', max: LIMITES.titulo }, { k: 'r', etiqueta: 'Respuesta', max: LIMITES.respuesta, largo: true }]}
        onCambio={(l) => cambiar((p) => { p.preguntas = l; })} onRestablecer={() => cambiar((p) => { delete p.preguntas; })} />
    </section>
  );
}

interface CampoPar<K extends string> { k: K; etiqueta: string; max: number; largo?: boolean }

function ListaPares<K extends string>({ titulo, nombreItem, items, campos, max, editado, onCambio, onRestablecer }: {
  titulo: string; nombreItem: string; items: Record<K, string>[]; campos: CampoPar<K>[]; max: number; editado: boolean;
  onCambio: (l: Record<K, string>[]) => void; onRestablecer: () => void;
}) {
  const poner = (i: number, k: K, v: string) => onCambio(items.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const mover = (i: number, d: number) => { const l = [...items]; [l[i], l[i + d]] = [l[i + d], l[i]]; onCambio(l); };
  return (
    <fieldset className="editor-lista">
      <legend>{titulo} <small>{items.length}/{max}</small></legend>
      {editado && <button type="button" className="btn btn-t btn-chico editor-restablecer" onClick={onRestablecer}>Volver a los de fábrica</button>}
      <ol>
        {items.map((x, i) => (
          <li key={i}>
            <div className="editor-lista-campos">
              {campos.map((c) => (
                <label key={c.k} className="editor-mini">
                  <span>{c.etiqueta}</span>
                  {c.largo
                    ? <textarea rows={2} value={x[c.k]} maxLength={c.max} onChange={(e) => poner(i, c.k, e.target.value)} />
                    : <input value={x[c.k]} maxLength={c.max} onChange={(e) => poner(i, c.k, e.target.value)} />}
                </label>
              ))}
            </div>
            <div className="editor-lista-acc">
              <button type="button" className="btn btn-t btn-chico" disabled={i === 0} aria-label={`Subir ${nombreItem} ${i + 1}`} onClick={() => mover(i, -1)}>↑</button>
              <button type="button" className="btn btn-t btn-chico" disabled={i === items.length - 1} aria-label={`Bajar ${nombreItem} ${i + 1}`} onClick={() => mover(i, 1)}>↓</button>
              <button type="button" className="btn btn-t btn-chico" aria-label={`Quitar ${nombreItem} ${i + 1}`} onClick={() => onCambio(items.filter((_, j) => j !== i))}>Quitar</button>
            </div>
          </li>
        ))}
      </ol>
      {items.length < max && (
        <button type="button" className="btn btn-borde btn-chico" onClick={() => onCambio([...items, Object.fromEntries(campos.map((c) => [c.k, ''])) as Record<K, string>])}>
          + Agregar {nombreItem}
        </button>
      )}
    </fieldset>
  );
}

function ListaFrases({ titulo, items, max, editado, onCambio, onRestablecer }: {
  titulo: string; items: string[]; max: number; editado: boolean; onCambio: (l: string[]) => void; onRestablecer: () => void;
}) {
  const [nuevo, setNuevo] = useState('');
  const agregar = () => { const t = nuevo.trim(); if (t && items.length < max) { onCambio([...items, t]); setNuevo(''); } };
  return (
    <fieldset className="editor-lista">
      <legend>{titulo} <small>{items.length}/{max}</small></legend>
      {editado && <button type="button" className="btn btn-t btn-chico editor-restablecer" onClick={onRestablecer}>Volver a los de fábrica</button>}
      <ul className="editor-chips">
        {items.map((x, i) => (
          <li key={`${x}-${i}`}>{x}<button type="button" aria-label={`Quitar ${x}`} onClick={() => onCambio(items.filter((_, j) => j !== i))}>×</button></li>
        ))}
      </ul>
      {items.length < max && (
        <div className="editor-agregar">
          <input value={nuevo} maxLength={60} placeholder="Escriba y presione Enter" aria-label={`Agregar a ${titulo}`}
            onChange={(e) => setNuevo(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); agregar(); } }} />
          <button type="button" className="btn btn-borde btn-chico" onClick={agregar}>Agregar</button>
        </div>
      )}
    </fieldset>
  );
}

function Bloque({ titulo, nota, children }: { titulo: string; nota?: string; children: ReactNode }) {
  return (
    <section className="tarjeta-admin ancho editor-bloque">
      <h2 className="sr-only">{titulo}</h2>
      {nota && <p className="texto-suave editor-nota">{nota}</p>}
      {children}
    </section>
  );
}

interface PropsCampo {
  etiqueta: string;
  valor: string;
  ejemplo: string;
  max: number;
  largo?: boolean;
  modo?: 'tel' | 'email';
  onCambio: (v: string) => void;
}

function Campo({ etiqueta, valor, ejemplo, max, largo, modo, onCambio }: PropsCampo) {
  return (
    <label className="campo editor-campo">
      <span className="editor-etiqueta">{etiqueta}<small>{valor.length}/{max}</small></span>
      {largo ? (
        <textarea rows={3} value={valor} placeholder={ejemplo} maxLength={max} onChange={(e) => onCambio(e.target.value)} />
      ) : (
        <input value={valor} placeholder={ejemplo} maxLength={max} type={modo === 'email' ? 'email' : 'text'} inputMode={modo === 'tel' ? 'numeric' : undefined}
          onChange={(e) => onCambio(e.target.value)} />
      )}
    </label>
  );
}
