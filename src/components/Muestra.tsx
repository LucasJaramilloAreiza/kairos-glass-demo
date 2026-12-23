/**
 * Muestra de acabado: un círculo con el tono del material y su nombre.
 * Se deduce por palabras clave para que funcione también con acabados escritos desde el panel.
 * Si no reconoce el material, muestra un círculo neutro. Los tonos están en src/styles/servicio.css.
 */
const sinTildes = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const REGLAS: [RegExp, string][] = [
  [/led.*calid|calid.*led/, 'led-calida'],
  [/led.*fri|fri.*led|\bled\b/, 'led-fria'],
  [/antiempa/, 'antiempanante'],
  [/madera/, 'madera'],
  [/bronce|cobre/, 'bronce'],
  [/dorad|oro\b|laton/, 'dorado'],
  [/negr/, 'negro'],
  [/humo|gris|ahumad/, 'humo'],
  [/reflectiv|control solar|pelicula|espejad/, 'reflectivo'],
  [/esmerilad|sandblast|opal|vinilo|mate\b/, 'esmerilado'],
  [/cromad|brillante/, 'cromado'],
  [/acero|inoxidable|satinad/, 'acero'],
  [/blanc/, 'blanco'],
  [/bisel/, 'biselado'],
  [/canto|pulido/, 'canto'],
  [/marco/, 'marco'],
  [/natural|aluminio/, 'aluminio'],
  [/espejo/, 'espejo'],
  [/transparente|claro|incoloro|vidrio|cristal/, 'claro'],
];

export function tonoAcabado(texto: string): string {
  const t = sinTildes(texto);
  return REGLAS.find(([r]) => r.test(t))?.[1] ?? 'neutro';
}

export default function Muestra({ texto }: { texto: string }) {
  return (
    <li className="muestra">
      <span className={`muestra-tono m-${tonoAcabado(texto)}`} aria-hidden="true" />
      <span>{texto}</span>
    </li>
  );
}
