import { useEffect, useRef, useState } from 'react';
import { esDemo } from '../content/sitio';
import { registrar } from '../lib/medicion';

interface Detalle { texto: string; url: string; bloqueado?: boolean }

/**
 * En la demo (sin número real) muestra el mensaje en pantalla en lugar de abrir un número ficticio.
 * En producción aparece solo si el navegador bloquea la ventana de WhatsApp.
 */
export default function DialogoMensaje() {
  const ref = useRef<HTMLDialogElement>(null);
  const [d, setD] = useState<Detalle | null>(null);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    const abrir = (e: Event) => {
      setD((e as CustomEvent<Detalle>).detail);
      setCopiado(false);
      ref.current?.showModal();
    };
    addEventListener('kg-mensaje', abrir);
    return () => removeEventListener('kg-mensaje', abrir);
  }, []);

  const copiar = async () => {
    if (!d) return;
    try { await navigator.clipboard.writeText(d.texto); setCopiado(true); registrar('copiar_mensaje', { placement: 'dialogo' }); } catch { /* nada */ }
  };

  return (
    <dialog ref={ref} className="dialogo" aria-labelledby="dialogo-t" onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}>
      <div className="dialogo-caja">
        <div className="dialogo-cab">
          <p className="eti">{esDemo() ? 'Vista previa · demo' : 'WhatsApp'}</p>
          <button type="button" className="cerrar" aria-label="Cerrar" onClick={() => ref.current?.close()}>
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5 5 15" /></svg>
          </button>
        </div>
        <h2 id="dialogo-t">{d?.bloqueado ? 'Su navegador bloqueó WhatsApp' : 'Así llegaría su mensaje'}</h2>
        <div className="chat">
          <p className="chat-burbuja">{d?.texto}</p>
        </div>
        <p className="texto-suave nota">
          {esDemo()
            ? 'En la web publicada, este botón abre WhatsApp con el mensaje listo. Allí puede compartir la ubicación de la obra antes de enviarlo.'
            : 'Copie el mensaje o abra WhatsApp con el enlace.'}
        </p>
        <div className="acciones">
          <button type="button" className="btn btn-p" onClick={copiar}>{copiado ? 'Mensaje copiado' : 'Copiar mensaje'}</button>
          {!esDemo() && d && <a className="btn btn-s" href={d.url} target="_blank" rel="noopener">Abrir WhatsApp</a>}
          <button type="button" className="btn btn-t" onClick={() => ref.current?.close()}>Cerrar</button>
        </div>
      </div>
    </dialog>
  );
}
