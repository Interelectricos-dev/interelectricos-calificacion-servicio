'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Asesor } from '@/modules/asesores';
import { Calificacion } from '@/modules/calificaciones';
import { EncuestaExperiencia, encuestaService } from '@/modules/encuestas';
import {
  fetchAdminDataset,
  getCachedAdminDataset,
} from '@/lib/cache/admin-data-store';
import {
  analiticaService,
  FiltrosAnalitica,
  ResultadoAnalitica,
} from '@/modules/metricas/services/analitica.service';
import { adminAuthService } from '@/modules/auth/auth.service';
import { AdminLoginForm } from '@/components/admin/AdminLoginForm';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { KpiCardsGrid } from '@/components/admin/dashboard/KpiCardsGrid';
import { DashboardFiltersBar } from '@/components/admin/dashboard/DashboardFiltersBar';
import { RatingDistributionChart } from '@/components/admin/dashboard/RatingDistributionChart';
import { BehaviorTrends } from '@/components/admin/dashboard/BehaviorTrends';
import { AdvisorLeaderboard } from '@/components/admin/dashboard/AdvisorLeaderboard';
import { ServicePointsSummary } from '@/components/admin/dashboard/ServicePointsSummary';
import { ExperienceInsightsSection } from '@/components/admin/dashboard/ExperienceInsightsSection';
import { isSupabaseConfigured } from '@/config/env';

export default function AdminDashboardPage() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [asesores, setAsesores] = useState<Asesor[]>([]);
  const [calificaciones, setCalificaciones] = useState<Calificacion[]>([]);
  const [encuestas, setEncuestas] = useState<EncuestaExperiencia[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Filtros dimensionales y temporales
  const [filtros, setFiltros] = useState<FiltrosAnalitica>({
    year: 'todos',
    month: 'todos',
    tipo: 'todos',
    asesorId: 'todos',
    estrellas: 'todos',
  });

  const isDbLive = isSupabaseConfigured();

  // Verificar sesión administrativa
  useEffect(() => {
    setIsAuthenticated(adminAuthService.isAuthenticated());
  }, []);

  // Cargar datos usando caché compartida en memoria y reintento en caso de error
  const loadData = useCallback(async (forceRefresh = false) => {
    const cached = !forceRefresh ? getCachedAdminDataset() : null;
    if (cached) {
      setAsesores(cached.asesores);
      setCalificaciones(cached.calificaciones);
      setEncuestas(cached.encuestas);
      setIsLoading(false);
      setLoadError(null);
      return;
    }

    if (forceRefresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setLoadError(null);

    try {
      const dataset = await fetchAdminDataset(forceRefresh);
      setAsesores(dataset.asesores);
      setCalificaciones(dataset.calificaciones);
      setEncuestas(dataset.encuestas);
    } catch {
      setLoadError(
        'No se pudieron cargar los datos desde la base de datos. Verifica tu conexión e intenta de nuevo.'
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      void loadData(false);
    }
  }, [isAuthenticated, loadData]);

  const handleLogout = () => {
    adminAuthService.logout();
    setIsAuthenticated(false);
  };

  // Filtrado y cómputo de métricas en memoria (0ms lag)
  const calificacionesFiltradas = useMemo(() => {
    return analiticaService.filtrarCalificaciones(calificaciones, filtros, asesores);
  }, [calificaciones, filtros, asesores]);

  const resultadoAnalitica: ResultadoAnalitica = useMemo(() => {
    return analiticaService.calcularAnaliticaCompleta(
      calificacionesFiltradas,
      calificaciones,
      asesores
    );
  }, [calificacionesFiltradas, calificaciones, asesores]);

  const registroSeleccionado = useMemo(() => {
    if (!filtros.asesorId || filtros.asesorId === 'todos') return null;
    return asesores.find((a) => a.id === filtros.asesorId) || null;
  }, [asesores, filtros.asesorId]);

  const puntosAtencionVisibles = useMemo(() => {
    if (filtros.tipo === 'asesor') return [];
    if (registroSeleccionado) {
      return registroSeleccionado.tipo === 'punto_atencion'
        ? resultadoAnalitica.puntosAtencion.filter((p) => p.punto.id === registroSeleccionado.id)
        : [];
    }
    return resultadoAnalitica.puntosAtencion;
  }, [filtros.tipo, registroSeleccionado, resultadoAnalitica.puntosAtencion]);

  const mostrarRankingAsesores =
    filtros.tipo !== 'punto_atencion' && registroSeleccionado?.tipo !== 'punto_atencion';

  const resumenEncuestas = useMemo(() => {
    const filtradas = encuestaService.filtrarEncuestas(encuestas, filtros, asesores);
    return encuestaService.calcularResumenGerencia(filtradas, asesores);
  }, [encuestas, filtros, asesores]);

  if (isAuthenticated === null) {
    return <div className="min-h-screen bg-slate-950" />;
  }

  if (!isAuthenticated) {
    return <AdminLoginForm onSuccess={() => setIsAuthenticated(true)} />;
  }

  return (
    <div className="min-h-screen bg-slate-100/70 text-slate-900 flex flex-col font-sans">
      {/* Header Administrativo Unificado */}
      <AdminHeader
        onLogout={handleLogout}
        isDbLive={isDbLive}
        totalAsesores={asesores.length}
        totalCalificaciones={calificaciones.length}
      />

      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8 flex-1">
        {/* Título de la Sección Ejecutiva */}
        <div className="mb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Dashboard Ejecutivo de Calidad
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Analítica de satisfacción, rendimiento de asesores y puntos de atención (mostrador y ventanilla).
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadData(true)}
            disabled={isLoading || isRefreshing}
            className="inline-flex items-center gap-2 self-start sm:self-auto px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition shadow-xs cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            {isRefreshing ? 'Actualizando...' : 'Actualizar datos'}
          </button>
        </div>

        {loadError && (
          <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm text-red-700">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{loadError}</span>
            </div>
            <button
              type="button"
              onClick={() => void loadData(true)}
              className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition self-start sm:self-auto cursor-pointer"
            >
              Reintentar
            </button>
          </div>
        )}

        {isLoading && calificaciones.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center text-sm text-slate-500 mb-6">
            Cargando métricas y registros de calidad...
          </div>
        ) : (
          <>

        {/* Barra de Filtros por Año, Mes, Asesor y Calificación */}
        <DashboardFiltersBar
          filtros={filtros}
          onChange={setFiltros}
          aniosDisponibles={resultadoAnalitica.aniosDisponibles}
          asesores={asesores}
        />

        {/* Cuadrícula de 4 Tarjetas de Métricas Clave (KPIs) */}
        <KpiCardsGrid
          totalCalificaciones={resultadoAnalitica.totalCalificaciones}
          promedioGeneral={resultadoAnalitica.promedioGeneral}
          csatPorcentaje={resultadoAnalitica.csatPorcentaje}
          tasaConComentario={resultadoAnalitica.tendencias.tasaConComentario}
        />

        {/* Sección Central: Distribución de Rayos y Tendencias de Comportamiento */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
          <RatingDistributionChart
            distribucion={resultadoAnalitica.distribucion}
            totalCalificaciones={resultadoAnalitica.totalCalificaciones}
          />
          <BehaviorTrends tendencias={resultadoAnalitica.tendencias} />
        </div>

        {/* Sección de Puntos de Atención (Ventanilla de Entregas), separada del ranking humano */}
        {puntosAtencionVisibles.length > 0 && (
          <ServicePointsSummary puntos={puntosAtencionVisibles} />
        )}

        {/* Sección Inferior: Cuadro de Honor / Ranking de Desempeño (Solo Asesores Comerciales) */}
        {mostrarRankingAsesores && (
          <AdvisorLeaderboard ranking={resultadoAnalitica.ranking} />
        )}

        {/* Sección Gerencial: Encuesta de Experiencia (NPS, Motivos y Productos Faltantes) */}
        <ExperienceInsightsSection resumen={resumenEncuestas} />
          </>
        )}
      </main>
    </div>
  );
}
