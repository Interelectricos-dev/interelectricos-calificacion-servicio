'use client';

import React, { useEffect, useState } from 'react';
import { encuestaService, MOTIVOS_COMPRA_OPCIONES } from '@/modules/encuestas';
import {
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  Award,
  PackageX,
  ThumbsUp,
  MessageSquarePlus,
  RotateCcw,
} from 'lucide-react';
import { ENV } from '@/config/env';

export type SurveyStep = 'prompt' | 'form' | 'done' | 'dismissed';

interface PostRatingSurveyCardProps {
  calificacionId?: string | null;
  asesorId?: string | null;
  standalone?: boolean;
  isTestingMode?: boolean;
  onStepChange?: (step: SurveyStep) => void;
}

export function PostRatingSurveyCard({
  calificacionId = null,
  asesorId = null,
  standalone = false,
  isTestingMode = false,
  onStepChange,
}: PostRatingSurveyCardProps) {
  const [step, setStep] = useState<SurveyStep>(standalone ? 'form' : 'prompt');
  const [alreadyCompleted, setAlreadyCompleted] = useState(false);
  const [motivos, setMotivos] = useState<string[]>([]);
  const [otroSelected, setOtroSelected] = useState(false);
  const [otroTexto, setOtroTexto] = useState('');
  const [faltoProducto, setFaltoProducto] = useState<boolean | null>(null);
  const [productoFaltante, setProductoFaltante] = useState('');
  const [nps, setNps] = useState<number | null>(null);
  const [sugerencia, setSugerencia] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // En modo independiente (/encuesta), validar memoria inteligente de 15 días contra duplicados
  useEffect(() => {
    if (standalone && !isTestingMode) {
      setAlreadyCompleted(!encuestaService.canShowSurvey());
    } else if (isTestingMode) {
      setAlreadyCompleted(false);
    }
  }, [standalone, isTestingMode]);

  const handleResetStandaloneForTesting = () => {
    encuestaService.resetSurveyCooldown();
    setAlreadyCompleted(false);
    setMotivos([]);
    setOtroSelected(false);
    setOtroTexto('');
    setFaltoProducto(null);
    setProductoFaltante('');
    setNps(null);
    setSugerencia('');
    setError(null);
    setStep('form');
  };

  const updateStep = (next: SurveyStep) => {
    setStep(next);
    onStepChange?.(next);
  };

  const toggleMotivo = (motivo: string) => {
    setError(null);
    setMotivos((prev) =>
      prev.includes(motivo) ? prev.filter((item) => item !== motivo) : [...prev, motivo]
    );
  };

  const handleDismiss = () => {
    encuestaService.recordSurveySeenOrCompleted();
    updateStep('dismissed');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // 1. Validar motivo de elección (obligatorio)
    if (motivos.length === 0 && !otroSelected) {
      setError('Por favor selecciona al menos un motivo por el cual elegiste comprar en Intereléctricos.');
      return;
    }

    if (otroSelected && otroTexto.trim().length === 0) {
      setError('Por favor escribe cuál fue el otro motivo de tu compra.');
      return;
    }

    // 2. Validar pregunta de producto faltante (obligatoria)
    if (faltoProducto === null) {
      setError('Por favor indícanos si encontraste todos los productos que necesitabas.');
      return;
    }

    if (faltoProducto === true && productoFaltante.trim().length === 0) {
      setError('Por favor escríbenos qué producto necesitabas y no encontraste.');
      return;
    }

    // 3. Validar NPS 1 a 10 (obligatorio)
    if (nps === null) {
      setError('Por favor selecciona del 1 al 10 qué tan probable es que nos recomiendes.');
      return;
    }

    const motivosFinales = [...motivos];
    if (otroSelected) {
      const cleanOtro = otroTexto.trim().slice(0, 70);
      motivosFinales.push(`Otro: ${cleanOtro}`);
    }

    setIsSubmitting(true);
    try {
      const result = await encuestaService.submitEncuesta({
        calificacionId,
        asesorId,
        motivosCompra: motivosFinales,
        faltoProducto: faltoProducto === true,
        productoFaltante: faltoProducto === true ? productoFaltante : null,
        nps,
        sugerencia,
      });

      if (!result.success) {
        setError(result.error || 'No se pudieron guardar tus respuestas.');
        return;
      }

      updateStep('done');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error inesperado al guardar.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (step === 'dismissed') return null;

  // En modo embebido, RatingForm muestra el único agradecimiento unificado al completar el Paso 2
  if (step === 'done' && !standalone) return null;

  // Estado 1 (embebido): Invitación discreta y legible
  if (step === 'prompt') {
    return (
      <div className="w-full mt-6 bg-slate-50 border border-slate-200/90 rounded-2xl p-4 sm:p-5 text-left animate-fadeIn">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#f2e205]/35 text-slate-900 flex items-center justify-center shrink-0 border border-amber-300/60">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-extrabold text-slate-900 leading-snug">
              ¿Tienes 15 segundos más?
            </h3>
            <p className="text-sm text-slate-600 mt-1 leading-relaxed">
              Ayúdanos a mejorar nuestro inventario y servicio con unas preguntas rápidas (opcional).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 mt-4">
          <button
            type="button"
            onClick={() => updateStep('form')}
            className="flex-1 min-h-[44px] py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <span>Responder (15 seg)</span>
            <ChevronRight className="w-4 h-4 text-[#f2e205]" />
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            className="min-h-[44px] py-2.5 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 text-sm font-semibold transition cursor-pointer"
          >
            No, gracias
          </button>
        </div>
      </div>
    );
  }

  // Estado Bloqueo Anti-Duplicados (solo en /encuesta cuando ya respondió en los últimos 15 días)
  if (standalone && alreadyCompleted) {
    return (
      <div className="w-full p-7 text-center min-h-[360px] flex flex-col items-center justify-center gap-4 animate-fadeIn">
        <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center shadow-inner">
          <CheckCircle2 className="w-10 h-10 stroke-[2.2]" />
        </div>
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            ¡Tu encuesta ya fue recibida!
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-2 max-w-xs mx-auto leading-relaxed">
            Ya registramos tus respuestas recientemente. Tu opinión nos ayuda a seguir mejorando en {ENV.companyName}.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-xs font-medium text-slate-600">
          <Sparkles className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
          <span>¡Muchas gracias por tu visita!</span>
        </div>

        {isTestingMode && (
          <button
            type="button"
            onClick={handleResetStandaloneForTesting}
            className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900 transition py-2 px-3.5 rounded-xl border border-dashed border-slate-300 hover:border-slate-400 bg-white cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-amber-500" />
            <span>Desbloquear para probar de nuevo</span>
          </button>
        )}
      </div>
    );
  }

  // Estado Final (solo modo standalone /encuesta)
  if (step === 'done') {
    return (
      <div className="w-full p-8 text-center min-h-[360px] flex flex-col items-center justify-center animate-fadeIn">
        <div className="w-16 h-16 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4 shadow-inner">
          <CheckCircle2 className="w-10 h-10 stroke-[2.2]" />
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900">
          ¡Muchas gracias!
        </h2>
        <p className="text-sm sm:text-base text-slate-600 mt-2 max-w-xs mx-auto leading-relaxed">
          Tus respuestas han sido registradas y nos ayudan a mejorar nuestros productos y servicio en {ENV.companyName}.
        </p>

        {isTestingMode && (
          <button
            type="button"
            onClick={handleResetStandaloneForTesting}
            className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900 transition py-2 px-3.5 rounded-xl border border-dashed border-slate-300 hover:border-slate-400 bg-white cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-amber-500" />
            <span>Volver a probar encuesta</span>
          </button>
        )}
      </div>
    );
  }

  // Estado Formulario: 4 bloques alineados con badge de ícono corporativo uniforme (sin numeración)
  return (
    <form
      onSubmit={handleSubmit}
      className={`w-full text-left flex flex-col gap-6 animate-fadeIn ${
        standalone ? 'p-6' : 'pt-2'
      }`}
    >
      {standalone && (
        <div className="text-center pb-4 border-b border-slate-100">
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            ¡Tu opinión nos importa!
          </h1>
          <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
            Cuéntanos cómo fue tu experiencia en {ENV.companyName}. Solo te tomará unos segundos y nos ayuda a atenderte cada vez mejor.
          </p>
        </div>
      )}

      {/* Bloque 1: Motivo de compra / fortalezas (Q2 + Q3 fusionadas) */}
      <div>
        <div className="flex items-start gap-2.5 mb-3">
          <span className="w-8 h-8 rounded-lg bg-slate-900 text-[#f2e205] flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
            <Award className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <label className="block text-[15px] sm:text-base font-bold text-slate-900 leading-snug">
              ¿Por qué elegiste comprar en {ENV.companyName}? <span className="text-red-500">*</span>
            </label>
            <span className="block text-xs text-slate-500 font-normal mt-0.5">
              Selecciona al menos una opción
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {MOTIVOS_COMPRA_OPCIONES.map((opcion) => {
            const selected = motivos.includes(opcion);
            return (
              <button
                key={opcion}
                type="button"
                onClick={() => toggleMotivo(opcion)}
                className={`px-3.5 py-2 rounded-full text-sm font-semibold border transition cursor-pointer ${
                  selected
                    ? 'bg-slate-900 text-[#f2e205] border-slate-900 shadow-2xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-white'
                }`}
              >
                {opcion}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              setError(null);
              setOtroSelected((prev) => {
                if (prev) setOtroTexto('');
                return !prev;
              });
            }}
            className={`px-3.5 py-2 rounded-full text-sm font-semibold border transition cursor-pointer ${
              otroSelected
                ? 'bg-slate-900 text-[#f2e205] border-slate-900 shadow-2xs'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-white'
            }`}
          >
            Otro
          </button>
        </div>

        {otroSelected && (
          <div className="mt-3 animate-fadeIn">
            <input
              type="text"
              maxLength={70}
              value={otroTexto}
              onChange={(e) => {
                setError(null);
                setOtroTexto(e.target.value);
              }}
              placeholder="¿Cuál otro motivo? (Ej. Horario, crédito, garantía...)"
              className="w-full text-base rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#f2e205] focus:border-slate-900 transition"
            />
          </div>
        )}
      </div>

      {/* Bloque 2: Producto faltante / venta perdida (Q4) */}
      <div>
        <div className="flex items-start gap-2.5 mb-3">
          <span className="w-8 h-8 rounded-lg bg-slate-900 text-[#f2e205] flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
            <PackageX className="w-4 h-4" />
          </span>
          <label className="block text-[15px] sm:text-base font-bold text-slate-900 leading-snug">
            ¿Hubo algún producto que necesitabas y no encontraste? <span className="text-red-500">*</span>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setFaltoProducto(false);
              setProductoFaltante('');
            }}
            className={`min-h-[44px] py-2.5 px-3 rounded-xl text-sm font-bold border transition cursor-pointer ${
              faltoProducto === false
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-white'
            }`}
          >
            No, encontré todo
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setFaltoProducto(true);
            }}
            className={`min-h-[44px] py-2.5 px-3 rounded-xl text-sm font-bold border transition cursor-pointer ${
              faltoProducto === true
                ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-xs'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-white'
            }`}
          >
            Sí, faltó alguno
          </button>
        </div>

        {faltoProducto === true && (
          <div className="mt-3 animate-fadeIn">
            <input
              type="text"
              maxLength={250}
              value={productoFaltante}
              onChange={(e) => {
                setError(null);
                setProductoFaltante(e.target.value);
              }}
              placeholder="¿Cuál(es) producto(s) buscabas? (Ej. Breaker 3x60A...)"
              className="w-full text-base rounded-xl border border-amber-300 bg-white px-3.5 py-3 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#f2e205] focus:border-slate-900 transition"
            />
          </div>
        )}
      </div>

      {/* Bloque 3: NPS (Escala 1 a 10 - Q7) */}
      <div>
        <div className="flex items-start gap-2.5 mb-3">
          <span className="w-8 h-8 rounded-lg bg-slate-900 text-[#f2e205] flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
            <ThumbsUp className="w-4 h-4" />
          </span>
          <label className="block text-[15px] sm:text-base font-bold text-slate-900 leading-snug">
            Del 1 al 10, ¿qué tan probable es que nos recomiendes? <span className="text-red-500">*</span>
          </label>
        </div>

        <div className="grid grid-cols-5 gap-2">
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
                onClick={() => {
                  setError(null);
                  setNps(num);
                }}
                className={`h-11 rounded-xl text-base font-black border transition cursor-pointer ${
                  isSelected
                    ? `${selectedColor} scale-105 shadow-xs`
                    : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-slate-400 hover:bg-white'
                }`}
              >
                {num}
              </button>
            );
          })}
        </div>
        <div className="flex items-center justify-between text-xs text-slate-500 font-medium mt-1.5 px-0.5">
          <span>1 · Nada probable</span>
          <span>10 · Muy probable</span>
        </div>
      </div>

      {/* Bloque 4: Sugerencia o expectativa por mejorar (Q5 + Q6 opcional) */}
      <div>
        <div className="flex items-start gap-2.5 mb-2.5">
          <span className="w-8 h-8 rounded-lg bg-slate-900 text-[#f2e205] flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
            <MessageSquarePlus className="w-4 h-4" />
          </span>
          <div className="min-w-0 flex-1">
            <label
              htmlFor="sugerencia-empresa"
              className="block text-[15px] sm:text-base font-bold text-slate-900 leading-snug"
            >
              ¿Alguna sugerencia o algo que podamos mejorar?
            </label>
            <span className="block text-xs text-slate-500 font-normal mt-0.5">
              Opcional · {sugerencia.length}/500
            </span>
          </div>
        </div>

        <textarea
          id="sugerencia-empresa"
          rows={2}
          maxLength={500}
          value={sugerencia}
          onChange={(e) => setSugerencia(e.target.value)}
          disabled={isSubmitting}
          placeholder="Cuéntanos si algo no cumplió tus expectativas o qué podemos mejorar en la empresa..."
          className="w-full text-base rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#f2e205] focus:border-slate-900 transition resize-none disabled:bg-slate-50"
        />
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 text-red-700 text-sm border border-red-200">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex items-center gap-2.5 pt-1">
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex-1 min-h-[48px] py-3 px-4 rounded-2xl bg-[#f2e205] hover:bg-[#dfd003] active:scale-[0.99] text-slate-950 font-black text-sm uppercase tracking-wide transition shadow-sm cursor-pointer disabled:opacity-60"
        >
          {isSubmitting ? 'Enviando...' : 'Enviar respuestas'}
        </button>

        {!standalone && (
          <button
            type="button"
            onClick={handleDismiss}
            disabled={isSubmitting}
            className="min-h-[48px] py-3 px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-sm font-semibold transition cursor-pointer"
          >
            Omitir
          </button>
        )}
      </div>
    </form>
  );
}
