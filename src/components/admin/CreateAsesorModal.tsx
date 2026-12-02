'use client';

import React, { useState } from 'react';
import { asesorService, TipoAtencion } from '@/modules/asesores';
import { X, UserPlus, AlertCircle, User, PackageCheck } from 'lucide-react';

interface CreateAsesorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export function CreateAsesorModal({ isOpen, onClose, onCreated }: CreateAsesorModalProps) {
  const [tipo, setTipo] = useState<TipoAtencion>('asesor');
  const [nombre, setNombre] = useState('');
  const [cargo, setCargo] = useState('Asesor Comercial');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const isPunto = tipo === 'punto_atencion';

  const handleSelectTipo = (nuevoTipo: TipoAtencion) => {
    setTipo(nuevoTipo);
    if (nuevoTipo === 'punto_atencion' && (cargo === 'Asesor Comercial' || cargo.trim() === '')) {
      setCargo('Entrega de Pedidos');
    } else if (nuevoTipo === 'asesor' && (cargo === 'Entrega de Pedidos' || cargo.trim() === '')) {
      setCargo('Asesor Comercial');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim()) {
      setError(isPunto ? 'El nombre del punto de atención es obligatorio.' : 'El nombre del asesor es obligatorio.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await asesorService.createAsesor({
        nombre: nombre.trim(),
        cargo: cargo.trim() || (isPunto ? 'Entrega de Pedidos' : 'Asesor Comercial'),
        tipo,
      });
      setTipo('asesor');
      setNombre('');
      setCargo('Asesor Comercial');
      onCreated();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al guardar el registro');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fadeIn">
      <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-100 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#f2e205] text-slate-950 flex items-center justify-center font-bold">
              <UserPlus className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {isPunto ? 'Agregar Punto de Atención' : 'Agregar Nuevo Asesor'}
              </h2>
              <p className="text-[11px] text-slate-400">Se generará su código QR automáticamente</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
          {/* Selector de Tipo */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Tipo de Registro *
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleSelectTipo('asesor')}
                className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                  !isPunto
                    ? 'bg-slate-950 text-[#f2e205] border-slate-950 shadow-xs'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <User className="w-4 h-4 shrink-0" />
                <span>Asesor Comercial</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectTipo('punto_atencion')}
                className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                  isPunto
                    ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <PackageCheck className="w-4 h-4 shrink-0" />
                <span>Ventanilla / Punto</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-400 mt-1.5">
              {isPunto
                ? 'Las métricas de Ventanilla se muestran separadas y no compiten en el ranking de asesores.'
                : 'Personal de mostrador incluido en el ranking individual de desempeño.'}
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              {isPunto ? 'Nombre del Punto *' : 'Nombre Completo *'}
            </label>
            <input
              type="text"
              required
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder={isPunto ? 'Ej. Ventanilla de Entregas' : 'Ej. Andrés Camilo Torres'}
              className="w-full text-sm py-2.5 px-3.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#f2e205] focus:border-slate-900 transition"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              {isPunto ? 'Área o Descripción' : 'Cargo o Especialidad'}
            </label>
            <input
              type="text"
              value={cargo}
              onChange={(e) => setCargo(e.target.value)}
              placeholder={isPunto ? 'Ej. Entrega de Pedidos / Despacho' : 'Ej. Asesor Técnico Comercial'}
              className="w-full text-sm py-2.5 px-3.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#f2e205] focus:border-slate-900 transition"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs flex items-center gap-2 border border-red-200">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 mt-4 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !nombre.trim()}
              className="px-5 py-2.5 text-xs font-bold bg-[#f2e205] hover:bg-[#dfd003] text-slate-900 rounded-xl transition shadow-sm flex items-center gap-1.5"
            >
              {isSubmitting
                ? 'Guardando...'
                : isPunto
                ? 'Crear Punto y Generar QR'
                : 'Crear Asesor y Generar QR'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

