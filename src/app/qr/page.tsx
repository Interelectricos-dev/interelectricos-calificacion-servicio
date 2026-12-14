'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Asesor } from '@/modules/asesores';
import {
  fetchAdminDataset,
  getCachedAdminDataset,
} from '@/lib/cache/admin-data-store';
import { adminAuthService } from '@/modules/auth/auth.service';
import { AdminLoginForm } from '@/components/admin/AdminLoginForm';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { isSupabaseConfigured, ENV } from '@/config/env';
import {
  downloadQrBatchZip,
  downloadSingleQrPng,
  QrExportFormat,
  QrPrintableTarget,
  StickerStyle,
} from '@/lib/utils/qr-export';
import {
  Printer,
  Users,
  ChevronDown,
  CheckSquare,
  Square,
  Download,
  FolderArchive,
  Ruler,
  Loader2,
  Sticker,
  FileText,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';

const ENCUESTA_QR_ITEM: QrPrintableTarget = {
  id: 'encuesta-experiencia-standalone',
  codigoSlug: 'encuesta-experiencia',
  nombre: 'Encuesta de Experiencia',
  tipo: 'encuesta',
};

function chunkArray<T>(items: T[], chunkSize: number): T[][] {
  const pages: T[][] = [];
  for (let i = 0; i < items.length; i += chunkSize) {
    pages.push(items.slice(i, i + chunkSize));
  }
  return pages;
}

export default function QrCenterPage() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [asesores, setAsesores] = useState<Asesor[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [exportFormat, setExportFormat] = useState<QrExportFormat>('card-9x11');
  const [includeBorderOnExport, setIncludeBorderOnExport] = useState(true);
  const [stickerStyle, setStickerStyle] = useState<StickerStyle>('question-qr');
  const [isExportingBatch, setIsExportingBatch] = useState(false);
  const [exportingSingleId, setExportingSingleId] = useState<string | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [baseUrl, setBaseUrl] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const svgRefs = useRef<Record<string, SVGSVGElement | null>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const isDbLive = isSupabaseConfigured();
  const isStickerMode = exportFormat === 'sticker-62mm';

  useEffect(() => {
    setIsAuthenticated(adminAuthService.isAuthenticated());
    if (typeof window !== 'undefined') {
      setBaseUrl(window.location.origin);
    }
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadData = useCallback(async (forceRefresh = false) => {
    const cached = !forceRefresh ? getCachedAdminDataset() : null;
    if (cached) {
      setAsesores(cached.asesores.filter((a) => a.activo));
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
      setAsesores(dataset.asesores.filter((a) => a.activo));
    } catch {
      setLoadError(
        'No se pudieron cargar los códigos QR desde la base de datos. Intenta de nuevo.'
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

  const printableTargets: QrPrintableTarget[] = useMemo(() => {
    return [...asesores, ENCUESTA_QR_ITEM];
  }, [asesores]);

  const handleLogout = () => {
    adminAuthService.logout();
    setIsAuthenticated(false);
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedIds.length === printableTargets.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(printableTargets.map((item) => item.id));
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const itemsToPrint = useMemo(() => {
    return printableTargets.filter((item) => selectedIds.includes(item.id));
  }, [printableTargets, selectedIds]);

  const printPages = useMemo(() => {
    return chunkArray(itemsToPrint, 4);
  }, [itemsToPrint]);

  const getQrUrl = (item: QrPrintableTarget): string => {
    if (!baseUrl) return 'https://interelectricos.com';
    if (item.tipo === 'encuesta') {
      return `${baseUrl}/encuesta`;
    }
    return `${baseUrl}/calificar?asesor=${encodeURIComponent(item.codigoSlug)}`;
  };

  const handleDownloadSingle = async (item: QrPrintableTarget) => {
    const svgEl = svgRefs.current[item.id];
    if (!svgEl) return;

    setExportingSingleId(item.id);
    try {
      await downloadSingleQrPng({
        asesor: item,
        svgElement: svgEl,
        includeDashedBorder: includeBorderOnExport,
        stickerStyle,
        format: exportFormat,
      });
    } catch (err) {
      alert(err instanceof Error ? err.message : 'No se pudo generar la imagen PNG.');
    } finally {
      setExportingSingleId(null);
    }
  };

  const handleDownloadBatch = async () => {
    if (itemsToPrint.length === 0) return;

    const items = itemsToPrint
      .map((asesor) => ({
        asesor,
        svgElement: svgRefs.current[asesor.id],
      }))
      .filter(
        (item): item is { asesor: QrPrintableTarget; svgElement: SVGSVGElement } =>
          Boolean(item.svgElement)
      );

    if (items.length === 0) return;

    setIsExportingBatch(true);
    try {
      await downloadQrBatchZip(items, includeBorderOnExport, exportFormat, stickerStyle);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'No se pudo generar el archivo comprimido.');
    } finally {
      setIsExportingBatch(false);
    }
  };

  if (isAuthenticated === null) return <div className="min-h-screen bg-slate-950" />;
  if (!isAuthenticated) return <AdminLoginForm onSuccess={() => setIsAuthenticated(true)} />;

  return (
    <div className="min-h-screen bg-slate-100/70 print:bg-white text-slate-900 flex flex-col font-sans">
      {/* Regla dinámica de página para rollo térmico continuo de 62mm (sin márgenes extra) */}
      {isStickerMode && (
        <style>{`
          @media print {
            @page {
              size: 58mm ${
                stickerStyle === 'full-logo'
                  ? '75mm'
                  : stickerStyle === 'question-qr'
                  ? '66mm'
                  : '58mm'
              };
              margin: 0mm;
            }
          }
        `}</style>
      )}

      <AdminHeader
        onLogout={handleLogout}
        isDbLive={isDbLive}
        totalAsesores={asesores.length}
      />

      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8 flex-1 print:p-0 print:m-0 print:max-w-none">
        {/* Cabecera y Botones de Acción */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5 print:hidden">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Centro de Fichas QR para Mostrador y Ventanilla
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Elige entre ficha completa en hoja Carta (9 × 11 cm) o pegatina térmica de solo QR para rollo de 62 mm.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => void loadData(true)}
              disabled={isLoading || isRefreshing}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition shadow-xs disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>{isRefreshing ? 'Actualizando...' : 'Actualizar'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadBatch}
              disabled={itemsToPrint.length === 0 || isExportingBatch}
              className={`px-4 py-2.5 text-sm font-bold rounded-xl flex items-center justify-center gap-2 transition shadow-xs cursor-pointer ${
                itemsToPrint.length === 0 || isExportingBatch
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-slate-900 hover:bg-slate-800 active:scale-95 text-white'
              }`}
            >
              {isExportingBatch ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#f2e205]" />
                  <span>Generando...</span>
                </>
              ) : itemsToPrint.length <= 1 ? (
                <>
                  <Download className="w-4 h-4 text-[#f2e205]" />
                  <span>Descargar PNG ({itemsToPrint.length})</span>
                </>
              ) : (
                <>
                  <FolderArchive className="w-4 h-4 text-[#f2e205]" />
                  <span>Descargar ZIP ({itemsToPrint.length} PNG)</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handlePrint}
              disabled={itemsToPrint.length === 0}
              className={`px-5 py-2.5 text-sm font-black rounded-xl flex items-center justify-center gap-2 transition shadow-xs cursor-pointer ${
                itemsToPrint.length === 0
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-[#f2e205] hover:bg-[#e5d604] active:scale-95 text-slate-950'
              }`}
            >
              <Printer className="w-4 h-4" />
              <span>
                Imprimir {itemsToPrint.length}{' '}
                {isStickerMode
                  ? itemsToPrint.length === 1
                    ? 'Pegatina'
                    : 'Pegatinas'
                  : itemsToPrint.length === 1
                  ? 'Ficha'
                  : 'Fichas'}
              </span>
            </button>
          </div>
        </div>

        {/* Selector de Modo de Impresión / Exportación (Ficha Carta 9x11 vs Pegatina 62mm) */}
        {loadError && (
          <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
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

        <div className="bg-white p-1.5 rounded-2xl border border-slate-200/90 shadow-2xs mb-4 inline-flex flex-wrap gap-1.5 print:hidden">
          <button
            type="button"
            onClick={() => setExportFormat('card-9x11')}
            className={`px-4 py-2 rounded-xl text-sm font-extrabold flex items-center gap-2 transition cursor-pointer ${
              !isStickerMode
                ? 'bg-slate-950 text-[#f2e205] shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Ficha Completa (9 × 11 cm · Carta)</span>
          </button>

          <button
            type="button"
            onClick={() => setExportFormat('sticker-62mm')}
            className={`px-4 py-2 rounded-xl text-sm font-extrabold flex items-center gap-2 transition cursor-pointer ${
              isStickerMode
                ? 'bg-slate-950 text-[#f2e205] shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Sticker className="w-4 h-4" />
            <span>Pegatina Térmica (Rollo 62 mm)</span>
          </button>
        </div>

        {/* Barra de Selección y Configuración */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs mb-6 flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between print:hidden">
          {/* Menú Desplegable Asesores, Ventanilla y Encuesta */}
          <div className="flex-1 flex flex-col relative" ref={dropdownRef}>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-slate-400" />
              <span>Códigos QR ({selectedIds.length} seleccionados)</span>
            </span>
            <button
              type="button"
              onClick={() => setIsDropdownOpen((prev) => !prev)}
              className="w-full bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 flex items-center justify-between transition cursor-pointer text-left"
            >
              <span className="truncate">
                {isLoading && asesores.length === 0
                  ? 'Cargando asesores y códigos QR...'
                  : selectedIds.length === 0
                  ? 'Selecciona uno o más códigos QR...'
                  : selectedIds.length === printableTargets.length
                  ? 'Todos seleccionados'
                  : `${selectedIds.length} de ${printableTargets.length} seleccionados`}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                  isDropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {isDropdownOpen && (
              <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 p-2 flex flex-col gap-1 max-h-72 overflow-y-auto animate-fadeIn">
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="w-full px-3 py-2 rounded-xl text-sm font-bold text-slate-800 hover:bg-slate-100 flex items-center gap-2 transition cursor-pointer border-b border-slate-100"
                >
                  {selectedIds.length === printableTargets.length ? (
                    <CheckSquare className="w-4 h-4 text-slate-900 fill-[#f2e205]" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400" />
                  )}
                  <span>Seleccionar Todos ({printableTargets.length})</span>
                </button>

                {printableTargets.map((item) => {
                  const isSelected = selectedIds.includes(item.id);
                  const isPunto = item.tipo === 'punto_atencion';
                  const isEncuesta = item.tipo === 'encuesta';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleToggleSelect(item.id)}
                      className={`w-full px-3 py-2 rounded-xl text-sm flex items-center justify-between transition cursor-pointer ${
                        isEncuesta ? 'mt-1 pt-2 border-t border-slate-100' : ''
                      } ${
                        isSelected
                          ? 'bg-amber-50/70 text-slate-900 font-bold'
                          : 'text-slate-600 hover:bg-slate-50 font-medium'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            isSelected
                              ? isEncuesta
                                ? 'bg-emerald-600'
                                : isPunto
                                ? 'bg-blue-600'
                                : 'bg-slate-950'
                              : 'bg-slate-300'
                          }`}
                        />
                        <span className="truncate">{item.nombre}</span>
                        {isPunto && (
                          <span className="text-[9px] font-bold uppercase bg-blue-50 text-blue-700 border border-blue-200 px-1.5 py-0.2 rounded shrink-0">
                            Ventanilla
                          </span>
                        )}
                        {isEncuesta && (
                          <span className="text-[9px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 px-1.5 py-0.2 rounded shrink-0">
                            Encuesta
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono shrink-0">
                        {isEncuesta ? '/encuesta' : `/${item.codigoSlug}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Toggle o selector específico según el modo */}
          {!isStickerMode ? (
            <label className="flex items-center gap-2.5 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 cursor-pointer select-none hover:border-slate-300 transition shrink-0">
              <input
                type="checkbox"
                checked={includeBorderOnExport}
                onChange={(e) => setIncludeBorderOnExport(e.target.checked)}
                className="w-4 h-4 accent-slate-900 rounded cursor-pointer"
              />
              <div className="flex flex-col leading-tight">
                <span className="text-sm font-bold text-slate-800">Borde punteado en PNG</span>
                <span className="text-xs text-slate-500">Guía de corte para papel</span>
              </div>
            </label>
          ) : (
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 shrink-0">
              <div className="flex flex-col leading-tight">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Contenido de Pegatina
                </span>
                <select
                  value={stickerStyle}
                  onChange={(e) => setStickerStyle(e.target.value as StickerStyle)}
                  className="bg-transparent text-sm font-bold text-slate-900 focus:outline-none cursor-pointer"
                >
                  <option value="question-qr">Pregunta + QR (5.8 × 6.6 cm)</option>
                  <option value="full-logo">Logo + Pregunta + QR (5.8 × 7.5 cm)</option>
                  <option value="qr-only">Solo QR (5.8 × 5.8 cm)</option>
                </select>
              </div>
            </div>
          )}

          {/* Especificación Fija de Impresión */}
          <div className="flex items-center gap-2.5 bg-amber-50/60 border border-amber-200/70 rounded-xl px-3.5 py-2.5 shrink-0">
            <Ruler className="w-4 h-4 text-slate-700 shrink-0" />
            <div className="flex flex-col leading-tight">
              <span className="text-sm font-black text-slate-900">
                {isStickerMode
                  ? stickerStyle === 'full-logo'
                    ? 'Rollo 62 mm · 5.8 × 7.5 cm (sin margen)'
                    : stickerStyle === 'question-qr'
                    ? 'Rollo 62 mm · 5.8 × 6.6 cm (sin margen)'
                    : 'Rollo 62 mm · 5.8 × 5.8 cm (sin margen)'
                  : 'Estándar: 9 × 11 cm'}
              </span>
              <span className="text-xs text-slate-600">
                {isStickerMode
                  ? `QR 58 mm de borde a borde · ${itemsToPrint.length} etiqueta${itemsToPrint.length !== 1 ? 's' : ''}`
                  : `Vertical · Máx. 4 por hoja (${printPages.length} ${printPages.length === 1 ? 'hoja' : 'hojas'})`}
              </span>
            </div>
          </div>
        </div>

        {/* Vista Previa y Páginas de Impresión */}
        {itemsToPrint.length === 0 ? (
          <div className="text-center py-16 text-slate-400 bg-white rounded-3xl border border-slate-200 print:hidden">
            <Users className="w-10 h-10 mx-auto text-slate-300 mb-2" />
            <p className="text-sm font-bold text-slate-700">Selecciona los códigos QR que deseas generar</p>
            <p className="text-xs text-slate-400 mt-1">
              Abre el selector de arriba y marca los asesores, Ventanilla o la Encuesta de Experiencia que necesites imprimir o descargar.
            </p>
          </div>
        ) : isStickerMode ? (
          /* MODO PEGATINA 62mm: Logo B/N + Pregunta opcional + QR (54mm) + ID en negro puro */
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 print:block">
            {itemsToPrint.map((item) => {
              const isPunto = item.tipo === 'punto_atencion';
              const isEncuesta = item.tipo === 'encuesta';
              const qrUrl = getQrUrl(item);
              const isDownloadingThis = exportingSingleId === item.id;

              const stickerHeightClass =
                stickerStyle === 'full-logo'
                  ? 'print:h-[75mm]'
                  : stickerStyle === 'question-qr'
                  ? 'print:h-[66mm]'
                  : 'print:h-[58mm]';

              return (
                <div
                  key={item.id}
                  className={`w-full flex flex-col items-center gap-2 print:w-[58mm] print:gap-0 print:break-after-page last:print:break-after-auto print:break-inside-avoid ${stickerHeightClass}`}
                >
                  {/* Etiqueta 58mm sin márgenes, subtítulo ni ID */}
                  <div
                    className={`w-full max-w-[228px] print:max-w-none print:w-[58mm] bg-white rounded-xl print:rounded-none border border-slate-300 print:border-0 p-1 print:p-0 flex flex-col items-center justify-between text-center shadow-xs print:shadow-none box-border ${stickerHeightClass} ${
                      stickerStyle === 'question-qr'
                        ? 'gap-1.5 print:gap-[2mm]'
                        : stickerStyle === 'full-logo'
                        ? 'gap-1.5 print:gap-[1.5mm]'
                        : 'gap-0'
                    }`}
                  >
                    {stickerStyle !== 'qr-only' && (
                      <div className="flex flex-col items-center w-full">
                        {stickerStyle === 'full-logo' && (
                          <>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src="/images/logo-interelectricos-sticker-bw.png"
                              alt={ENV.companyName}
                              className="w-[78%] h-auto object-contain mb-1.5 print:mb-[1.5mm]"
                            />
                          </>
                        )}
                        <h3 className="w-full font-black text-black tracking-tight leading-none whitespace-nowrap text-[15px] print:text-[12pt]">
                          {isEncuesta
                            ? '¡Tu opinión nos importa!'
                            : isPunto
                            ? '¿Cómo fue tu entrega hoy?'
                            : '¿Cómo fue tu atención hoy?'}
                        </h3>
                      </div>
                    )}

                    <QRCodeSVG
                      ref={(el) => {
                        svgRefs.current[item.id] = el;
                      }}
                      value={qrUrl}
                      size={220}
                      level="M"
                      fgColor="#000000"
                      bgColor="#FFFFFF"
                      includeMargin={false}
                      className="w-full h-auto aspect-square print:w-[58mm] print:h-[58mm]"
                    />
                  </div>

                  {/* Acción rápida individual */}
                  <button
                    type="button"
                    onClick={() => handleDownloadSingle(item)}
                    disabled={isDownloadingThis || isExportingBatch}
                    className="w-full max-w-[234px] py-2 px-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 hover:text-slate-950 text-xs font-semibold flex items-center justify-center gap-1.5 transition shadow-2xs cursor-pointer print:hidden disabled:opacity-50"
                  >
                    {isDownloadingThis ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-500" />
                        <span>Descargando...</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-3.5 h-3.5 text-slate-500" />
                        <span>Descargar Pegatina PNG</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          /* MODO FICHA COMPLETA CARTA: 90mm x 110mm, máx. 4 por hoja vertical */
          <div className="flex flex-col gap-6 print:gap-0">
            {printPages.map((pageGroup, pageIdx) => (
              <section
                key={`qr-page-${pageIdx}`}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 print:grid-cols-2 print:gap-x-[6mm] print:gap-y-[8mm] print:justify-items-center print:content-start print:break-after-page last:print:break-after-auto"
              >
                {pageGroup.map((item) => {
                  const isPunto = item.tipo === 'punto_atencion';
                  const isEncuesta = item.tipo === 'encuesta';
                  const qrUrl = getQrUrl(item);
                  const isDownloadingThis = exportingSingleId === item.id;

                  return (
                    <div
                      key={item.id}
                      className="w-full flex flex-col items-center gap-2 print:w-auto print:gap-0 print:break-inside-avoid print:page-break-inside-avoid"
                    >
                      {/* Ficha Física Estándar: Exactamente 90mm x 110mm al imprimir */}
                      <div className="w-full max-w-[260px] print:max-w-none print:w-[90mm] print:h-[110mm] bg-white rounded-2xl border-2 border-dashed border-slate-400 print:border-slate-500 p-4 print:p-[3.5mm] flex flex-col items-center justify-center gap-2.5 print:gap-[2.5mm] text-center shadow-xs print:shadow-none transition box-border">
                        {/* Cabecera */}
                        <div className="flex flex-col items-center w-full">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src="/images/logo-interelectricos-light.png"
                            alt={ENV.companyName}
                            className="object-contain h-10 mb-1.5 print:h-[11.5mm] print:mb-[1.5mm]"
                          />
                          <h3 className="font-black text-slate-900 tracking-tight leading-tight whitespace-nowrap text-[15px] print:text-[12.5pt]">
                            {isEncuesta
                              ? '¡Tu opinión nos importa!'
                              : isPunto
                              ? '¿Cómo fue tu entrega hoy?'
                              : '¿Cómo fue tu atención hoy?'}
                          </h3>
                          <p className="text-slate-600 font-semibold leading-tight text-xs mt-0.5 print:text-[9pt] print:mt-[0.5mm]">
                            {isEncuesta
                              ? 'Escanea y ayúdanos a mejorar'
                              : 'Escanea con tu celular y califica'}
                          </p>
                        </div>

                        {/* QR Vectorial Centrado Simétrico (66mm x 66mm en impresión, sin ID) */}
                        <div className="p-2.5 print:p-[2.5mm] bg-white rounded-xl border border-slate-200/90 flex items-center justify-center">
                          <QRCodeSVG
                            ref={(el) => {
                              svgRefs.current[item.id] = el;
                            }}
                            value={qrUrl}
                            size={204}
                            level="H"
                            includeMargin={false}
                            className="w-[198px] h-[198px] print:w-[66mm] print:h-[66mm]"
                          />
                        </div>
                      </div>

                      {/* Acción rápida individual (solo visible en pantalla) */}
                      <button
                        type="button"
                        onClick={() => handleDownloadSingle(item)}
                        disabled={isDownloadingThis || isExportingBatch}
                        className="w-full max-w-[260px] py-2 px-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 hover:text-slate-950 text-xs font-semibold flex items-center justify-center gap-1.5 transition shadow-2xs cursor-pointer print:hidden disabled:opacity-50"
                      >
                        {isDownloadingThis ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-500" />
                            <span>Descargando...</span>
                          </>
                        ) : (
                          <>
                            <Download className="w-3.5 h-3.5 text-slate-500" />
                            <span>Descargar PNG</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </section>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
