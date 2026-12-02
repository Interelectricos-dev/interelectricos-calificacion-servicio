'use client';

import { useState, useEffect, useCallback } from 'react';
import { Asesor, asesorService } from '@/modules/asesores';
import { calificacionService, RateLimitStatus } from '@/modules/calificaciones';
import { encuestaService } from '@/modules/encuestas';
import confetti from 'canvas-confetti';

interface UseRatingFlowProps {
  asesorIdentifier: string;
  isTestingMode?: boolean;
}

export function useRatingFlow({ asesorIdentifier, isTestingMode = false }: UseRatingFlowProps) {
  const [asesor, setAsesor] = useState<Asesor | null>(null);
  const [isLoadingAsesor, setIsLoadingAsesor] = useState(true);
  const [estrellas, setEstrellasState] = useState<number>(0);
  const [etiquetas, setEtiquetas] = useState<string[]>([]);
  const [comentario, setComentario] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [savedCalificacionId, setSavedCalificacionId] = useState<string | null>(null);
  const [canShowSurvey, setCanShowSurvey] = useState(false);
  const [cooldown, setCooldown] = useState<RateLimitStatus>({ canRate: true });

  // Cambiar estrellas limpiando etiquetas si se cruza entre positivo (4-5) y a mejorar (1-3)
  const setEstrellas = useCallback((nuevoValor: number) => {
    setEstrellasState((prev) => {
      const prevPositive = prev >= 4;
      const nextPositive = nuevoValor >= 4;
      if (prev > 0 && prevPositive !== nextPositive) {
        setEtiquetas([]);
      }
      return nuevoValor;
    });
  }, []);

  const toggleEtiqueta = useCallback((tag: string) => {
    setEtiquetas((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  }, []);

  // Cargar asesor
  useEffect(() => {
    let isMounted = true;
    async function load() {
      setIsLoadingAsesor(true);
      setError(null);
      try {
        const data = await asesorService.getAsesorForRating(asesorIdentifier);
        if (isMounted) {
          setAsesor(data);
          if (data) {
            const status = calificacionService.canDeviceRate(data.id);
            setCooldown(status);
          }
        }
      } catch (err: unknown) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : 'Error al cargar los datos de atención');
        }
      } finally {
        if (isMounted) setIsLoadingAsesor(false);
      }
    }

    if (asesorIdentifier) {
      load();
    } else {
      setIsLoadingAsesor(false);
    }

    return () => {
      isMounted = false;
    };
  }, [asesorIdentifier]);

  // Enviar calificación (Paso 1)
  const submitRating = useCallback(async () => {
    if (!asesor) {
      setError('No se ha detectado el asesor o punto a calificar.');
      return;
    }

    if (estrellas < 1 || estrellas > 5) {
      setError('Por favor selecciona de 1 a 5 rayos para calificar.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const result = await calificacionService.submitRating({
        asesorId: asesor.id,
        estrellas,
        etiquetas,
        comentario,
      });

      if (!result.success) {
        setError(result.error || 'No se pudo registrar la calificación.');
        if (result.remainingMinutes) {
          setCooldown({ canRate: false, remainingMinutes: result.remainingMinutes });
        }
        return;
      }

      // Éxito: disparar confetti
      try {
        confetti({
          particleCount: 80,
          spread: 60,
          origin: { y: 0.6 },
          colors: ['#0284c7', '#38bdf8', '#fbbf24', '#22c55e'],
        });
      } catch {
        // Ignorar si confetti no está disponible
      }

      setSavedCalificacionId(result.calificacion?.id || null);
      setCanShowSurvey(isTestingMode || encuestaService.canShowSurvey());
      setSubmitted(true);
      setCooldown({ canRate: false, remainingMinutes: 180 });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error inesperado al enviar la calificación.');
    } finally {
      setIsSubmitting(false);
    }
  }, [asesor, estrellas, etiquetas, comentario, isTestingMode]);

  const resetForTesting = useCallback(() => {
    if (asesor) {
      calificacionService.resetCooldown(asesor.id);
      encuestaService.resetSurveyCooldown();
      setCooldown({ canRate: true });
      setSubmitted(false);
      setSavedCalificacionId(null);
      setCanShowSurvey(false);
      setEstrellasState(0);
      setEtiquetas([]);
      setComentario('');
      setError(null);
    }
  }, [asesor]);

  return {
    asesor,
    isLoadingAsesor,
    estrellas,
    setEstrellas,
    etiquetas,
    toggleEtiqueta,
    comentario,
    setComentario,
    isSubmitting,
    error,
    submitted,
    savedCalificacionId,
    canShowSurvey,
    cooldown,
    submitRating,
    resetForTesting,
  };
}
