'use client';

import React, { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Asesor } from '@/modules/asesores';
import { X, Printer, ExternalLink, Download, Loader2, FileText, Sticker } from 'lucide-react';
import { ENV } from '@/config/env';
import { downloadSingleQrPng, QrExportFormat, StickerStyle } from '@/lib/utils/qr-export';

interface QuickQrModalProps {
  asesor: Asesor | null;
  onClose: () => void;
}

export function QuickQrModal({ asesor, onClose }: QuickQrModalProps) {
  const [origin, setOrigin] = useState('');
  const [format, setFormat] = useState<QrExportFormat>('card-9x11');
  const [stickerStyle, setStickerStyle] = useState<StickerStyle>('question-qr');
  const [isDownloading, setIsDownloading] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin);
    }
  }, []);

  if (!asesor) return null;

  const isPuntoAtencion = asesor.tipo === 'punto_atencion';
  const isStickerMode = format === 'sticker-62mm';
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
        stickerStyle,
        format,
      });
    } catch (err) {
      alert(err instanceof Error ? err.message : 'No se pudo generar la imagen PNG.');
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fadeIn print:static print:inset-auto print:bg-white print:p-0 print:block">
      {isStickerMode && (
        <style>{`
          @media print {
            @page {
              size: 62mm ${
                stickerStyle === 'full-logo'
                  ? '100mm'
                  : stickerStyle === 'question-qr'
                  ? '76mm'
                  : '66mm'
              };
              margin: 0mm;
            }
          }
        `}</style>
      )}

      {/* Tarjeta / Ficha Física (90x110mm en Carta o 62x76mm / 62x100mm / 62x66mm en Rollo Térmico) */}
      <div
        className={`w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-slate-100 flex flex-col items-center justify-center gap-3 text-center box-border print:shadow-none print:max-w-none print:mx-auto print:my-0 ${
          isStickerMode
            ? `print:border-0 print:rounded-none print:w-[62mm] ${
                stickerStyle === 'question-qr'
                  ? 'print:h-[76mm] print:px-[3.5mm] print:py-[2mm] print:gap-[2.5mm]'
                  : stickerStyle === 'full-logo'
                  ? 'print:h-[100mm] print:px-[4mm] print:py-[3mm] print:gap-[2mm]'
                  : 'print:h-[66mm] print:px-[4mm] print:py-[3mm] print:gap-[1.5mm]'
              }`
            : 'print:border-2 print:border-dashed print:border-slate-500 print:rounded-2xl print:w-[90mm] print:h-[110mm] print:p-[3.5mm] print:gap-[2.5mm]'
        }`}
      >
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

        {/* Selector de formato (Oculto al imprimir) */}
        <div className="w-full grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl print:hidden">
          <button
            type="button"
            onClick={() => setFormat('card-9x11')}
            className={`py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              !isStickerMode
                ? 'bg-slate-950 text-[#f2e205] shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Ficha 9×11 cm</span>
          </button>
          <button
            type="button"
            onClick={() => setFormat('sticker-62mm')}
            className={`py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              isStickerMode
                ? 'bg-slate-950 text-[#f2e205] shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sticker className="w-3.5 h-3.5" />
            <span>Pegatina 62 mm</span>
          </button>
        </div>

        {/* Selector de contenido en Pegatina 62 mm (Oculto al imprimir) */}
        {isStickerMode && (
          <select
            value={stickerStyle}
            onChange={(e) => setStickerStyle(e.target.value as StickerStyle)}
            className="w-full text-xs font-bold text-slate-800 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 focus:outline-none cursor-pointer print:hidden"
          >
            <option value="question-qr">Solo Pregunta + QR (6.2 × 7.6 cm)</option>
            <option value="full-logo">Completa con Logo B/N (6.2 × 10 cm)</option>
            <option value="qr-only">Solo QR + ID (6.2 × 6.6 cm)</option>
          </select>
        )}

        {/* Cabecera corporativa */}
        <div
          className={`flex flex-col items-center w-full ${
            isStickerMode && stickerStyle === 'qr-only' ? 'hidden' : ''
          }`}
        >
          {(!isStickerMode || stickerStyle === 'full-logo') && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={isStickerMode ? '/images/logo-interelectricos-bw.png' : '/images/logo-interelectricos.png'}
                alt={ENV.companyName}
                className={
                  isStickerMode
                    ? 'w-[200px] print:w-[54mm] h-auto object-contain mb-1.5 print:mb-[2mm]'
                    : 'h-8 w-auto object-contain print:h-[8.5mm] print:mb-[1mm]'
                }
              />
            </>
          )}
          <div className={isStickerMode ? 'block' : 'hidden print:block'}>
            <h3
              className={`font-black tracking-tight ${
                isStickerMode
                  ? 'text-black leading-[1.08] text-[19px] print:text-[15.5pt]'
                  : 'text-slate-900 leading-tight text-[12.5pt]'
              }`}
            >
              {isStickerMode ? (
                <>
                  ¿Cómo fue tu
                  <br />
                  {isPuntoAtencion ? 'entrega hoy?' : 'atención hoy?'}
                </>
              ) : isPuntoAtencion ? (
                '¿Cómo fue la entrega de tu pedido?'
              ) : (
                '¿Cómo fue tu atención hoy?'
              )}
            </h3>
            {(!isStickerMode || stickerStyle === 'full-logo') && (
              <p
                className={`leading-tight mt-1 print:mt-[1mm] ${
                  isStickerMode
                    ? 'text-black font-bold text-[12px] print:text-[9.2pt]'
                    : 'text-slate-600 font-semibold text-[9pt]'
                }`}
              >
                {isPuntoAtencion && !isStickerMode
                  ? 'Escanea con tu celular y califica tu entrega'
                  : 'Escanea con tu celular y califica'}
              </p>
            )}
          </div>
        </div>

        {/* Contenedor QR (66mm en Ficha Carta, 55mm en Pregunta+QR o 54mm en las demás pegatinas) */}
        <div
          className={`bg-white flex flex-col items-center ${
            isStickerMode
              ? 'p-2 rounded-xl border border-slate-200 print:p-0 print:border-0 print:rounded-none'
              : 'p-2 print:p-[2.5mm] rounded-xl border border-slate-200 shadow-2xs print:shadow-none print:border-slate-200'
          }`}
        >
          <QRCodeSVG
            ref={svgRef}
            value={url}
            size={208}
            level={isStickerMode ? 'M' : 'H'}
            fgColor="#000000"
            bgColor="#FFFFFF"
            includeMargin={false}
            className={
              isStickerMode
                ? stickerStyle === 'question-qr'
                  ? 'w-[208px] h-[208px] print:w-[55mm] print:h-[55mm]'
                  : 'w-[196px] h-[196px] print:w-[54mm] print:h-[54mm]'
                : 'w-[196px] h-[196px] print:w-[66mm] print:h-[66mm]'
            }
          />
          {(!isStickerMode || stickerStyle !== 'question-qr') && (
            <span
              className={`font-mono leading-none mt-1.5 print:mt-[1.5mm] ${
                isStickerMode
                  ? 'text-[11px] print:text-[8.5pt] text-black font-extrabold'
                  : 'text-[10px] print:text-[7.5pt] text-slate-600 font-semibold'
              }`}
            >
              ID: {asesor.codigoSlug}
            </span>
          )}
        </div>

        {/* Nombre y Cargo (visible solo en pantalla, oculto al imprimir) */}
        <div className="w-full bg-slate-50 rounded-2xl py-2 px-3 border border-slate-100 text-center print:hidden">
          <h3 className="font-extrabold text-slate-900 text-base tracking-tight">{asesor.nombre}</h3>
          <p className="text-xs font-semibold text-slate-500">
            {asesor.cargo || (isPuntoAtencion ? 'Entrega de Pedidos' : 'Asesor Comercial')}
          </p>
        </div>

        {/* Botones de Acción (Ocultos al imprimir) */}
        <div className="w-full flex flex-col gap-2 mt-1 print:hidden">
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
              <span>{isStickerMode ? 'Imprimir 62mm' : 'Imprimir 9×11'}</span>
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
