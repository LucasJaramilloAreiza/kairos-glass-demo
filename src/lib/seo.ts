import { sitio } from '../content/sitio';

/** Imagen para compartir (WhatsApp, Facebook, LinkedIn). La genera scripts/og-image.mjs. */
const origen = (typeof __URL_PUBLICA__ === 'string' && __URL_PUBLICA__) || sitio.url;

export const imagenCompartir = {
  url: `${origen}/og/kairos-glass-1200x630.jpg`,
  ancho: 1200,
  alto: 630,
  alt: 'Kairos Glass: vidrio templado y aluminio a medida en Bogotá y la Sabana.',
};

const definido = (v: string) => !v.startsWith('POR-DEFINIR');

/**
 * JSON-LD LocalBusiness con un areaServed por municipio. Solo incluye datos confirmados:
 * los marcadores POR-DEFINIR se omiten para no publicar datos falsos a Google.
 */
export function datosEstructurados() {
  const { contacto, titular } = sitio;
  const negocio: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'HomeAndConstructionBusiness',
    '@id': `${sitio.url}/#negocio`,
    name: sitio.nombre,
    description: `${sitio.eslogan}. Cotización por WhatsApp con fotos y medidas; verificación en obra tras la aprobación.`,
    url: `${sitio.url}/`,
    image: imagenCompartir.url,
    logo: `${sitio.url}/favicon.svg`,
    areaServed: sitio.zonas.map((z) => ({ '@type': 'City', name: z.nombre, containedInPlace: { '@type': 'AdministrativeArea', name: z.id === 'bogota' ? 'Bogotá, D. C.' : 'Cundinamarca' } })),
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Servicios en vidrio templado y aluminio',
      itemListElement: sitio.servicios.map((s) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.titulo, description: s.resumen } })),
    },
  };
  if (definido(contacto.whatsapp)) negocio.telephone = `+${contacto.whatsapp.replace(/\D/g, '')}`;
  if (definido(contacto.correo)) negocio.email = contacto.correo;
  if (definido(titular.razonSocial)) negocio.legalName = titular.razonSocial;
  if (definido(titular.nit)) negocio.taxID = titular.nit;
  if (definido(titular.direccion)) negocio.address = { '@type': 'PostalAddress', streetAddress: titular.direccion, addressCountry: 'CO' };
  else negocio.address = { '@type': 'PostalAddress', addressLocality: 'Bogotá', addressRegion: 'Bogotá, D. C.', addressCountry: 'CO' };

  const web = { '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${sitio.url}/#web`, name: sitio.nombre, url: `${sitio.url}/`, inLanguage: 'es-CO', publisher: { '@id': `${sitio.url}/#negocio` } };
  return [negocio, web];
}
