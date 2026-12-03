import React from 'react';
import Link from 'next/link';
import { ResumenEncuestasGerencia } from '@/modules/encuestas';
import {
  ThumbsUp,
  Award,
  PackageX,
  Download,
  ExternalLink,
  ClipboardList,
  MessageSquarePlus,
  ArrowRight,
} from 'lucide-react';

interface ExperienceInsightsSectionProps {
  resumen: ResumenEncuestasGerencia;
}

export function ExperienceInsightsSection({ resumen }: ExperienceInsightsSectionProps) {
  const handleExportFaltantesCSV = () => {
    if (resumen.productosFaltantes.length === 0) return;

    const headers = ['Fecha y Hora', 'Producto Solicitado (Faltante)', 'Origen', 'Área'];
    const rows = resumen.productosFaltantes.map((item) => [
      new Date(item.fecha).toLocaleString('es-CO'),
      `"${item.producto.replace(/"/g, '""')}"`,
      `"${item.origenNombre.replace(/"/g, '""')}"`,
      item.origenTipo === 'punto_atencion'
        ? 'Ventanilla / Punto'
        : item.origenTipo === 'asesor'
        ? 'Asesor Comercial'
        : 'Encuesta Directa',
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `productos_faltantes_interelectricos_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleExportSugerenciasCSV = () => {
    if (resumen.sugerencias.length === 0) return;

    const headers = ['Fecha y Hora', 'Sugerencia / Mejora', 'NPS', 'Origen', 'Área'];
    const rows = resumen.sugerencias.map((item) => [
      new Date(item.fecha).toLocaleString('es-CO'),
      `"${item.sugerencia.replace(/"/g, '""')}"`,
      item.nps ?? '',
      `"${item.origenNombre.replace(/"/g, '""')}"`,
      item.origenTipo === 'punto_atencion'
        ? 'Ventanilla / Punto'
        : item.origenTipo === 'asesor'
        ? 'Asesor Comercial'
        : 'Encuesta Directa',
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `sugerencias_interelectricos_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const getNpsBadge = (score: number) => {
    if (resumen.totalConNps === 0) {
      return { label: 'Sin datos', classes: 'bg-slate-100 text-slate-500 border-slate-200' };
    }
    if (score >= 50) {
      return { label: 'Excelente', classes: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    }
    if (score >= 20) {
      return { label: 'Bueno', classes: 'bg-amber-50 text-amber-700 border-amber-200' };
    }
    return { label: 'Por mejorar', classes: 'bg-red-50 text-red-700 border-red-200' };
  };

  const npsBadge = getNpsBadge(resumen.npsScore);

  return (
    <section className="mt-6 bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden font-sans">
      {/* Cabecera de la Sección Gerencial */}
      <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-slate-950 text-[#f2e205] flex items-center justify-center shrink-0">
            <ClipboardList className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 tracking-tight">
              Encuesta de Experiencia y Gerencia (Paso 2 Opcional)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Indicador NPS (1–10), motivos de elección, productos faltantes y sugerencias de mejora.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
            {resumen.totalEncuestas} {resumen.totalEncuestas === 1 ? 'respuesta' : 'respuestas'}
          </span>
          <Link
            href="/buzon?tab=encuestas"
            className="text-xs font-bold text-slate-950 bg-[#f2e205] hover:bg-[#e5d604] px-3 py-1 rounded-lg inline-flex items-center gap-1.5 transition shadow-2xs"
            title="Ver cada encuesta al detalle en el Buzón"
          >
            <span>Ver detalle</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            href="/encuesta?mode=test"
            target="_blank"
            className="text-xs font-bold text-slate-700 hover:text-slate-950 bg-slate-50 hover:bg-slate-100 border border-slate-200 px-3 py-1 rounded-lg inline-flex items-center gap-1.5 transition"
            title="Probar enlace directo de encuesta (/encuesta en Modo Test)"
          >
            <span>Enlace /encuesta</span>
            <ExternalLink className="w-3 h-3" />
          </Link>
        </div>
      </div>

      {resumen.totalEncuestas === 0 ? (
        <div className="py-10 px-4 text-center text-slate-400">
          <ClipboardList className="w-9 h-9 mx-auto text-slate-300 mb-2" />
          <p className="text-sm font-bold text-slate-700">Aún no hay respuestas de encuesta en este filtro</p>
          <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
            Cuando los clientes completen las 3 preguntas opcionales tras calificar (o desde{' '}
            <code className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-600">/encuesta</code>), aquí verás el NPS, motivos de compra y productos faltantes.
          </p>
        </div>
      ) : (
        <div className="p-5 grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Bloque 1: NPS (Net Promoter Score) */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <ThumbsUp className="w-4 h-4 text-slate-600" />
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                  Recomendación (NPS)
                </h4>
              </div>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${npsBadge.classes}`}>
                {npsBadge.label}
              </span>
            </div>

            <div className="flex items-baseline gap-3">
              <span className="text-4xl font-black text-slate-900 tracking-tight">
                {resumen.totalConNps > 0
                  ? `${resumen.npsScore > 0 ? '+' : ''}${resumen.npsScore}`
                  : '—'}
              </span>
              <div className="text-xs text-slate-500 leading-tight">
                <span className="block font-bold text-slate-700">
                  Promedio: {resumen.totalConNps > 0 ? `${resumen.npsPromedio} / 10` : '—'}
                </span>
                <span className="text-[11px]">{resumen.totalConNps} votos NPS</span>
              </div>
            </div>

            {/* Barra apilada Promotores / Pasivos / Detractores */}
            <div>
              <div className="w-full h-3 rounded-full bg-slate-200 overflow-hidden flex">
                {resumen.promotores.porcentaje > 0 && (
                  <div
                    className="bg-emerald-500 h-full transition-all"
                    style={{ width: `${resumen.promotores.porcentaje}%` }}
                    title={`Promotores (9-10): ${resumen.promotores.porcentaje}%`}
                  />
                )}
                {resumen.pasivos.porcentaje > 0 && (
                  <div
                    className="bg-amber-400 h-full transition-all"
                    style={{ width: `${resumen.pasivos.porcentaje}%` }}
                    title={`Pasivos (7-8): ${resumen.pasivos.porcentaje}%`}
                  />
                )}
                {resumen.detractores.porcentaje > 0 && (
                  <div
                    className="bg-red-500 h-full transition-all"
                    style={{ width: `${resumen.detractores.porcentaje}%` }}
                    title={`Detractores (1-6): ${resumen.detractores.porcentaje}%`}
                  />
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 mt-3 text-center">
                <div className="bg-white rounded-xl py-1.5 px-1 border border-slate-100">
                  <span className="text-[10px] font-bold text-emerald-600 block">Promotores</span>
                  <span className="text-xs font-black text-slate-900">{resumen.promotores.porcentaje}%</span>
                  <span className="text-[10px] text-slate-400 block">9–10 ({resumen.promotores.conteo})</span>
                </div>
                <div className="bg-white rounded-xl py-1.5 px-1 border border-slate-100">
                  <span className="text-[10px] font-bold text-amber-600 block">Pasivos</span>
                  <span className="text-xs font-black text-slate-900">{resumen.pasivos.porcentaje}%</span>
                  <span className="text-[10px] text-slate-400 block">7–8 ({resumen.pasivos.conteo})</span>
                </div>
                <div className="bg-white rounded-xl py-1.5 px-1 border border-slate-100">
                  <span className="text-[10px] font-bold text-red-600 block">Detractores</span>
                  <span className="text-xs font-black text-slate-900">{resumen.detractores.porcentaje}%</span>
                  <span className="text-[10px] text-slate-400 block">1–6 ({resumen.detractores.conteo})</span>
                </div>
              </div>
            </div>
          </div>

          {/* Bloque 2: Motivos de Compra y Fortalezas */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-slate-600" />
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                Por qué nos eligen
              </h4>
            </div>

            {resumen.motivosTop.length === 0 ? (
              <p className="text-xs text-slate-400 my-auto text-center py-6">
                Sin motivos registrados aún.
              </p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {resumen.motivosTop.slice(0, 7).map((item) => (
                  <div key={item.motivo} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800 truncate pr-2">{item.motivo}</span>
                      <span className="font-bold text-slate-600 shrink-0">
                        {item.porcentaje}%{' '}
                        <span className="text-[10px] font-normal text-slate-400">({item.conteo})</span>
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-200/80 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          item.motivo === 'Otro' ? 'bg-indigo-500' : 'bg-slate-900'
                        }`}
                        style={{ width: `${item.porcentaje}%` }}
                      />
                    </div>
                  </div>
                ))}

                {resumen.otrosDetalles.length > 0 && (
                  <Link
                    href="/buzon?tab=encuestas"
                    className="mt-1 text-[11px] font-bold text-indigo-700 hover:text-indigo-900 inline-flex items-center gap-1 transition"
                  >
                    <span>
                      Ver los {resumen.otrosDetalles.length} motivos escritos en &ldquo;Otro&rdquo;
                    </span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                )}
              </div>
            )}
          </div>

          {/* Bloque 3: Radar de Venta Perdida (Productos Faltantes) */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <PackageX className="w-4 h-4 text-amber-600" />
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                  Productos Faltantes
                </h4>
              </div>
              <span className="text-[11px] font-black text-amber-800 bg-amber-100/80 px-2 py-0.5 rounded-full">
                {resumen.totalConFaltante} ({resumen.porcentajeConFaltante}%)
              </span>
            </div>

            {resumen.productosFaltantes.length === 0 ? (
              <div className="my-auto py-6 text-center">
                <p className="text-xs font-bold text-emerald-700">Sin faltantes reportados</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Todos los encuestados encontraron lo que buscaban.
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-1">
                  {resumen.productosFaltantes.map((item) => (
                    <div
                      key={item.id}
                      className="bg-white rounded-xl p-2.5 border border-slate-200/80 text-xs"
                    >
                      <p className="font-bold text-slate-900 leading-snug">{item.producto}</p>
                      <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1">
                        <span className="truncate">{item.origenNombre}</span>
                        <span className="shrink-0">
                          {new Date(item.fecha).toLocaleDateString('es-CO', {
                            day: '2-digit',
                            month: 'short',
                          })}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleExportFaltantesCSV}
                  className="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#f2e205]" />
                  <span>Exportar Faltantes CSV</span>
                </button>
              </>
            )}
          </div>

          {/* Bloque 4: Sugerencias y Expectativas para la Empresa (Q5 + Q6) */}
          {resumen.sugerencias.length > 0 && (
            <div className="lg:col-span-3 rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MessageSquarePlus className="w-4 h-4 text-slate-700" />
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                    Sugerencias y Oportunidades de Mejora ({resumen.sugerencias.length})
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={handleExportSugerenciasCSV}
                  className="py-1.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer self-start sm:self-auto"
                >
                  <Download className="w-3.5 h-3.5 text-[#f2e205]" />
                  <span>Exportar Sugerencias CSV</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-60 overflow-y-auto pr-1">
                {resumen.sugerencias.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white rounded-xl p-3 border border-slate-200/80 text-xs flex flex-col justify-between gap-2"
                  >
                    <p className="text-slate-800 leading-relaxed">&ldquo;{item.sugerencia}&rdquo;</p>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1.5 border-t border-slate-100">
                      <span className="font-semibold text-slate-500 truncate">{item.origenNombre}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        {item.nps !== null && item.nps !== undefined && (
                          <span className="font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                            NPS {item.nps}/10
                          </span>
                        )}
                        <span>
                          {new Date(item.fecha).toLocaleDateString('es-CO', {
                            day: '2-digit',
                            month: 'short',
                          })}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
