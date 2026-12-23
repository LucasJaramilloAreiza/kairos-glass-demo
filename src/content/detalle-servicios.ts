/**
 * Página de cada servicio: tipos, especificaciones habituales, acabados y usos.
 * Son opciones de referencia del oficio (vidrio templado y aluminio en Colombia), no promesas:
 * se muestran como «habituales» y la especificación final se define en la visita a obra.
 * Por confirmar con Nicolás qué opciones ofrece Kairos Glass en cada servicio.
 */

export interface Tipo {
  nombre: string;
  texto: string;
  /** Clave del esquema lineal (src/components/EsquemaTipo.tsx). Sin clave, se deduce del nombre. */
  esquema?: string;
}
export interface Especificacion { dato: string; valor: string }
export interface PreguntaServicio { p: string; r: string }

export interface DetalleServicio {
  /** Título de la pestaña (≤ 60 caracteres con « · Kairos Glass»). */
  tituloSeo: string;
  /** Descripción para Google (≤ 160 caracteres). */
  descripcion: string;
  entrada: string;
  tipos: Tipo[];
  especificaciones: Especificacion[];
  acabados: string[];
  usos: string[];
  preguntas: PreguntaServicio[];
}

export const detalleServicios: Record<string, DetalleServicio> = {
  banos: {
    tituloSeo: 'Divisiones de baño en vidrio templado',
    descripcion: 'Divisiones de baño en vidrio templado a la medida en Bogotá y la Sabana: corredizas, batientes y fijas. Cotice por WhatsApp.',
    entrada: 'Cerramos la ducha con vidrio templado a la medida del espacio. Elija el tipo de apertura, el acabado del vidrio y el color de los herrajes.',
    tipos: [
      { nombre: 'Corrediza', texto: 'Una o dos hojas que se deslizan sobre un riel. Ahorra espacio en baños pequeños.', esquema: 'corrediza' },
      { nombre: 'Batiente', texto: 'Puerta que abre hacia afuera con bisagras de vidrio a pared o a panel fijo.', esquema: 'batiente' },
      { nombre: 'Panel fijo', texto: 'Un solo vidrio sin puerta, tipo walk-in. Limpio y sin rieles.', esquema: 'panel-fijo' },
      { nombre: 'En esquina', texto: 'Dos lados de vidrio para duchas en esquina, con puerta corrediza o batiente.', esquema: 'esquina' },
    ],
    especificaciones: [
      { dato: 'Vidrio', valor: 'Templado de seguridad' },
      { dato: 'Espesores habituales', valor: '8 mm y 10 mm (según tamaño y tipo de apertura)' },
      { dato: 'Herrajes', valor: 'Acero inoxidable o aluminio: bisagras, rieles, tiradores y sellos' },
      { dato: 'Sellado', valor: 'Empaques y silicona para evitar filtraciones' },
      { dato: 'Medidas', valor: 'A la medida, tomadas en obra antes de fabricar' },
    ],
    acabados: ['Transparente', 'Esmerilado o sandblasting', 'Bronce', 'Gris humo', 'Herrajes cromados', 'Herrajes negros mate', 'Herrajes dorados'],
    usos: ['Baños principales y sociales', 'Remodelaciones de apartamentos', 'Baños de hoteles y oficinas'],
    preguntas: [
      { p: '¿Qué espesor necesito?', r: 'Depende del ancho y de cómo abre la puerta. Para la mayoría de duchas se usa 8 mm; los paneles grandes o sin perfil suelen ir en 10 mm. Lo definimos al verificar en obra.' },
      { p: '¿Se puede instalar sobre el enchape?', r: 'Sí. Se perfora el enchape con broca especial y se sella. Antes revisamos que la pared y el piso estén a plomo.' },
      { p: '¿Cómo se limpia?', r: 'Con agua y jabón neutro o limpiavidrios, y un paño o haragán después de cada uso para evitar manchas de sarro.' },
    ],
  },
  ventaneria: {
    tituloSeo: 'Ventanería en aluminio a la medida',
    descripcion: 'Ventanas en aluminio a la medida en Bogotá y la Sabana: corredizas, proyectantes y fijas, con vidrio sencillo o doble. Cotice por WhatsApp.',
    entrada: 'Fabricamos ventanas nuevas y cambiamos las existentes por aluminio. Usted elige el sistema de apertura, el color del perfil y el tipo de vidrio.',
    tipos: [
      { nombre: 'Corrediza', texto: 'Hojas que se deslizan en horizontal. La más común en apartamentos.', esquema: 'corrediza-ventana' },
      { nombre: 'Proyectante', texto: 'Abre hacia afuera desde la parte de arriba. Ventila aunque llueva.', esquema: 'proyectante' },
      { nombre: 'Batiente', texto: 'Abre como una puerta, hacia adentro o hacia afuera.', esquema: 'ventana-batiente' },
      { nombre: 'Fija', texto: 'No abre. Para dar luz en vanos grandes o combinada con hojas móviles.', esquema: 'fija' },
    ],
    especificaciones: [
      { dato: 'Perfilería', valor: 'Aluminio en sistemas de línea comercial y de alta gama' },
      { dato: 'Vidrio', valor: 'Crudo, templado o laminado de seguridad' },
      { dato: 'Espesores habituales', valor: '4 a 6 mm en vidrio sencillo' },
      { dato: 'Aislamiento', valor: 'Opción de doble vidrio (cámara de aire) para ruido y frío' },
      { dato: 'Accesorios', valor: 'Cierres, felpas, empaques y anjeo opcional' },
    ],
    acabados: ['Aluminio natural', 'Blanco', 'Negro', 'Bronce', 'Imitación madera', 'Vidrio claro', 'Vidrio reflectivo', 'Vidrio esmerilado'],
    usos: ['Cambio de ventanas antiguas', 'Obra nueva y ampliaciones', 'Locales y oficinas', 'Cerramiento de balcones'],
    preguntas: [
      { p: '¿Pueden cambiar las ventanas sin romper la pared?', r: 'En la mayoría de los casos sí: se retira la ventana vieja y se instala la nueva en el mismo vano. Lo confirmamos al ver la obra.' },
      { p: '¿El doble vidrio reduce el ruido?', r: 'Ayuda a reducir el ruido y el frío frente a un vidrio sencillo. El resultado depende también del sellado y del sistema de perfil.' },
      { p: '¿Cuánto tarda la fabricación?', r: 'Depende de la cantidad y del sistema. Le damos la fecha en la cotización.' },
    ],
  },
  fachadas: {
    tituloSeo: 'Fachadas y divisiones de vidrio',
    descripcion: 'Fachadas de vidrio, frentes de local, puertas y divisiones de oficina en vidrio templado y aluminio en Bogotá y la Sabana.',
    entrada: 'Frentes de local, puertas de vidrio y divisiones de oficina que dejan pasar la luz. Combinamos vidrio templado o laminado con perfilería de aluminio.',
    tipos: [
      { nombre: 'Frente de local', texto: 'Vitrina y puerta de acceso en vidrio, con o sin perfil a la vista.', esquema: 'frente-local' },
      { nombre: 'Puerta de vidrio templado', texto: 'Puerta en vidrio con pivotes o bisagras de piso, tirador y cerradura.', esquema: 'puerta-pivote' },
      { nombre: 'División de oficina', texto: 'Separa espacios sin perder luz. Puede llevar vinilo para dar privacidad.', esquema: 'division-oficina' },
      { nombre: 'Fachada en vidrio', texto: 'Cerramiento de vidrio sobre estructura de aluminio para edificios y casas.', esquema: 'fachada' },
    ],
    especificaciones: [
      { dato: 'Vidrio', valor: 'Templado o laminado de seguridad' },
      { dato: 'Espesores habituales', valor: '10 mm en puertas; 8 a 10 mm en divisiones' },
      { dato: 'Perfilería', valor: 'Aluminio a la vista o perfil mínimo' },
      { dato: 'Herrajes', valor: 'Pivotes, bisagras de piso, tiradores y cerraduras' },
      { dato: 'Privacidad', valor: 'Vinilo esmerilado o con diseño, opcional' },
    ],
    acabados: ['Vidrio claro', 'Vidrio reflectivo', 'Vidrio esmerilado', 'Vinilo con logo', 'Perfil natural', 'Perfil negro', 'Perfil bronce'],
    usos: ['Locales comerciales', 'Oficinas y consultorios', 'Entradas de edificios', 'Casas y fincas'],
    preguntas: [
      { p: '¿Pueden poner el logo de la empresa?', r: 'Sí, con vinilo de corte o impreso sobre el vidrio. Se puede cambiar más adelante.' },
      { p: '¿La puerta de vidrio es segura?', r: 'Se fabrica en vidrio templado, que es varias veces más resistente que el vidrio común y, si se rompe, se fragmenta en trozos pequeños.' },
      { p: '¿Trabajan en locales con horario de atención?', r: 'Coordinamos la instalación con usted para afectar lo menos posible la atención.' },
    ],
  },
  espejos: {
    tituloSeo: 'Espejos a medida en Bogotá',
    descripcion: 'Espejos a la medida para baño, sala, gimnasio y habitación: biselados, con luz LED o con marco. Bogotá y la Sabana. Cotice por WhatsApp.',
    entrada: 'Cortamos espejos a la medida exacta del espacio. Elija la forma, el tipo de borde y si quiere luz o marco.',
    tipos: [
      { nombre: 'Espejo de baño', texto: 'Sobre el lavamanos, a la medida del mueble, con o sin luz.', esquema: 'espejo-bano' },
      { nombre: 'Pared completa', texto: 'Para gimnasios, salones de baile o para ampliar visualmente un espacio.', esquema: 'pared-espejo' },
      { nombre: 'Con luz LED', texto: 'Luz integrada detrás o alrededor del espejo.', esquema: 'espejo-led' },
      { nombre: 'Decorativo', texto: 'Formas redondas, ovaladas u orgánicas, con o sin marco.', esquema: 'espejo-redondo' },
    ],
    especificaciones: [
      { dato: 'Material', valor: 'Espejo de plata o aluminio' },
      { dato: 'Espesores habituales', valor: '3 a 6 mm (4 mm es lo más común)' },
      { dato: 'Bordes', valor: 'Pulido brillante o biselado' },
      { dato: 'Instalación', valor: 'Adhesivo especial para espejo, ganchos o marco' },
      { dato: 'Seguridad', valor: 'Lámina de seguridad posterior, opcional' },
    ],
    acabados: ['Canto pulido', 'Biselado', 'Luz LED cálida', 'Luz LED fría', 'Antiempañante', 'Marco en aluminio', 'Espejo bronce'],
    usos: ['Baños', 'Salas y comedores', 'Habitaciones y vestieres', 'Gimnasios y salones'],
    preguntas: [
      { p: '¿Hacen formas distintas al rectángulo?', r: 'Sí: redondos, ovalados y formas especiales a partir de una plantilla.' },
      { p: '¿Qué es el biselado?', r: 'Un corte en ángulo en el borde del espejo que le da un acabado decorativo, como un marco del mismo vidrio.' },
      { p: '¿El espejo con luz necesita electricista?', r: 'Necesita un punto eléctrico cerca. Si no existe, se lo indicamos en la visita.' },
    ],
  },
  pasamanos: {
    tituloSeo: 'Barandas y pasamanos en vidrio',
    descripcion: 'Barandas y pasamanos en vidrio templado o laminado para escaleras, balcones y terrazas en Bogotá y la Sabana. Cotice por WhatsApp.',
    entrada: 'Barandas de vidrio para escaleras, balcones y mezanines. Protegen sin tapar la vista y se adaptan a cada tramo.',
    tipos: [
      { nombre: 'Con botones o puntos', texto: 'El vidrio se sujeta con botones de acero a la losa o al lateral de la escalera.', esquema: 'baranda-botones' },
      { nombre: 'Con perfil en U', texto: 'El vidrio entra en un perfil continuo en el piso. Se ve limpio, sin postes.', esquema: 'baranda-perfil-u' },
      { nombre: 'Con postes', texto: 'Postes de acero o aluminio que sostienen el vidrio con pinzas.', esquema: 'baranda-postes' },
      { nombre: 'Con pasamanos', texto: 'Cualquiera de las anteriores con un pasamanos superior en acero o madera.', esquema: 'baranda-pasamanos' },
    ],
    especificaciones: [
      { dato: 'Vidrio', valor: 'Templado y laminado de seguridad' },
      { dato: 'Configuraciones habituales', valor: 'Laminado 8+8 mm o 10+10 mm, según la altura y el uso' },
      { dato: 'Sujeción', valor: 'Botones, perfil en U, postes o pinzas' },
      { dato: 'Pasamanos', valor: 'Acero inoxidable, aluminio o madera, opcional' },
      { dato: 'Altura', valor: 'Según el uso y la norma aplicable; se define en obra' },
    ],
    acabados: ['Vidrio claro', 'Vidrio esmerilado', 'Acero inoxidable satinado', 'Acero brillante', 'Negro mate', 'Pasamanos en madera'],
    usos: ['Escaleras', 'Balcones', 'Terrazas', 'Mezanines y dobles alturas'],
    preguntas: [
      { p: '¿Por qué vidrio laminado?', r: 'El laminado tiene una lámina interna que mantiene el vidrio en su sitio si se rompe. Por eso se recomienda en barandas.' },
      { p: '¿Se puede instalar en una escalera existente?', r: 'Sí. Revisamos el material de los escalones o de la losa para elegir la sujeción adecuada.' },
      { p: '¿Necesita mantenimiento?', r: 'Limpieza del vidrio y revisión periódica de los anclajes.' },
    ],
  },
  techos: {
    tituloSeo: 'Techos y cubiertas en vidrio',
    descripcion: 'Techos y cubiertas en vidrio para patios, terrazas, pérgolas y accesos en Bogotá y la Sabana. Cotice por WhatsApp.',
    entrada: 'Cubrimos patios, terrazas y accesos para usarlos llueva o haga sol, sin perder la luz natural.',
    tipos: [
      { nombre: 'Cubierta de patio', texto: 'Techo de vidrio sobre estructura para patios interiores y zonas de ropas.', esquema: 'cubierta-patio' },
      { nombre: 'Terraza o pérgola', texto: 'Vidrio sobre pérgola de aluminio o madera para terrazas.', esquema: 'pergola' },
      { nombre: 'Marquesina', texto: 'Alero de vidrio sobre puertas y accesos.', esquema: 'marquesina' },
      { nombre: 'Claraboya', texto: 'Vidrio en una abertura del techo para entrar luz.', esquema: 'claraboya' },
    ],
    especificaciones: [
      { dato: 'Vidrio', valor: 'Laminado o templado laminado de seguridad' },
      { dato: 'Estructura', valor: 'Aluminio o acero, nueva o existente' },
      { dato: 'Pendiente', valor: 'Con caída para que el agua corra hacia el desagüe' },
      { dato: 'Sellado', valor: 'Silicona estructural y empaques contra filtraciones' },
      { dato: 'Control solar', valor: 'Vidrio reflectivo o con película, opcional' },
    ],
    acabados: ['Vidrio claro', 'Vidrio reflectivo', 'Película de control solar', 'Estructura natural', 'Estructura negra', 'Estructura blanca'],
    usos: ['Patios interiores', 'Terrazas', 'Zonas de ropas', 'Entradas y parqueaderos'],
    preguntas: [
      { p: '¿Se puede poner sobre una estructura que ya tengo?', r: 'Sí, si la estructura soporta el peso del vidrio. La revisamos en la visita.' },
      { p: '¿No se calienta mucho?', r: 'Hay vidrios reflectivos y películas de control solar que reducen el calor. Le mostramos las opciones.' },
      { p: '¿Por qué laminado y no solo templado?', r: 'En techos se usa vidrio laminado porque, si se rompe, la lámina interna evita que los trozos caigan.' },
    ],
  },
};
