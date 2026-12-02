import { IEncuestaRepository } from '../domain/encuesta.repository';
import {
  EncuestaDomainRules,
  EncuestaExperiencia,
  SubmitEncuestaDTO,
} from '../domain/encuesta.entity';
import { DeviceRateLimiterService } from '@/modules/calificaciones/services/rate-limiter.service';
import { Asesor, TipoAtencion } from '@/modules/asesores';

export interface SubmitEncuestaRequest {
  calificacionId?: string | null;
  asesorId?: string | null;
  motivosCompra: string[];
  faltoProducto: boolean;
  productoFaltante?: string | null;
  nps?: number | null;
  sugerencia?: string | null;
}

export interface SubmitEncuestaResult {
  success: boolean;
  encuesta?: EncuestaExperiencia;
  error?: string;
}

export interface MotivoConteo {
  motivo: string;
  conteo: number;
  porcentaje: number;
}

export interface ReporteFaltanteItem {
  id: string;
  producto: string;
  fecha: string;
  origenNombre: string;
  origenTipo: TipoAtencion | 'directa';
}

export interface ReporteSugerenciaItem {
  id: string;
  sugerencia: string;
  nps?: number | null;
  fecha: string;
  origenNombre: string;
  origenTipo: TipoAtencion | 'directa';
}

export interface ReporteOtroItem {
  id: string;
  texto: string;
  fecha: string;
  origenNombre: string;
}

export interface PalabraClaveConteo {
  termino: string;
  conteo: number;
}

export interface ResumenEncuestasGerencia {
  totalEncuestas: number;
  npsScore: number;         // -100 a +100
  npsPromedio: number;      // 0.0 a 10.0
  totalConNps: number;
  promotores: { conteo: number; porcentaje: number }; // 9-10
  pasivos: { conteo: number; porcentaje: number };    // 7-8
  detractores: { conteo: number; porcentaje: number };// 1-6
  motivosTop: MotivoConteo[];
  otrosDetalles: ReporteOtroItem[];
  totalConFaltante: number;
  porcentajeConFaltante: number;
  productosFaltantes: ReporteFaltanteItem[];
  palabrasClaveFaltantes: PalabraClaveConteo[];
  sugerencias: ReporteSugerenciaItem[];
}

const LEGACY_MOTIVO_MAP: Record<string, string> = {
  'atencion y asesoria': 'Atención',
  'atencion': 'Atención',
  'rapidez en la atencion': 'Atención',
  'precios / condiciones': 'Precios',
  'precios': 'Precios',
  'disponibilidad y variedad': 'Variedad',
  'variedad y stock': 'Variedad',
  'variedad': 'Variedad',
  'calidad de productos': 'Calidad',
  'calidad': 'Calidad',
  'cercania / ubicacion': 'Ubicación',
  'ubicacion': 'Ubicación',
  'recomendacion': 'Recomendación',
};

const STOPWORDS_ES = new Set([
  'de', 'la', 'el', 'los', 'las', 'un', 'una', 'unos', 'unas', 'en', 'con', 'por',
  'para', 'sin', 'del', 'al', 'y', 'o', 'a', 'que', 'no', 'si', 'es', 'son', 'fue',
  'mas', 'muy', 'todo', 'todos', 'hay', 'tenia', 'habia', 'buscaba', 'necesitaba',
  'producto', 'productos', 'cliente', 'especificado',
]);

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function normalizarMotivoParaGrafico(motivo: string): { categoria: string; detalleOtro?: string } {
  const trimmed = motivo.trim();
  const norm = normalizeText(trimmed);

  if (norm === 'otro' || norm.startsWith('otro:')) {
    const colonIdx = trimmed.indexOf(':');
    const detalle = colonIdx >= 0 ? trimmed.slice(colonIdx + 1).trim() : '';
    return {
      categoria: 'Otro',
      detalleOtro: detalle || undefined,
    };
  }

  return {
    categoria: LEGACY_MOTIVO_MAP[norm] || trimmed,
  };
}

export class EncuestaService {
  private readonly surveyCooldownKey = 'ie_gerencia_survey_cd';

  constructor(
    private readonly repository: IEncuestaRepository,
    private readonly rateLimiter: DeviceRateLimiterService
  ) {}

  /**
   * Memoria inteligente: evita mostrar el Paso 2 más de una vez cada 15 días en el mismo celular
   * (previene fatiga si el cliente escanea Asesor y luego Ventanilla en la misma visita).
   */
  canShowSurvey(): boolean {
    if (typeof window === 'undefined') return false;
    try {
      const stored = localStorage.getItem(this.surveyCooldownKey);
      if (!stored) return true;
      const lastTs = parseInt(stored, 10);
      if (isNaN(lastTs)) return true;

      const cooldownMs = EncuestaDomainRules.SURVEY_COOLDOWN_DAYS * 24 * 60 * 60 * 1000;
      return Date.now() - lastTs >= cooldownMs;
    } catch {
      return true;
    }
  }

  recordSurveySeenOrCompleted(): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(this.surveyCooldownKey, Date.now().toString());
    } catch {
      // Ignorar si localStorage no está disponible
    }
  }

  resetSurveyCooldown(): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.removeItem(this.surveyCooldownKey);
    } catch {
      // Ignorar
    }
  }

  async submitEncuesta(request: SubmitEncuestaRequest): Promise<SubmitEncuestaResult> {
    const cleanMotivos = EncuestaDomainRules.sanitizeMotivos(request.motivosCompra);
    const cleanProducto = request.faltoProducto
      ? EncuestaDomainRules.sanitizeProductoFaltante(request.productoFaltante)
      : null;
    const cleanSugerencia = EncuestaDomainRules.sanitizeSugerencia(request.sugerencia);

    if (cleanMotivos.length === 0) {
      return {
        success: false,
        error: 'Selecciona al menos un motivo por el cual elegiste comprar en Intereléctricos.',
      };
    }

    if (request.faltoProducto && !cleanProducto) {
      return {
        success: false,
        error: 'Por favor indica qué producto necesitabas y no encontraste.',
      };
    }

    if (request.nps === null || request.nps === undefined || !EncuestaDomainRules.isValidNps(request.nps)) {
      return {
        success: false,
        error: 'Selecciona una calificación del 1 al 10 sobre qué tan probable es que nos recomiendes.',
      };
    }

    const dto: SubmitEncuestaDTO = {
      calificacionId: request.calificacionId || null,
      asesorId: request.asesorId || null,
      motivosCompra: cleanMotivos,
      faltoProducto: Boolean(request.faltoProducto),
      productoFaltante: cleanProducto,
      nps: request.nps ?? null,
      sugerencia: cleanSugerencia,
      deviceId: this.rateLimiter.getOrCreateDeviceId(),
    };

    try {
      const saved = await this.repository.save(dto);
      this.recordSurveySeenOrCompleted();
      return { success: true, encuesta: saved };
    } catch (err: unknown) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'No se pudo guardar la encuesta.',
      };
    }
  }

  async getAllEncuestas(): Promise<EncuestaExperiencia[]> {
    return this.repository.findAll();
  }

  filtrarEncuestas(
    encuestas: EncuestaExperiencia[],
    filtros: {
      year?: number | 'todos';
      month?: number | 'todos';
      tipo?: 'todos' | TipoAtencion;
      asesorId?: string | 'todos';
    },
    asesores: Asesor[]
  ): EncuestaExperiencia[] {
    const asesoresMap = new Map<string, Asesor>(asesores.map((a) => [a.id, a]));

    return encuestas.filter((e) => {
      const fecha = new Date(e.createdAt);

      if (filtros.year && filtros.year !== 'todos') {
        if (fecha.getFullYear() !== filtros.year) return false;
      }

      if (filtros.month !== undefined && filtros.month !== 'todos') {
        if (fecha.getMonth() !== filtros.month) return false;
      }

      if (filtros.tipo && filtros.tipo !== 'todos') {
        if (!e.asesorId) return false;
        const reg = asesoresMap.get(e.asesorId);
        if (!reg || reg.tipo !== filtros.tipo) return false;
      }

      if (filtros.asesorId && filtros.asesorId !== 'todos') {
        if (e.asesorId !== filtros.asesorId) return false;
      }

      return true;
    });
  }

  calcularResumenGerencia(
    encuestas: EncuestaExperiencia[],
    asesores: Asesor[]
  ): ResumenEncuestasGerencia {
    const total = encuestas.length;
    if (total === 0) {
      return {
        totalEncuestas: 0,
        npsScore: 0,
        npsPromedio: 0,
        totalConNps: 0,
        promotores: { conteo: 0, porcentaje: 0 },
        pasivos: { conteo: 0, porcentaje: 0 },
        detractores: { conteo: 0, porcentaje: 0 },
        motivosTop: [],
        otrosDetalles: [],
        totalConFaltante: 0,
        porcentajeConFaltante: 0,
        productosFaltantes: [],
        palabrasClaveFaltantes: [],
        sugerencias: [],
      };
    }

    const asesoresMap = new Map<string, Asesor>(asesores.map((a) => [a.id, a]));
    const motivosCount: Record<string, number> = {};
    const palabrasFaltantesCount: Record<string, number> = {};
    let sumaNps = 0;
    let totalConNps = 0;
    let promotores = 0;
    let pasivos = 0;
    let detractores = 0;
    let totalConFaltante = 0;
    const productosFaltantes: ReporteFaltanteItem[] = [];
    const otrosDetalles: ReporteOtroItem[] = [];
    const sugerencias: ReporteSugerenciaItem[] = [];

    for (const e of encuestas) {
      const origen = e.asesorId ? asesoresMap.get(e.asesorId) : undefined;
      const origenNombre = origen ? origen.nombre : 'Encuesta Directa';

      // NPS
      if (typeof e.nps === 'number' && e.nps >= 1 && e.nps <= 10) {
        sumaNps += e.nps;
        totalConNps++;
        if (e.nps >= 9) promotores++;
        else if (e.nps >= 7) pasivos++;
        else detractores++;
      }

      // Motivos de compra (normalizados a etiquetas actuales y con "Otro" agrupado en 1 barra)
      const categoriasUnicasEnEncuesta = new Set<string>();
      for (const m of e.motivosCompra || []) {
        const { categoria, detalleOtro } = normalizarMotivoParaGrafico(m);
        categoriasUnicasEnEncuesta.add(categoria);
        if (categoria === 'Otro' && detalleOtro) {
          otrosDetalles.push({
            id: `${e.id}_${detalleOtro}`,
            texto: detalleOtro,
            fecha: e.createdAt,
            origenNombre,
          });
        }
      }
      for (const cat of categoriasUnicasEnEncuesta) {
        motivosCount[cat] = (motivosCount[cat] || 0) + 1;
      }

      // Productos faltantes (venta perdida) + extracción de palabras clave frecuentes
      if (e.faltoProducto) {
        totalConFaltante++;
        const textoProducto = e.productoFaltante?.trim() || 'No especificado por el cliente';
        productosFaltantes.push({
          id: e.id,
          producto: textoProducto,
          fecha: e.createdAt,
          origenNombre,
          origenTipo: origen ? origen.tipo : 'directa',
        });

        if (e.productoFaltante?.trim()) {
          const tokens = normalizeText(e.productoFaltante)
            .replace(/[^a-z0-9\s]/g, ' ')
            .split(/\s+/)
            .filter((t) => t.length >= 3 && !STOPWORDS_ES.has(t));
          const uniqueTokens = new Set(tokens);
          for (const token of uniqueTokens) {
            palabrasFaltantesCount[token] = (palabrasFaltantesCount[token] || 0) + 1;
          }
        }
      }

      // Sugerencias y expectativas (Q5 + Q6)
      if (e.sugerencia && e.sugerencia.trim().length > 0) {
        sugerencias.push({
          id: e.id,
          sugerencia: e.sugerencia.trim(),
          nps: e.nps ?? null,
          fecha: e.createdAt,
          origenNombre,
          origenTipo: origen ? origen.tipo : 'directa',
        });
      }
    }

    const promPct = totalConNps > 0 ? Math.round((promotores / totalConNps) * 100) : 0;
    const pasPct = totalConNps > 0 ? Math.round((pasivos / totalConNps) * 100) : 0;
    const detPct = totalConNps > 0 ? Math.round((detractores / totalConNps) * 100) : 0;
    const npsScore = totalConNps > 0 ? promPct - detPct : 0;

    const motivosTop: MotivoConteo[] = Object.entries(motivosCount)
      .map(([motivo, conteo]) => ({
        motivo,
        conteo,
        porcentaje: Math.round((conteo / total) * 100),
      }))
      .sort((a, b) => {
        // Mantener "Otro" siempre al final si empata, y priorizar por conteo
        if (b.conteo !== a.conteo) return b.conteo - a.conteo;
        if (a.motivo === 'Otro') return 1;
        if (b.motivo === 'Otro') return -1;
        return a.motivo.localeCompare(b.motivo);
      });

    const palabrasClaveFaltantes: PalabraClaveConteo[] = Object.entries(palabrasFaltantesCount)
      .map(([termino, conteo]) => ({ termino, conteo }))
      .sort((a, b) => b.conteo - a.conteo)
      .slice(0, 8);

    return {
      totalEncuestas: total,
      npsScore,
      npsPromedio: totalConNps > 0 ? Number((sumaNps / totalConNps).toFixed(1)) : 0,
      totalConNps,
      promotores: { conteo: promotores, porcentaje: promPct },
      pasivos: { conteo: pasivos, porcentaje: pasPct },
      detractores: { conteo: detractores, porcentaje: detPct },
      motivosTop,
      otrosDetalles,
      totalConFaltante,
      porcentajeConFaltante: Math.round((totalConFaltante / total) * 100),
      productosFaltantes,
      palabrasClaveFaltantes,
      sugerencias,
    };
  }
}
