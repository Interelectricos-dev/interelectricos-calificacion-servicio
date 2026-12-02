'use client';

import React, { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Asesor } from '@/modules/asesores';
import { X, Printer, ExternalLink, Download, Loader2 } from 'lucide-react';
import { ENV } from '@/config/env';
import { downloadSingleQrPng } from '@/lib/utils/qr-export';

interface QuickQrModalProps {
  asesor: Asesor | null;
  onClose: () => void;
}

export function QuickQrModal({ asesor, onClose }: QuickQrModalProps) {
  const [origin, setOrigin] = useState('');
  const [isDownloading, setIsDownloading] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin);
    }
  }, []);

  if (!asesor) return null;

  const isPuntoAtencion = asesor.tipo === 'punto_atencion';
  const url = `${origin}/calificar?asesor=${encodeURIComponent(asesor.codigoSlug)}`;
  const testUrl = `${origin}/calificar?asesor=${encodeURIComponent(asesor.codigoSlug)}&mode=test`;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPng = async () => {
    if (!svgRef.current) return;
    setIsDownloading(true);
    try {
      await downloadSingleQrPng({
        asesor,
        svgElement: svgRef.current,
        includeDashedBorder: true,
      });
    } catch (err) {
      alert(err instanceof Error ? err.message : 'No se pudo generar la imagen PNG.');
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fadeIn print:static print:inset-auto print:bg-white print:p-0 print:block">
      {/* Tarjeta / Ficha Física Estándar (Exactamente 90mm x 110mm al imprimir) */}
      <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-slate-100 flex flex-col items-center justify-center gap-3 text-center box-border print:shadow-none print:border-2 print:border-dashed print:border-slate-500 print:rounded-2xl print:max-w-none print:w-[90mm] print:h-[110mm] print:p-[3.5mm] print:gap-[2.5mm] print:mx-auto print:my-0">
        {/* Barra superior del Modal (Oculta al imprimir) */}
        <div className="w-full flex items-center justify-between pb-3 border-b border-slate-100 mb-1 print:hidden">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            {isPuntoAtencion ? 'Código QR de Ventanilla' : 'Código QR de Atención'}
          </span>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cabecera corporativa (Logo + Título en impresión) */}
        <div className="flex flex-col items-center w-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logo-interelectricos.png"
            alt={ENV.companyName}
            className="h-8 w-auto object-contain print:h-[8.5mm] print:mb-[1mm]"
          />
          <div className="hidden print:block">
            <h3 className="font-black text-slate-900 text-[10.5pt] leading-tight">
              {isPuntoAtencion ? '¿Cómo fue la entrega de tu pedido?' : '¿Cómo fue tu atención hoy?'}
            </h3>
            <p className="text-[7.5pt] text-slate-500 font-medium leading-tight mt-[0.5mm]">
              {isPuntoAtencion
                ? 'Escanea con tu celular y califica tu entrega'
                : 'Escanea con tu celular y califica'}
            </p>
          </div>
        </div>

        {/* Contenedor QR (66mm x 66mm en impresión, idéntico a /qr) */}
        <div className="p-2 print:p-[2.5mm] bg-white rounded-xl border border-slate-200 shadow-2xs flex flex-col items-center print:shadow-none print:border-slate-200">
          <QRCodeSVG
            ref={svgRef}
            value={url}
            size={200}
            level="H"
            includeMargin={false}
            className="w-[196px] h-[196px] print:w-[66mm] print:h-[66mm]"
          />
          <span className="text-[10px] print:text-[7.5pt] text-slate-600 font-mono font-semibold mt-1.5 print:mt-[1.5mm] leading-none">
            ID: {asesor.codigoSlug}
          </span>
        </div>

        {/* Nombre y Cargo (visible solo en pantalla, oculto al imprimir) */}
        <div className="w-full bg-slate-50 rounded-2xl py-2 px-3 border border-slate-100 text-center print:hidden">
          <h3 className="font-extrabold text-slate-900 text-base tracking-tight">{asesor.nombre}</h3>
          <p className="text-xs font-semibold text-slate-500">
            {asesor.cargo || (isPuntoAtencion ? 'Entrega de Pedidos' : 'Asesor Comercial')}
          </p>
        </div>

        {/* Botones de Acción (Ocultos al imprimir) */}
        <div className="w-full flex flex-col gap-2 mt-2 print:hidden">
          <div className="w-full flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={isDownloading}
              className="flex-1 py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition flex items-center justify-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-60"
            >
              {isDownloading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#f2e205]" />
                  <span>Generando...</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5 text-[#f2e205]" />
                  <span>Descargar PNG</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="flex-1 py-2.5 px-3 rounded-xl bg-[#f2e205] hover:bg-[#dfd003] text-slate-900 font-bold text-xs transition flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir (9×11)</span>
            </button>
          </div>

          <a
            href={testUrl}
            target="_blank"
            rel="noreferrer"
            className="w-full py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition flex items-center justify-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Probar Formulario Móvil (Modo Test)</span>
          </a>
        </div>
      </div>
    </div>
  );
}
