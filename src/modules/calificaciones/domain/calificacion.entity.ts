import { TipoAtencion } from '@/modules/asesores';

export type Estrellas = 1 | 2 | 3 | 4 | 5;

export interface Calificacion {
  id: string;
  asesorId: string;
  estrellas: Estrellas;
  etiquetas: string[];
  comentario?: string | null;
  deviceId?: string | null;
  createdAt: string;
}

export interface SubmitCalificacionDTO {
  asesorId: string;
  estrellas: number;
  etiquetas?: string[];
  comentario?: string;
  deviceId?: string;
}

export const ETIQUETAS_RAPIDAS: Record<TipoAtencion, { positivas: string[]; mejorar: string[] }> = {
  asesor: {
    positivas: [
      'Asesoría técnica',
      'Amabilidad',
      'Rapidez',
      'Variedad y stock',
      'Buenos precios',
    ],
    mejorar: [
      'Tiempo de espera',
      'Faltó un producto',
      'Atención',
      'Precios',
      'Falta información',
    ],
  },
  punto_atencion: {
    positivas: [
      'Entrega rápida',
      'Pedido completo',
      'Buena atención',
      'Buen empaque',
    ],
    mejorar: [
      'Demora en bodega',
      'Error en pedido',
      'Faltó un artículo',
      'Atención en ventanilla',
    ],
  },
};

export class CalificacionDomainRules {
  static readonly MIN_ESTRELLAS = 1;
  static readonly MAX_ESTRELLAS = 5;
  static readonly MAX_COMENTARIO_LENGTH = 500;
  static readonly MAX_ETIQUETAS = 5;

  static isValidEstrellas(value: number): value is Estrellas {
    return (
      Number.isInteger(value) &&
      value >= this.MIN_ESTRELLAS &&
      value <= this.MAX_ESTRELLAS
    );
  }

  static sanitizeEtiquetas(etiquetas?: string[]): string[] {
    if (!Array.isArray(etiquetas)) return [];
    const unique = new Set<string>();
    for (const tag of etiquetas) {
      const clean = String(tag || '').trim().slice(0, 60);
      if (clean.length > 0) unique.add(clean);
      if (unique.size >= this.MAX_ETIQUETAS) break;
    }
    return Array.from(unique);
  }

  static sanitizeComentario(comentario?: string): string | null {
    if (!comentario) return null;
    const trimmed = comentario.trim();
    if (trimmed.length === 0) return null;
    return trimmed.slice(0, this.MAX_COMENTARIO_LENGTH);
  }
}

