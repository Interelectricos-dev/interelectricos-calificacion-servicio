import React from 'react';
import { ResumenPuntoAtencion } from '@/modules/metricas/services/analitica.service';
import { PackageCheck, Zap, MessageSquare, CheckCircle2 } from 'lucide-react';

interface ServicePointsSummaryProps {
  puntos: ResumenPuntoAtencion[];
}

export function ServicePointsSummary({ puntos }: ServicePointsSummaryProps) {
  if (puntos.length === 0) return null;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden font-sans mb-6">
      <div className="p-5 border-b border-slate-100 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 border border-blue-200/70 flex items-center justify-center shrink-0">
            <PackageCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 tracking-tight">
              Puntos de Atención y Ventanilla de Entregas
            </h3>
            <p className="text-sm text-slate-500 mt-0.5">
              Indicadores operativos independientes del ranking de asesores comerciales.
            </p>
          </div>
        </div>
        <span className="text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200/70 px-2.5 py-1 rounded-lg shrink-0">
          {puntos.length} {puntos.length === 1 ? 'Punto' : 'Puntos'}
        </span>
      </div>

      <div className="p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {puntos.map(({ punto, totalVotos, promedio, csat, conComentarios }) => (
          <div
            key={punto.id}
            className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 flex flex-col justify-between gap-4 hover:border-blue-200 hover:bg-blue-50/20 transition"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-blue-700 bg-blue-100/70 px-2 py-0.5 rounded-md mb-1.5">
                  Punto de Atención
                </span>
                <h4 className="font-black text-slate-900 text-base truncate">{punto.nombre}</h4>
                <p className="text-xs text-slate-500 truncate">
                  {punto.cargo || 'Entrega de Pedidos'}
                </p>
              </div>
              <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200/70 font-black text-slate-900 text-sm shrink-0">
                <Zap className="w-3.5 h-3.5 fill-[#f2e205] text-slate-900" />
                <span>{totalVotos > 0 ? promedio.toFixed(1) : '—'}</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-200/70 text-center">
              <div className="bg-white rounded-xl py-2 px-1 border border-slate-100">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                  CSAT
                </span>
                <span className="text-sm font-black text-emerald-600 inline-flex items-center gap-0.5 mt-0.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {totalVotos > 0 ? `${csat}%` : '—'}
                </span>
              </div>
              <div className="bg-white rounded-xl py-2 px-1 border border-slate-100">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                  Votos
                </span>
                <span className="text-sm font-black text-slate-900 mt-0.5 block">
                  {totalVotos}
                </span>
              </div>
              <div className="bg-white rounded-xl py-2 px-1 border border-slate-100">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                  Opiniones
                </span>
                <span className="text-sm font-black text-slate-700 inline-flex items-center gap-1 mt-0.5">
                  <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
                  {conComentarios}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
