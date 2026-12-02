export interface EncuestaExperiencia {
  id: string;
  calificacionId?: string | null;
  asesorId?: string | null;
  motivosCompra: string[];
  faltoProducto: boolean;
  productoFaltante?: string | null;
  nps?: number | null;
  sugerencia?: string | null;
  deviceId?: string | null;
  createdAt: string;
}

export interface SubmitEncuestaDTO {
  calificacionId?: string | null;
  asesorId?: string | null;
  motivosCompra: string[];
  faltoProducto: boolean;
  productoFaltante?: string | null;
  nps?: number | null;
  sugerencia?: string | null;
  deviceId?: string | null;
}

/**
 * Opciones unificadas (fusionando preguntas 2 y 3 de la encuesta de Gerencia)
 */
export const MOTIVOS_COMPRA_OPCIONES: string[] = [
  'Atención y asesoría',
  'Precios / condiciones',
  'Disponibilidad y variedad',
  'Calidad de productos',
  'Rapidez en la atención',
  'Cercanía / ubicación',
  'Recomendación',
];

export class EncuestaDomainRules {
  static readonly MIN_NPS = 1;
  static readonly MAX_NPS = 10;
  static readonly MAX_PRODUCTO_LENGTH = 250;
  static readonly MAX_SUGERENCIA_LENGTH = 500;
  static readonly SURVEY_COOLDOWN_DAYS = 15;

  static isValidNps(value: number | null | undefined): boolean {
    if (value === null || value === undefined) return true;
    return Number.isInteger(value) && value >= this.MIN_NPS && value <= this.MAX_NPS;
  }

  static sanitizeMotivos(motivos?: string[]): string[] {
    if (!Array.isArray(motivos)) return [];
    const unique = new Set<string>();
    for (const item of motivos) {
      const clean = String(item || '').trim().slice(0, 80);
      if (clean.length > 0) unique.add(clean);
    }
    return Array.from(unique);
  }

  static sanitizeProductoFaltante(texto?: string | null): string | null {
    if (!texto) return null;
    const trimmed = texto.trim();
    if (trimmed.length === 0) return null;
    return trimmed.slice(0, this.MAX_PRODUCTO_LENGTH);
  }

  static sanitizeSugerencia(texto?: string | null): string | null {
    if (!texto) return null;
    const trimmed = texto.trim();
    if (trimmed.length === 0) return null;
    return trimmed.slice(0, this.MAX_SUGERENCIA_LENGTH);
  }
}
