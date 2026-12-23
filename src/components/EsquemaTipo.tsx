import type { ReactNode } from 'react';
import { detalleServicios } from '../content/detalle-servicios';

/**
 * Esquemas lineales de cada tipo (alzado, planta o corte), dibujados a mano en SVG.
 * Trazo fino sin relleno, como un plano de taller. Son decorativos (aria-hidden): el nombre y el
 * texto del tipo van al lado. viewBox fijo de 120 × 80 (3:2), así la caja nunca cambia de tamaño.
 *
 * Clases: `s` = línea secundaria (muro, piso), `d` = discontinua (giro, recorrido), `l` = luz
 * (reflejo en color de acento).
 */
const E: Record<string, ReactNode> = {
  /* Baños */
  corrediza: (
    <>
      <path className="s" d="M8 70H112M22 8V70M98 8V70" />
      <path d="M24 12H96" />
      <rect x="26" y="14" width="36" height="56" />
      <rect x="56" y="16" width="38" height="54" />
      <path d="M86 36V48" />
      <path className="l" d="M32 30 42 20M32 40 50 22M62 34 72 24" />
      <path className="d" d="M66 58H86M82 54l4 4-4 4" />
    </>
  ),
  batiente: (
    <>
      <path className="s" d="M8 56H40M86 56H112M8 54H40M86 54H112" />
      <path d="M40 56 63 18" />
      <path d="M42.6 56.6 65.6 18.6" />
      <circle cx="41" cy="56" r="2" />
      <path className="d" d="M40 55H86M86 55A46 46 0 0 0 64 15" />
      <path className="l" d="M50 40 56 30" />
    </>
  ),
  'panel-fijo': (
    <>
      <path className="s" d="M8 70H112M30 8V70" />
      <rect x="32" y="10" width="40" height="60" />
      <path d="M30 18H36M30 60H36" />
      <path className="l" d="M40 34 56 18M42 46 64 24M50 58 66 42" />
      <path className="d" d="M82 40H104M100 36l4 4-4 4" />
    </>
  ),
  esquina: (
    <>
      <path className="s" d="M12 8H108M12 8V72M12 10H108M14 8V72" />
      <path d="M88 10V52H14" />
      <path d="M90.5 10V54.5H14" />
      <circle className="s" cx="38" cy="30" r="3" />
      <path d="M46 54 57 73" />
      <path className="d" d="M68 54A22 22 0 0 1 57 73" />
      <path className="l" d="M88 22 88 34" />
    </>
  ),

  /* Ventanería */
  'corrediza-ventana': (
    <>
      <rect x="14" y="12" width="92" height="56" />
      <rect x="18" y="16" width="44" height="48" />
      <rect x="58" y="18" width="44" height="44" />
      <path className="l" d="M26 36 38 24M26 48 46 28M70 40 82 28" />
      <path className="d" d="M68 52H92M88 48l4 4-4 4" />
    </>
  ),
  proyectante: (
    <>
      <rect x="14" y="10" width="62" height="60" />
      <rect x="18" y="14" width="54" height="52" />
      <path className="d" d="M18 66 45 14 72 66" />
      <path className="s" d="M98 6V74M96 6V74" />
      <path d="M98 12 110 50" />
      <path className="d" d="M98 50A38 38 0 0 0 110 50" />
    </>
  ),
  'ventana-batiente': (
    <>
      <rect x="22" y="10" width="76" height="60" />
      <path d="M60 10V70" />
      <rect x="26" y="14" width="30" height="52" />
      <rect x="64" y="14" width="30" height="52" />
      <path className="d" d="M56 14 26 40 56 66M64 14 94 40 64 66" />
    </>
  ),
  fija: (
    <>
      <rect x="18" y="12" width="84" height="56" />
      <rect x="22" y="16" width="76" height="48" />
      <path className="l" d="M32 44 52 24M34 56 66 24M64 56 84 36" />
    </>
  ),

  /* Fachadas */
  'frente-local': (
    <>
      <path className="s" d="M6 70H114" />
      <rect x="10" y="10" width="100" height="60" />
      <path d="M10 24H110M42 24V70M78 24V70" />
      <path d="M56 40V54M64 40V54" />
      <path className="l" d="M16 52 32 36M18 64 38 44M84 52 100 36M86 64 104 46" />
    </>
  ),
  'puerta-pivote': (
    <>
      <path className="s" d="M6 70H114M6 10H114" />
      <path className="d" d="M48 6V74" />
      <rect x="44" y="10" width="34" height="60" />
      <circle cx="48" cy="12" r="2" />
      <circle cx="48" cy="68" r="2" />
      <path d="M70 30V50" />
      <path className="l" d="M52 34 64 22M52 48 70 30" />
    </>
  ),
  'division-oficina': (
    <>
      <path className="s" d="M6 10H114M6 70H114" />
      <rect x="10" y="12" width="32" height="56" />
      <rect x="44" y="12" width="32" height="56" />
      <rect x="78" y="12" width="32" height="56" />
      <path className="d" d="M10 36H110M10 44H110" />
      <path d="M72 30V50" />
      <path className="l" d="M16 30 28 18M84 30 96 18" />
    </>
  ),
  fachada: (
    <>
      <path className="s" d="M6 74H114" />
      <rect x="20" y="6" width="80" height="68" />
      <path d="M40 6V74M60 6V74M80 6V74M20 28H100M20 50H100" />
      <path className="l" d="M26 66 56 12M48 70 74 24" />
    </>
  ),

  /* Espejos */
  'espejo-bano': (
    <>
      <rect x="34" y="8" width="52" height="36" rx="2" />
      <path d="M26 52H94V60H26Z" />
      <path d="M60 52V46H67" />
      <path className="s" d="M30 60V72M90 60V72" />
      <path className="l" d="M42 32 54 20M46 40 66 20" />
    </>
  ),
  'pared-espejo': (
    <>
      <path className="s" d="M6 72H114M6 46H114" />
      <rect x="10" y="8" width="100" height="62" />
      <path d="M35 8V70M60 8V70M85 8V70" />
      <path className="l" d="M14 36 28 22M40 40 54 26M66 34 78 22M90 40 104 26" />
    </>
  ),
  'espejo-led': (
    <>
      <rect x="34" y="10" width="52" height="58" rx="6" />
      <rect className="l d" x="39" y="15" width="42" height="48" rx="3" />
      <path className="l" d="M60 3V6M60 72V75M27 39H30M90 39H93M31 14l2 2M89 14l-2 2M31 64l2-2M89 64l-2-2" />
    </>
  ),
  'espejo-redondo': (
    <>
      <path className="s" d="M60 2V10" />
      <circle cx="60" cy="40" r="28" />
      <circle className="s" cx="60" cy="40" r="24" />
      <path className="l" d="M46 36 56 26M46 48 68 26" />
    </>
  ),

  /* Barandas */
  'baranda-botones': (
    <>
      <path d="M6 58H114M6 68H114" />
      <rect x="10" y="16" width="48" height="50" />
      <rect x="62" y="16" width="48" height="50" />
      <circle cx="20" cy="62" r="2" /><circle cx="48" cy="62" r="2" />
      <circle cx="72" cy="62" r="2" /><circle cx="100" cy="62" r="2" />
      <path className="l" d="M18 40 32 26M70 40 84 26" />
    </>
  ),
  'baranda-perfil-u': (
    <>
      <path className="s" d="M6 66H114" />
      <path d="M8 66V56H112V66" />
      <rect x="10" y="16" width="49" height="40" />
      <rect x="61" y="16" width="49" height="40" />
      <path className="l" d="M18 40 32 26M70 40 84 26" />
    </>
  ),
  'baranda-postes': (
    <>
      <path className="s" d="M6 66H114" />
      <path d="M12 14V66M15 14V66M58.5 14V66M61.5 14V66M105 14V66M108 14V66" />
      <rect x="20" y="20" width="34" height="38" />
      <rect x="66" y="20" width="34" height="38" />
      <path d="M15 26H20M15 52H20M54 26H58.5M54 52H58.5M61.5 26H66M61.5 52H66M100 26H105M100 52H105" />
      <path className="l" d="M26 42 38 30M72 42 84 30" />
    </>
  ),
  'baranda-pasamanos': (
    <>
      <path className="s" d="M6 66H114" />
      <path d="M6 10H114M6 15H114" />
      <path d="M8 66V58H112V66" />
      <rect x="10" y="19" width="49" height="39" />
      <rect x="61" y="19" width="49" height="39" />
      <path className="l" d="M18 42 32 28M70 42 84 28" />
    </>
  ),

  /* Techos */
  'cubierta-patio': (
    <>
      <path className="s" d="M6 74H114M16 22V74M104 32V74" />
      <path d="M10 18 110 28M10 22 110 32" />
      <path d="M30 20V24M60 23V27M90 26V30" />
      <path className="d" d="M108 34V46M105 42l3 4 3-4" />
      <path className="l" d="M40 36 34 52M62 38 56 54" />
    </>
  ),
  pergola: (
    <>
      <path className="s" d="M6 74H114" />
      <path d="M20 32V74M24 32V74M96 32V74M100 32V74M12 32H108" />
      <rect x="22" y="24" width="6" height="6" /><rect x="40" y="24" width="6" height="6" />
      <rect x="58" y="24" width="6" height="6" /><rect x="76" y="24" width="6" height="6" />
      <rect x="94" y="24" width="6" height="6" />
      <path d="M10 18H110M10 22H110" />
      <path className="l" d="M40 40 34 56M66 40 60 56" />
    </>
  ),
  marquesina: (
    <>
      <path className="s" d="M28 6V74M31 6V74M6 74H114" />
      <path d="M31 34 100 28M31 38 100 32" />
      <path className="s" d="M31 12 92 29" />
      <circle cx="92" cy="29" r="1.5" />
      <path className="s" d="M31 44V74M58 44V74" />
      <path className="l" d="M70 40 64 56M86 38 80 54" />
    </>
  ),
  claraboya: (
    <>
      <path d="M6 40H42M6 44H42M78 40H114M78 44H114" />
      <path d="M40 40 60 24 80 40" />
      <path d="M44 40 60 27 76 40" />
      <path className="l d" d="M52 48 44 72M60 48V74M68 48 76 72" />
    </>
  ),

  generico: (
    <>
      <path className="s" d="M8 72H112" />
      <rect x="36" y="10" width="48" height="60" />
      <path className="l" d="M44 34 60 18M46 48 70 24M56 60 76 40" />
    </>
  ),
};

const sinTildes = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Deduce el esquema del nombre, para tipos escritos desde el panel. */
export function deducirEsquema(nombre: string, servicio?: string): string {
  const n = sinTildes(nombre);
  // Primero, el mismo tipo de fábrica en este servicio (el panel guarda solo nombre y texto).
  const fabrica = servicio ? detalleServicios[servicio]?.tipos.find((t) => sinTildes(t.nombre) === n)?.esquema : undefined;
  if (fabrica) return fabrica;
  const ventana = servicio === 'ventaneria';
  const reglas: [RegExp, string][] = [
    [/claraboya|tragaluz/, 'claraboya'],
    [/marquesina|alero/, 'marquesina'],
    [/pergola|terraza/, 'pergola'],
    [/cubierta|techo|patio/, 'cubierta-patio'],
    [/boton|punto/, 'baranda-botones'],
    [/perfil en u|\bu\b/, 'baranda-perfil-u'],
    [/poste|pinza/, 'baranda-postes'],
    [/pasamanos|baranda/, 'baranda-pasamanos'],
    [/led|luz/, 'espejo-led'],
    [/redond|ovalad|decorativ/, 'espejo-redondo'],
    [/pared|gimnasio/, 'pared-espejo'],
    [/espejo/, 'espejo-bano'],
    [/local|vitrina/, 'frente-local'],
    [/fachada/, 'fachada'],
    [/division|oficina/, 'division-oficina'],
    [/pivote|puerta/, 'puerta-pivote'],
    [/proyectante/, 'proyectante'],
    [/esquina/, 'esquina'],
    [/corrediz/, ventana ? 'corrediza-ventana' : 'corrediza'],
    [/batiente/, ventana ? 'ventana-batiente' : 'batiente'],
    [/fij/, ventana ? 'fija' : 'panel-fijo'],
  ];
  return reglas.find(([r]) => r.test(n))?.[1] ?? 'generico';
}

export default function EsquemaTipo({ clave }: { clave?: string }) {
  const dibujo = (clave && E[clave]) || E.generico;
  return (
    <svg className="esquema" viewBox="0 0 120 80" aria-hidden="true" focusable="false" fill="none" stroke="currentColor"
      strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {dibujo}
    </svg>
  );
}
