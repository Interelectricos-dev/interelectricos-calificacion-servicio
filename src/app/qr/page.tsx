'use client';

import React, { useEffect, useState, useTransition, useMemo, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Asesor, asesorService } from '@/modules/asesores';
import { adminAuthService } from '@/modules/auth/auth.service';
import { AdminLoginForm } from '@/components/admin/AdminLoginForm';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { isSupabaseConfigured, ENV } from '@/config/env';
import { downloadQrBatchZip, downloadSingleQrPng } from '@/lib/utils/qr-export';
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
} from 'lucide-react';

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
  const [includeBorderOnExport, setIncludeBorderOnExport] = useState(true);
  const [isExportingBatch, setIsExportingBatch] = useState(false);
  const [exportingSingleId, setExportingSingleId] = useState<string | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [baseUrl, setBaseUrl] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const svgRefs = useRef<Record<string, SVGSVGElement | null>>({});
  const [, startTransition] = useTransition();

  const isDbLive = isSupabaseConfigured();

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

  useEffect(() => {
    if (isAuthenticated) {
      asesorService.getAllAsesores().then((data) => {
        startTransition(() => {
          setAsesores(data);
          setSelectedIds(data.filter((a) => a.activo).map((a) => a.id));
        });
      });
    }
  }, [isAuthenticated]);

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
    if (selectedIds.length === asesores.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(asesores.map((a) => a.id));
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const asesoresToPrint = useMemo(() => {
    return asesores.filter((a) => selectedIds.includes(a.id));
  }, [asesores, selectedIds]);

  const printPages = useMemo(() => {
    return chunkArray(asesoresToPrint, 4);
  }, [asesoresToPrint]);

  const handleDownloadSingle = async (asesor: Asesor) => {
    const svgEl = svgRefs.current[asesor.id];
    if (!svgEl) return;

    setExportingSingleId(asesor.id);
    try {
      await downloadSingleQrPng({
        asesor,
        svgElement: svgEl,
        includeDashedBorder: includeBorderOnExport,
      });
    } catch (err) {
      alert(err instanceof Error ? err.message : 'No se pudo generar la imagen PNG.');
    } finally {
      setExportingSingleId(null);
    }
  };

  const handleDownloadBatch = async () => {
    if (asesoresToPrint.length === 0) return;

    const items = asesoresToPrint
      .map((asesor) => ({
        asesor,
        svgElement: svgRefs.current[asesor.id],
      }))
      .filter((item): item is { asesor: Asesor; svgElement: SVGSVGElement } => Boolean(item.svgElement));

    if (items.length === 0) return;

    setIsExportingBatch(true);
    try {
      await downloadQrBatchZip(items, includeBorderOnExport);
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
      <AdminHeader
        onLogout={handleLogout}
        isDbLive={isDbLive}
        totalAsesores={asesores.length}
      />

      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8 flex-1 print:p-0 print:m-0 print:max-w-none">
        {/* Cabecera y Botones de Acción (Descarga ZIP/PNG + Impresión Directa) */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5 print:hidden">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Centro de Fichas QR para Mostrador y Ventanilla
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Imprime en tamaño oficial estandarizado (9 × 11 cm) o descarga las imágenes PNG en alta resolución (300 DPI).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleDownloadBatch}
              disabled={asesoresToPrint.length === 0 || isExportingBatch}
              className={`px-4 py-2.5 text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition shadow-xs cursor-pointer ${
                asesoresToPrint.length === 0 || isExportingBatch
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-slate-900 hover:bg-slate-800 active:scale-95 text-white'
              }`}
            >
              {isExportingBatch ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#f2e205]" />
                  <span>Generando...</span>
                </>
              ) : asesoresToPrint.length <= 1 ? (
                <>
                  <Download className="w-4 h-4 text-[#f2e205]" />
                  <span>Descargar PNG ({asesoresToPrint.length})</span>
                </>
              ) : (
                <>
                  <FolderArchive className="w-4 h-4 text-[#f2e205]" />
                  <span>Descargar ZIP ({asesoresToPrint.length} PNG)</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handlePrint}
              disabled={asesoresToPrint.length === 0}
              className={`px-5 py-2.5 text-xs font-black rounded-xl flex items-center justify-center gap-2 transition shadow-xs cursor-pointer ${
                asesoresToPrint.length === 0
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-[#f2e205] hover:bg-[#e5d604] active:scale-95 text-slate-950'
              }`}
            >
              <Printer className="w-4 h-4" />
              <span>
                Imprimir {asesoresToPrint.length} Ficha{asesoresToPrint.length !== 1 ? 's' : ''}
              </span>
            </button>
          </div>
        </div>

        {/* Barra de Selección y Configuración */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs mb-6 flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between print:hidden">
          {/* Menú Desplegable Asesores y Puntos */}
          <div className="flex-1 flex flex-col relative" ref={dropdownRef}>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-slate-400" />
              <span>Asesores y Puntos ({selectedIds.length} seleccionados)</span>
            </span>
            <button
              type="button"
              onClick={() => setIsDropdownOpen((prev) => !prev)}
              className="w-full bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-900 flex items-center justify-between transition cursor-pointer text-left"
            >
              <span className="truncate">
                {selectedIds.length === 0
                  ? 'Ningún registro seleccionado'
                  : selectedIds.length === asesores.length
                  ? 'Todos seleccionados'
                  : `${selectedIds.length} de ${asesores.length} seleccionados`}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                  isDropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {isDropdownOpen && (
              <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 p-2 flex flex-col gap-1 max-h-64 overflow-y-auto animate-fadeIn">
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="w-full px-3 py-2 rounded-xl text-xs font-bold text-slate-800 hover:bg-slate-100 flex items-center gap-2 transition cursor-pointer border-b border-slate-100"
                >
                  {selectedIds.length === asesores.length ? (
                    <CheckSquare className="w-4 h-4 text-slate-900 fill-[#f2e205]" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400" />
                  )}
                  <span>Seleccionar Todos ({asesores.length})</span>
                </button>

                {asesores.map((asesor) => {
                  const isSelected = selectedIds.includes(asesor.id);
                  const isPunto = asesor.tipo === 'punto_atencion';
                  return (
                    <button
                      key={asesor.id}
                      type="button"
                      onClick={() => handleToggleSelect(asesor.id)}
                      className={`w-full px-3 py-1.5 rounded-xl text-xs flex items-center justify-between transition cursor-pointer ${
                        isSelected
                          ? 'bg-amber-50/70 text-slate-900 font-bold'
                          : 'text-slate-600 hover:bg-slate-50 font-medium'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            isSelected ? (isPunto ? 'bg-blue-600' : 'bg-slate-950') : 'bg-slate-300'
                          }`}
                        />
                        <span className="truncate">{asesor.nombre}</span>
                        {isPunto && (
                          <span className="text-[9px] font-bold uppercase bg-blue-50 text-blue-700 border border-blue-200 px-1.5 py-0.2 rounded shrink-0">
                            Ventanilla
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono shrink-0">
                        /{asesor.codigoSlug}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Toggle de borde punteado para descarga PNG */}
          <label className="flex items-center gap-2.5 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 cursor-pointer select-none hover:border-slate-300 transition shrink-0">
            <input
              type="checkbox"
              checked={includeBorderOnExport}
              onChange={(e) => setIncludeBorderOnExport(e.target.checked)}
              className="w-4 h-4 accent-slate-900 rounded cursor-pointer"
            />
            <div className="flex flex-col leading-tight">
              <span className="text-xs font-bold text-slate-800">Borde punteado en PNG</span>
              <span className="text-[10px] text-slate-400">Guía de corte para papel</span>
            </div>
          </label>

          {/* Especificación Fija de Impresión */}
          <div className="flex items-center gap-2.5 bg-amber-50/60 border border-amber-200/70 rounded-xl px-3.5 py-2.5 shrink-0">
            <Ruler className="w-4 h-4 text-slate-700 shrink-0" />
            <div className="flex flex-col leading-tight">
              <span className="text-xs font-black text-slate-900">Estándar: 9 × 11 cm</span>
              <span className="text-[10px] text-slate-600">
                Vertical · Máx. 4 por hoja ({printPages.length}{' '}
                {printPages.length === 1 ? 'hoja' : 'hojas'})
              </span>
            </div>
          </div>
        </div>

        {/* Vista Previa y Páginas de Impresión (Exactamente máx. 4 fichas por hoja vertical) */}
        {asesoresToPrint.length === 0 ? (
          <div className="text-center py-16 text-slate-400 bg-white rounded-3xl border border-slate-200 print:hidden">
            <Users className="w-10 h-10 mx-auto text-slate-300 mb-2" />
            <p className="text-sm font-bold text-slate-700">Ningún registro seleccionado</p>
            <p className="text-xs text-slate-400 mt-1">
              Selecciona uno o más asesores o puntos arriba para generar o descargar las fichas.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-6 print:gap-0">
            {printPages.map((pageGroup, pageIdx) => (
              <section
                key={`qr-page-${pageIdx}`}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 print:grid-cols-2 print:gap-x-[6mm] print:gap-y-[8mm] print:justify-items-center print:content-start print:break-after-page last:print:break-after-auto"
              >
                {pageGroup.map((asesor) => {
                  const isPunto = asesor.tipo === 'punto_atencion';
                  const qrUrl = `${baseUrl}/calificar?asesor=${encodeURIComponent(asesor.codigoSlug)}`;
                  const isDownloadingThis = exportingSingleId === asesor.id;

                  return (
                    <div
                      key={asesor.id}
                      className="w-full flex flex-col items-center gap-2 print:w-auto print:gap-0 print:break-inside-avoid print:page-break-inside-avoid"
                    >
                      {/* Ficha Física Estándar: Exactamente 90mm x 110mm al imprimir */}
                      <div className="w-full max-w-[260px] print:max-w-none print:w-[90mm] print:h-[110mm] bg-white rounded-2xl border-2 border-dashed border-slate-400 print:border-slate-500 p-4 print:p-[3.5mm] flex flex-col items-center justify-center gap-2.5 print:gap-[2.5mm] text-center shadow-xs print:shadow-none transition box-border">
                        {/* Cabecera */}
                        <div className="flex flex-col items-center w-full">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src="/images/logo-interelectricos.png"
                            alt={ENV.companyName}
                            className="object-contain h-7 mb-1 print:h-[8.5mm] print:mb-[1mm]"
                          />
                          <h3 className="font-black text-slate-900 tracking-tight leading-tight text-sm print:text-[10.5pt]">
                            {isPunto ? '¿Cómo fue la entrega de tu pedido?' : '¿Cómo fue tu atención hoy?'}
                          </h3>
                          <p className="text-slate-500 font-medium leading-tight text-[11px] mt-0.5 print:text-[7.5pt] print:mt-[0.5mm]">
                            {isPunto
                              ? 'Escanea con tu celular y califica tu entrega'
                              : 'Escanea con tu celular y califica'}
                          </p>
                        </div>

                        {/* QR Vectorial Centrado (66mm x 66mm en impresión) */}
                        <div className="p-2 print:p-[2.5mm] bg-white rounded-xl border border-slate-200/90 flex flex-col items-center">
                          <QRCodeSVG
                            ref={(el) => {
                              svgRefs.current[asesor.id] = el;
                            }}
                            value={qrUrl || 'https://interelectricos.com'}
                            size={200}
                            level="H"
                            includeMargin={false}
                            className="w-[196px] h-[196px] print:w-[66mm] print:h-[66mm]"
                          />
                          <span className="text-slate-600 font-mono font-semibold text-[10px] mt-1.5 print:text-[7.5pt] print:mt-[1.5mm] leading-none">
                            ID: {asesor.codigoSlug}
                          </span>
                        </div>
                      </div>

                      {/* Acción rápida individual (solo visible en pantalla) */}
                      <button
                        type="button"
                        onClick={() => handleDownloadSingle(asesor)}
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
