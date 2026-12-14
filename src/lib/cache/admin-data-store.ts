import { Asesor, asesorService } from '@/modules/asesores';
import { Calificacion, calificacionService } from '@/modules/calificaciones';
import { EncuestaExperiencia, encuestaService } from '@/modules/encuestas';

export interface AdminDataset {
  asesores: Asesor[];
  calificaciones: Calificacion[];
  encuestas: EncuestaExperiencia[];
  fetchedAt: number;
}

const CACHE_TTL_MS = 60_000; // 60 segundos de caché fresca entre pestañas del panel

let cachedDataset: AdminDataset | null = null;
let inFlightPromise: Promise<AdminDataset> | null = null;

/**
 * Devuelve una copia inmediata si existe caché en memoria (para navegación instantánea entre menús).
 */
export function getCachedAdminDataset(): AdminDataset | null {
  return cachedDataset;
}

/**
 * Invalida la caché cuando se crea, edita o cambia el estado de un asesor/punto.
 */
export function invalidateAdminDatasetCache(): void {
  cachedDataset = null;
}

/**
 * Obtiene el dataset administrativo completo reutilizando caché fresca y deduplicando
 * peticiones concurrentes si el usuario cambia rápido entre pestañas.
 */
export async function fetchAdminDataset(forceRefresh = false): Promise<AdminDataset> {
  const now = Date.now();

  if (!forceRefresh && cachedDataset && now - cachedDataset.fetchedAt < CACHE_TTL_MS) {
    return cachedDataset;
  }

  if (inFlightPromise && !forceRefresh) {
    return inFlightPromise;
  }

  const request = Promise.all([
    asesorService.getAllAsesores(true),
    calificacionService.getAllCalificaciones(),
    encuestaService.getAllEncuestas(),
  ])
    .then(([asesores, calificaciones, encuestas]) => {
      const dataset: AdminDataset = {
        asesores,
        calificaciones,
        encuestas,
        fetchedAt: Date.now(),
      };
      cachedDataset = dataset;
      return dataset;
    })
    .finally(() => {
      if (inFlightPromise === request) {
        inFlightPromise = null;
      }
    });

  inFlightPromise = request;
  return request;
}
