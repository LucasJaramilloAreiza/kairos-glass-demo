/**
 * Tema claro / oscuro. «sistema» sigue a prefers-color-scheme y cambia en vivo si el visitante
 * cambia el tema del dispositivo. La elección manual se recuerda en localStorage.
 * El script en línea de index.html aplica el tema antes de pintar (sin parpadeo).
 */
export type Preferencia = 'sistema' | 'claro' | 'oscuro';
const CLAVE = 'kg-tema';

export function preferencia(): Preferencia {
  try {
    const v = localStorage.getItem(CLAVE);
    return v === 'claro' || v === 'oscuro' ? v : 'sistema';
  } catch { return 'sistema'; }
}

export function resolver(p: Preferencia): 'claro' | 'oscuro' {
  if (p !== 'sistema') return p;
  return matchMedia('(prefers-color-scheme: light)').matches ? 'claro' : 'oscuro';
}

export function aplicarTema(p: Preferencia, guardar = false) {
  const raiz = document.documentElement;
  const t = resolver(p);
  raiz.dataset.tema = t;
  raiz.dataset.temaPref = p;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'claro' ? '#f2f6fb' : '#08111d');
  if (guardar) {
    try { p === 'sistema' ? localStorage.removeItem(CLAVE) : localStorage.setItem(CLAVE, p); } catch { /* nada */ }
  }
  window.dispatchEvent(new CustomEvent('kg-tema', { detail: t }));
}

/** Si la preferencia es «sistema», sigue los cambios del dispositivo. */
export function seguirSistema(): () => void {
  const mq = matchMedia('(prefers-color-scheme: light)');
  const h = () => { if (preferencia() === 'sistema') aplicarTema('sistema'); };
  mq.addEventListener('change', h);
  return () => mq.removeEventListener('change', h);
}
