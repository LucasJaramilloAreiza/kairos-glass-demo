import { useEffect, useState, type ReactElement } from 'react';
import { aplicarTema, preferencia, type Preferencia } from '../lib/tema';
import { registrar } from '../lib/medicion';

const OPCIONES: { v: Preferencia; t: string; icono: ReactElement }[] = [
  { v: 'claro', t: 'Tema claro', icono: <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="3.6" /><path d="M10 1.8v2.4M10 15.8v2.4M1.8 10h2.4M15.8 10h2.4M4.2 4.2l1.7 1.7M14.1 14.1l1.7 1.7M4.2 15.8l1.7-1.7M14.1 5.9l1.7-1.7" /></svg> },
  { v: 'sistema', t: 'Tema del sistema', icono: <svg viewBox="0 0 20 20" aria-hidden="true"><rect x="2.5" y="3.5" width="15" height="10" rx="1.6" /><path d="M7 17h6M10 13.5V17" /></svg> },
  { v: 'oscuro', t: 'Tema oscuro', icono: <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M15.8 12.6A6.6 6.6 0 0 1 7.4 4.2a6.6 6.6 0 1 0 8.4 8.4Z" /></svg> },
];

/** Selector segmentado de tres posiciones: claro · sistema · oscuro. */
export default function SelectorTema() {
  const [pref, setPref] = useState<Preferencia>('sistema');
  useEffect(() => { setPref(preferencia()); }, []);

  const elegir = (v: Preferencia) => {
    setPref(v);
    aplicarTema(v, true);
    registrar('tema', { valor: v });
  };

  return (
    <div className="selector-tema" role="radiogroup" aria-label="Tema de color">
      {OPCIONES.map((o) => (
        <button
          key={o.v}
          type="button"
          role="radio"
          aria-checked={pref === o.v}
          aria-label={o.t}
          title={o.t}
          onClick={() => elegir(o.v)}
        >
          {o.icono}
        </button>
      ))}
    </div>
  );
}
