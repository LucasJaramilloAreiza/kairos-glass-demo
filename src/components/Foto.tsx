import { src, srcset, type Foto as TFoto } from '../content/sitio';

interface Props {
  foto: TFoto;
  sizes: string;
  /** La del hero: carga inmediata y prioridad alta (es el LCP). */
  principal?: boolean;
  className?: string;
}

/**
 * Imagen con srcset y dimensiones fijas (CLS 0). Las referencias de IA llevan un sello mínimo,
 * discreto y del estilo de la página; las del banco de imágenes, «Ref.». El texto completo queda en el título.
 */
export default function Foto({ foto, sizes, principal = false, className = '' }: Props) {
  const [w, h] = foto.proporcion;
  const ancho = foto.anchos[foto.anchos.length - 1];
  return (
    <figure className={`foto-caja ${className}`} style={{ aspectRatio: `${w} / ${h}` }}>
      <img
        src={src(foto)}
        srcSet={srcset(foto)}
        sizes={sizes}
        alt={foto.alt}
        width={ancho}
        height={Math.round((ancho * h) / w)}
        loading={principal ? 'eager' : 'lazy'}
        decoding={principal ? 'sync' : 'async'}
        {...(principal ? { fetchPriority: 'high' as const } : {})}
      />
      {foto.origen === 'referencia_ia' && (
        <span className="sello-ia" title="Imagen de referencia generada con IA. No es una obra de Kairos Glass.">
          Ref. IA
        </span>
      )}
      {foto.origen === 'banco' && (
        <span className="sello-ia" title="Imagen de referencia de un banco de imágenes. No es una obra de Kairos Glass.">
          Ref.
        </span>
      )}
    </figure>
  );
}
