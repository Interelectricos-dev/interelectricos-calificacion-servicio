'use client';

import React, { useState } from 'react';
import { encuestaService, MOTIVOS_COMPRA_OPCIONES } from '@/modules/encuestas';
import {
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  PackageX,
  ThumbsUp,
} from 'lucide-react';
import { ENV } from '@/config/env';

interface PostRatingSurveyCardProps {
  calificacionId?: string | null;
  asesorId?: string | null;
  standalone?: boolean;
}

export function PostRatingSurveyCard({
  calificacionId = null,
  asesorId = null,
  standalone = false,
}: PostRatingSurveyCardProps) {
  const [step, setStep] = useState<'prompt' | 'form' | 'done' | 'dismissed'>(
    standalone ? 'form' : 'prompt'
  );
  const [motivos, setMotivos] = useState<string[]>([]);
  const [faltoProducto, setFaltoProducto] = useState<boolean | null>(null);
  const [productoFaltante, setProductoFaltante] = useState('');
  const [nps, setNps] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleMotivo = (motivo: string) => {
    setMotivos((prev) =>
      prev.includes(motivo) ? prev.filter((item) => item !== motivo) : [...prev, motivo]
    );
  };

  const handleDismiss = () => {
    encuestaService.recordSurveySeenOrCompleted();
    setStep('dismissed');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const hasAnyAnswer = motivos.length > 0 || faltoProducto !== null || nps !== null;
    if (!hasAnyAnswer) {
      setError('Selecciona al menos una respuesta para enviar.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await encuestaService.submitEncuesta({
        calificacionId,
        asesorId,
        motivosCompra: motivos,
        faltoProducto: faltoProducto === true,
        productoFaltante: faltoProducto === true ? productoFaltante : null,
        nps,
      });

      if (!result.success) {
        setError(result.error || 'No se pudieron guardar tus respuestas.');
        return;
      }

      setStep('done');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error inesperado al guardar.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (step === 'dismissed') return null;

  // Estado 1 (embebido en Paso 2): Invitación discreta y opcional
  if (step === 'prompt') {
    return (
      <div className="w-full mt-5 bg-slate-50 border border-slate-200/90 rounded-2xl p-4 text-left animate-fadeIn">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#f2e205]/30 text-slate-900 flex items-center justify-center shrink-0 border border-amber-300/60">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 leading-snug">
              ¿Tienes 15 segundos más?
            </h3>
            <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
              Ayúdanos a mejorar nuestro inventario y servicio respondiendo 3 preguntas rápidas (opcional).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 mt-3.5">
          <button
            type="button"
            onClick={() => setStep('form')}
            className="flex-1 py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <span>Responder (15 seg)</span>
            <ChevronRight className="w-3.5 h-3.5 text-[#f2e205]" />
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            className="py-2.5 px-3 rounded-xl bg-white hover:bg-slate-100 text-slate-500 border border-slate-200 text-xs font-semibold transition cursor-pointer"
          >
            No, gracias
          </button>
        </div>
      </div>
    );
  }

  // Estado Final: Encuesta de experiencia completada
  if (step === 'done') {
    return (
      <div
        className={`w-full ${
          standalone ? 'p-8 text-center min-h-[340px] flex flex-col items-center justify-center' : 'mt-5 p-4 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl text-center'
        } animate-fadeIn`}
      >
        <div className="w-11 h-11 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-2.5">
          <CheckCircle2 className="w-6 h-6 stroke-[2.2]" />
        </div>
        <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
          ¡Gracias por ayudarnos a mejorar!
        </h3>
        <p className="text-xs text-slate-600 mt-1 max-w-xs mx-auto leading-relaxed">
          Tus respuestas nos permiten tener siempre los productos y la atención que necesitas en {ENV.companyName}.
        </p>
      </div>
    );
  }

  // Estado Formulario (3 preguntas ejecutivas)
  return (
    <form
      onSubmit={handleSubmit}
      className={`w-full text-left flex flex-col gap-5 animate-fadeIn ${
        standalone
          ? 'p-6'
          : 'mt-5 bg-slate-50/90 border border-slate-200 rounded-2xl p-4 sm:p-5'
      }`}
    >
      {standalone && (
        <div className="text-center pb-3 border-b border-slate-100">
          <h1 className="text-lg font-extrabold text-slate-900 tracking-tight">
            Encuesta de Experiencia y Satisfacción
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Solo toma 15 segundos y nos ayuda a mejorar productos y servicio.
          </p>
        </div>
      )}

      {/* Pregunta 1: Motivo de compra / fortalezas (Q2 + Q3 fusionadas) */}
      <div>
        <label className="block text-xs font-extrabold text-slate-900 mb-2">
          1. ¿Por qué elegiste comprar en {ENV.companyName}?
          <span className="text-slate-400 font-normal ml-1">(Puedes elegir varias)</span>
        </label>
        <div className="flex flex-wrap gap-1.5">
          {MOTIVOS_COMPRA_OPCIONES.map((opcion) => {
            const selected = motivos.includes(opcion);
            return (
              <button
                key={opcion}
                type="button"
                onClick={() => toggleMotivo(opcion)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                  selected
                    ? 'bg-slate-900 text-[#f2e205] border-slate-900 shadow-2xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                {opcion}
              </button>
            );
          })}
        </div>
      </div>

      {/* Pregunta 2: Producto faltante / venta perdida (Q4) */}
      <div>
        <label className="block text-xs font-extrabold text-slate-900 mb-2 flex items-center gap-1.5">
          <PackageX className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span>2. ¿Hubo algún producto que necesitabas y no encontraste?</span>
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setFaltoProducto(false);
              setProductoFaltante('');
            }}
            className={`py-2 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
              faltoProducto === false
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
            }`}
          >
            No, encontré todo
          </button>
          <button
            type="button"
            onClick={() => setFaltoProducto(true)}
            className={`py-2 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
              faltoProducto === true
                ? 'bg-amber-500 text-slate-950 border-amber-500'
                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
            }`}
          >
            Sí, faltó alguno
          </button>
        </div>

        {faltoProducto === true && (
          <div className="mt-2.5 animate-fadeIn">
            <input
              type="text"
              maxLength={250}
              value={productoFaltante}
              onChange={(e) => setProductoFaltante(e.target.value)}
              placeholder="¿Cuál(es) producto(s) buscabas? (Ej. Breaker 3x60A, cable #8...)"
              className="w-full text-xs rounded-xl border border-amber-300 bg-white px-3 py-2.5 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#f2e205] focus:border-slate-900 transition"
            />
          </div>
        )}
      </div>

      {/* Pregunta 3: NPS (Escala 1 a 10 - Q7) */}
      <div>
        <label className="block text-xs font-extrabold text-slate-900 mb-2 flex items-center gap-1.5">
          <ThumbsUp className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span>3. Del 1 al 10, ¿qué tan probable es que nos recomiendes?</span>
        </label>

        <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
            const isSelected = nps === num;
            const selectedColor =
              num >= 9
                ? 'bg-emerald-600 text-white border-emerald-600'
                : num >= 7
                ? 'bg-amber-400 text-slate-950 border-amber-400'
                : 'bg-red-500 text-white border-red-500';

            return (
              <button
                key={num}
                type="button"
                onClick={() => setNps(num)}
                className={`h-9 rounded-lg text-xs font-black border transition cursor-pointer ${
                  isSelected
                    ? `${selectedColor} scale-105 shadow-xs`
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                }`}
              >
                {num}
              </button>
            );
          })}
        </div>
        <div className="flex items-center justify-between text-[10px] text-slate-400 font-medium mt-1 px-0.5">
          <span>1 · Nada probable</span>
          <span>10 · Muy probable</span>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-2.5 rounded-xl bg-red-50 text-red-700 text-xs border border-red-200">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex items-center gap-2 pt-1">
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex-1 py-3 px-4 rounded-xl bg-[#f2e205] hover:bg-[#dfd003] active:scale-[0.99] text-slate-950 font-black text-xs uppercase tracking-wide transition shadow-xs cursor-pointer disabled:opacity-60"
        >
          {isSubmitting ? 'Enviando...' : 'Enviar respuestas'}
        </button>

        {!standalone && (
          <button
            type="button"
            onClick={handleDismiss}
            disabled={isSubmitting}
            className="py-3 px-3 rounded-xl bg-white hover:bg-slate-100 text-slate-500 border border-slate-200 text-xs font-semibold transition cursor-pointer"
          >
            Omitir
          </button>
        )}
      </div>
    </form>
  );
}
