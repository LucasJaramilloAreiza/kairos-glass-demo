/** Tipos del agente de WhatsApp. No dependen de Meta: el simulador y el número de prueba usan los mismos. */

/** Lo que llega del cliente. */
export type Entrada =
  | { tipo: 'texto'; texto: string }
  | { tipo: 'boton'; id: string; texto: string }
  | { tipo: 'ubicacion'; lat: number; lng: number; nombre?: string; direccion?: string }
  | { tipo: 'foto'; id: string; texto?: string }
  /** Audio, sticker, documento… el agente todavía no los lee. */
  | { tipo: 'otro' };

/** Lo que responde el agente, dentro de los límites de WhatsApp (3 botones de 20 letras, lista de 10). */
export type Salida =
  | { tipo: 'texto'; texto: string }
  | { tipo: 'botones'; texto: string; botones: { id: string; titulo: string }[] }
  | { tipo: 'lista'; texto: string; boton: string; opciones: { id: string; titulo: string; descripcion?: string }[] }
  | { tipo: 'pedir_ubicacion'; texto: string };

export type Etapa = 'servicio' | 'otro_servicio' | 'ubicacion' | 'municipio' | 'detalle' | 'confirmar' | 'corregir' | 'entregado' | 'humano';

export type Intencion =
  | 'cotizar' | 'precio' | 'tiempos' | 'garantia' | 'pago' | 'empresa' | 'cobertura' | 'templado' | 'sin_dato'
  | 'humano' | 'urgencia' | 'borrar' | 'identidad' | 'corregir' | 'si' | 'no' | 'saludo' | 'gracias' | 'ninguna';

/** Lo que se entendió de un texto libre. Lo llenan las reglas o Claude; las respuestas nunca salen de aquí. */
export interface Lectura {
  servicios: string[];
  /** id de una de las zonas de cobertura. */
  zona?: string;
  /** Municipio fuera de la cobertura. */
  zonaOtra?: string;
  /** Barrio, dirección o punto de referencia. */
  lugar?: string;
  /** En centímetros. */
  ancho?: number;
  alto?: number;
  nombre?: string;
  intencion: Intencion;
}

export interface Ficha {
  nombre?: string;
  servicio?: string;
  servicioOtro?: string;
  /** Otros servicios que mencionó en la misma conversación. */
  tambien: string[];
  zona?: string;
  zonaOtra?: string;
  lugar?: string;
  punto?: { lat: number; lng: number };
  ancho?: number;
  alto?: number;
  /** Identificadores de las fotos en WhatsApp. El agente no analiza la imagen. */
  fotos: string[];
  /** Lo que el cliente escribió, para que el asesor lo lea en sus palabras. */
  notas: string[];
}

export interface Estado {
  v: 1;
  etapa: Etapa;
  ficha: Ficha;
  /** Ya se le preguntó por medidas y foto (son opcionales). */
  detalleListo: boolean;
  /** Ya se le pidió la ubicación exacta (basta con el municipio). */
  lugarListo: boolean;
  intentos: number;
  vecesPrecio: number;
  /** Después de pasar a una persona, el agente avisa una vez y se calla. */
  avisado: boolean;
  motivo?: 'pedido' | 'urgencia';
  /** Fecha en que confirmó el resumen y autorizó el uso de sus datos. */
  autorizado?: string;
}

/** Qué debe pasar además de responder: avisarle a una persona del equipo. */
export type Aviso = 'solicitud' | 'actualizacion' | 'persona' | 'urgencia';

export interface Respuesta { estado: Estado | null; salidas: Salida[]; aviso?: Aviso }
