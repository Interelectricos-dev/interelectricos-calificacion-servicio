'use client';

import React, { useMemo, useState } from 'react';
import { Asesor, TipoAtencion } from '@/modules/asesores';
import {
  EncuestaExperiencia,
  encuestaService,
  normalizarMotivoParaGrafico,
} from '@/modules/encuestas';
import {
  Search,
  Layers,
  ThumbsUp,
  Filter,
  Calendar,
  RotateCcw,
  Download,
  ClipboardList,
  PackageX,
  CheckCircle2,
  PackageCheck,
  MessageSquarePlus,
  Tag,
} from 'lucide-react';

interface EncuestasBuzonTabProps {
  encuestas: EncuestaExperiencia[];
  asesores: Asesor[];
}

type FiltroArea = 'todos' | TipoAtencion | 'directa';
type FiltroNps = 'todos' | 'promotores' | 'pasivos' | 'detractores';
type FiltroEnfoque = 'todos' | 'faltante' | 'otro' | 'sugerencia';

function getInitials(name?: string | null): string {
  if (!name) return 'ED';
  const parts = name.trim().split(' ').filter(Boolean);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getNpsCategory(nps?: number | null): {
  label: string;
  key: 'promotores' | 'pasivos' | 'detractores' | 'sin_nps';
  classes: string;
} {
  if (nps === null || nps === undefined) {
    return {
      label: 'Sin NPS',
      key: 'sin_nps',
      classes: 'bg-slate-100 text-slate-500 border-slate-200',
    };
  }
  if (nps >= 9) {
    return {
      label: `NPS ${nps}/10 · Promotor`,
      key: 'promotores',
      classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    };
  }
  if (nps >= 7) {
    return {
      label: `NPS ${nps}/10 · Pasivo`,
      key: 'pasivos',
      classes: 'bg-amber-50 text-amber-800 border-amber-200',
    };
  }
  return {
    label: `NPS ${nps}/10 · Detractor`,
    key: 'detractores',
    classes: 'bg-red-50 text-red-700 border-red-200',
  };
}

export function EncuestasBuzonTab({ encuestas, asesores }: EncuestasBuzonTabProps) {
  const [search, setSearch] = useState('');
  const [filterArea, setFilterArea] = useState<FiltroArea>('todos');
  const [filterNps, setFilterNps] = useState<FiltroNps>('todos');
  const [filterEnfoque, setFilterEnfoque] = useState<FiltroEnfoque>('todos');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');

  const asesoresMap = useMemo(
    () => new Map<string, Asesor>(asesores.map((a) => [a.id, a])),
    [asesores]
  );

  const isFiltered =
    search.trim() !== '' ||
    filterArea !== 'todos' ||
    filterNps !== 'todos' ||
    filterEnfoque !== 'todos' ||
    fechaDesde !== '' ||
    fechaHasta !== '';

  const handleReset = () => {
    setSearch('');
    setFilterArea('todos');
    setFilterNps('todos');
    setFilterEnfoque('todos');
    setFechaDesde('');
    setFechaHasta('');
  };

  const filteredEncuestas = useMemo(() => {
    const q = search.trim().toLowerCase();

    return encuestas.filter((e) => {
      const origen = e.asesorId ? asesoresMap.get(e.asesorId) : undefined;
      const origenTipo: TipoAtencion | 'directa' = origen ? origen.tipo : 'directa';
      const origenNombre = origen ? origen.nombre : 'Encuesta Directa';

      // 1. Área
      if (filterArea !== 'todos' && origenTipo !== filterArea) return false;

      // 2. Categoría NPS
      if (filterNps !== 'todos') {
        const cat = getNpsCategory(e.nps).key;
        if (cat !== filterNps) return false;
      }

      // 3. Enfoque cualitativo
      const tieneOtro = (e.motivosCompra || []).some(
        (m) => normalizarMotivoParaGrafico(m).categoria === 'Otro'
      );
      if (filterEnfoque === 'faltante' && !e.faltoProducto) return false;
      if (filterEnfoque === 'otro' && !tieneOtro) return false;
      if (filterEnfoque === 'sugerencia' && !(e.sugerencia && e.sugerencia.trim().length > 0)) {
        return false;
      }

      // 4. Rango de fechas
      const fechaReg = new Date(e.createdAt);
      if (fechaDesde) {
        const dDesde = new Date(`${fechaDesde}T00:00:00`);
        if (fechaReg < dDesde) return false;
      }
      if (fechaHasta) {
        const dHasta = new Date(`${fechaHasta}T23:59:59`);
        if (fechaReg > dHasta) return false;
      }

      // 5. Búsqueda de texto en todos los campos cualitativos
      if (q) {
        const haystack = [
          origenNombre,
          ...(e.motivosCompra || []),
          e.productoFaltante || '',
          e.sugerencia || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [encuestas, asesoresMap, search, filterArea, filterNps, filterEnfoque, fechaDesde, fechaHasta]);

  // Resumen cualitativo de los resultados filtrados (términos repetidos en faltantes y textos "Otro")
  const resumenFiltrado = useMemo(() => {
    return encuestaService.calcularResumenGerencia(filteredEncuestas, asesores);
  }, [filteredEncuestas, asesores]);

  const handleExportCSV = () => {
    if (filteredEncuestas.length === 0) {
      alert('No hay encuestas en el filtro actual para exportar.');
      return;
    }

    const headers = [
      'ID',
      'Fecha y Hora',
      'Área',
      'Origen',
      'NPS',
      'Categoría NPS',
      'Motivos',
      'Detalle Otro',
      'Faltó Producto',
      'Producto Faltante',
      'Sugerencia',
    ];

    const rows = filteredEncuestas.map((e) => {
      const origen = e.asesorId ? asesoresMap.get(e.asesorId) : undefined;
      const area = !origen
        ? 'Encuesta Directa'
        : origen.tipo === 'punto_atencion'
        ? 'Ventanilla / Punto'
        : 'Asesor Comercial';
      const origenNombre = origen ? origen.nombre : 'Encuesta Directa';
      const npsInfo = getNpsCategory(e.nps);

      const motivosNorm: string[] = [];
      const detallesOtro: string[] = [];
      for (const m of e.motivosCompra || []) {
        const { categoria, detalleOtro } = normalizarMotivoParaGrafico(m);
        if (!motivosNorm.includes(categoria)) motivosNorm.push(categoria);
        if (detalleOtro) detallesOtro.push(detalleOtro);
      }

      return [
        e.id,
        new Date(e.createdAt).toLocaleString('es-CO'),
        area,
        `"${origenNombre.replace(/"/g, '""')}"`,
        e.nps ?? '',
        npsInfo.key === 'promotores'
          ? 'Promotor'
          : npsInfo.key === 'pasivos'
          ? 'Pasivo'
          : npsInfo.key === 'detractores'
          ? 'Detractor'
          : 'Sin NPS',
        `"${motivosNorm.join(' | ').replace(/"/g, '""')}"`,
        `"${detallesOtro.join(' | ').replace(/"/g, '""')}"`,
        e.faltoProducto ? 'Sí' : 'No',
        `"${(e.productoFaltante || '').replace(/"/g, '""')}"`,
        `"${(e.sugerencia || '').replace(/"/g, '""')}"`,
      ];
    });

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `encuestas_experiencia_interelectricos_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Panel de Filtros y Exportación */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col gap-3">
        {/* Fila 1: Buscador + Selects */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar producto faltante, texto de 'Otro', sugerencia o asesor..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#f2e205] focus:border-slate-900 transition"
            />
          </div>

          {/* Área */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 w-full lg:w-44">
            <Layers className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <div className="flex flex-col w-full min-w-0">
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Área</span>
              <select
                value={filterArea}
                onChange={(e) => setFilterArea(e.target.value as FiltroArea)}
                className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none cursor-pointer truncate"
              >
                <option value="todos">Todas</option>
                <option value="asesor">Asesores</option>
                <option value="punto_atencion">Ventanilla</option>
                <option value="directa">Enlace /encuesta</option>
              </select>
            </div>
          </div>

          {/* NPS */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 w-full lg:w-48">
            <ThumbsUp className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <div className="flex flex-col w-full min-w-0">
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Nivel NPS</span>
              <select
                value={filterNps}
                onChange={(e) => setFilterNps(e.target.value as FiltroNps)}
                className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none cursor-pointer truncate"
              >
                <option value="todos">Todos los niveles</option>
                <option value="promotores">Promotores (9–10)</option>
                <option value="pasivos">Pasivos (7–8)</option>
                <option value="detractores">Detractores (1–6)</option>
              </select>
            </div>
          </div>

          {/* Enfoque Cualitativo */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 w-full lg:w-48">
            <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <div className="flex flex-col w-full min-w-0">
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Contenido</span>
              <select
                value={filterEnfoque}
                onChange={(e) => setFilterEnfoque(e.target.value as FiltroEnfoque)}
                className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none cursor-pointer truncate"
              >
                <option value="todos">Todas las encuestas</option>
                <option value="faltante">Con producto faltante</option>
                <option value="otro">Con motivo &ldquo;Otro&rdquo;</option>
                <option value="sugerencia">Con sugerencia escrita</option>
              </select>
            </div>
          </div>
        </div>

        {/* Fila 2: Fechas + Limpiar + Exportar CSV */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>Rango de Fecha:</span>
            </span>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
                <span className="text-[10px] font-medium text-slate-400">Desde:</span>
                <input
                  type="date"
                  value={fechaDesde}
                  onChange={(e) => setFechaDesde(e.target.value)}
                  className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none cursor-pointer"
                />
              </div>

              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
                <span className="text-[10px] font-medium text-slate-400">Hasta:</span>
                <input
                  type="date"
                  value={fechaHasta}
                  onChange={(e) => setFechaHasta(e.target.value)}
                  className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            {isFiltered && (
              <button
                type="button"
                onClick={handleReset}
                className="px-3 py-2 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-amber-500" />
                <span>Restablecer</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleExportCSV}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 active:scale-95 text-white text-xs font-bold rounded-xl flex items-center gap-2 transition shadow-xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#f2e205]" />
              <span>Exportar Encuestas CSV ({filteredEncuestas.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Panel de Análisis Cualitativo Rápido: Palabras clave en faltantes y Detalle de "Otro" */}
      {(resumenFiltrado.palabrasClaveFaltantes.length > 0 ||
        resumenFiltrado.otrosDetalles.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {resumenFiltrado.palabrasClaveFaltantes.length > 0 && (
            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
              <div className="flex items-center gap-2 mb-2.5">
                <PackageX className="w-4 h-4 text-amber-600" />
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                  Términos repetidos en Productos Faltantes
                </h3>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {resumenFiltrado.palabrasClaveFaltantes.map((item) => (
                  <button
                    key={item.termino}
                    type="button"
                    onClick={() => setSearch(item.termino)}
                    title="Clic para filtrar encuestas con este término"
                    className="px-2.5 py-1 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200/80 text-xs font-bold transition cursor-pointer"
                  >
                    {item.termino} <span className="text-amber-600 font-normal">({item.conteo})</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {resumenFiltrado.otrosDetalles.length > 0 && (
            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
              <div className="flex items-center gap-2 mb-2.5">
                <Tag className="w-4 h-4 text-slate-600" />
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                  Motivos escritos en &ldquo;Otro&rdquo; ({resumenFiltrado.otrosDetalles.length})
                </h3>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {resumenFiltrado.otrosDetalles.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSearch(item.texto)}
                    title="Clic para filtrar por este motivo"
                    className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-semibold transition cursor-pointer"
                  >
                    {item.texto}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Listado Detallado de Encuestas */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-6 shadow-xs">
        {filteredEncuestas.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <ClipboardList className="w-12 h-12 mx-auto text-slate-300 mb-3" />
            <p className="text-sm font-bold text-slate-700">No se encontraron encuestas</p>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              {isFiltered
                ? 'Ajusta los criterios de búsqueda, NPS o fechas para ver otros registros.'
                : 'Las respuestas del Paso 2 opcional y de /encuesta aparecerán aquí al detalle.'}
            </p>
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-slate-100">
            {filteredEncuestas.map((e) => {
              const origen = e.asesorId ? asesoresMap.get(e.asesorId) : undefined;
              const isPunto = origen?.tipo === 'punto_atencion';
              const npsBadge = getNpsCategory(e.nps);

              const motivosNormalizados = (e.motivosCompra || []).map((m) =>
                normalizarMotivoParaGrafico(m)
              );

              return (
                <div key={e.id} className="py-4 first:pt-0 last:pb-0 flex flex-col gap-3">
                  {/* Encabezado de la encuesta */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-xs shrink-0 ${
                          !origen
                            ? 'bg-slate-200 text-slate-700'
                            : isPunto
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-950 text-[#f2e205]'
                        }`}
                      >
                        {!origen ? (
                          <ClipboardList className="w-4 h-4" />
                        ) : isPunto ? (
                          <PackageCheck className="w-4 h-4" />
                        ) : (
                          getInitials(origen.nombre)
                        )}
                      </div>

                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-slate-900 leading-tight">
                            {origen ? origen.nombre : 'Encuesta Directa (/encuesta)'}
                          </span>
                          {isPunto && (
                            <span className="text-[9px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200 px-1.5 py-0.5 rounded-md">
                              Ventanilla / Punto
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-400 font-medium">
                          {new Date(e.createdAt).toLocaleString('es-CO', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 self-start sm:self-auto px-2.5 py-1 rounded-full border text-xs font-bold ${npsBadge.classes}`}
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      <span>{npsBadge.label}</span>
                    </span>
                  </div>

                  {/* Motivos seleccionados (incluyendo detalle exacto de "Otro") */}
                  {motivosNormalizados.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-bold text-slate-400 mr-1">Motivos:</span>
                      {motivosNormalizados.map((item, idx) => (
                        <span
                          key={`${item.categoria}_${idx}`}
                          className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                            item.categoria === 'Otro'
                              ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                              : 'bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          {item.detalleOtro ? `Otro: ${item.detalleOtro}` : item.categoria}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Bloque de Producto Faltante + Sugerencia */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {e.faltoProducto ? (
                      <div className="bg-amber-50/80 border border-amber-200/80 rounded-xl p-3 flex items-start gap-2.5">
                        <PackageX className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                        <div className="text-xs min-w-0">
                          <span className="font-extrabold text-amber-900 block">
                            Producto faltante reportado:
                          </span>
                          <span className="text-amber-950 font-medium">
                            {e.productoFaltante || 'No especificado'}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-emerald-50/50 border border-emerald-200/60 rounded-xl p-3 flex items-center gap-2 text-xs text-emerald-800 font-semibold">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Encontró todos los productos que buscaba</span>
                      </div>
                    )}

                    {e.sugerencia && e.sugerencia.trim().length > 0 && (
                      <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-3 flex items-start gap-2.5">
                        <MessageSquarePlus className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                        <div className="text-xs min-w-0">
                          <span className="font-bold text-slate-600 block">Sugerencia:</span>
                          <p className="text-slate-800 leading-relaxed">
                            &ldquo;{e.sugerencia}&rdquo;
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
