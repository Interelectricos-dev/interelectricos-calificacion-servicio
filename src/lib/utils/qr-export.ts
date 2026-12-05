import { createZipBlob, ZipFileEntry } from './zip';

export type QrTargetKind = 'asesor' | 'punto_atencion' | 'encuesta';

export interface QrPrintableTarget {
  id: string;
  codigoSlug: string;
  nombre: string;
  tipo: QrTargetKind;
}

/**
 * Renderizador de Fichas QR en PNG de Alta Resolución (300 DPI)
 * Opera 100% en cliente mediante HTML5 Canvas y SVG vectorial para nitidez de imprenta.
 */

const CARD_WIDTH = 1063;          // 9.0 cm @ 300 DPI
const CARD_HEIGHT = 1300;         // 11.0 cm @ 300 DPI
const STICKER_WIDTH = 685;        // 5.8 cm (área imprimible neta de rollo 62 mm, sin márgenes extra)
const STICKER_HEIGHT_COMPACT = 732;  // 6.2 cm @ 300 DPI (solo QR + ID, sin márgenes)
const STICKER_HEIGHT_Q_ONLY = 780;   // 6.6 cm @ 300 DPI (Pregunta 1 línea + QR full-width, sin márgenes)
const STICKER_HEIGHT_FULL = 1040;    // 8.8 cm @ 300 DPI (Logo B/N + Pregunta 1 línea + Subtítulo + QR + ID, sin márgenes)

export type QrExportFormat = 'card-9x11' | 'sticker-62mm';
export type StickerStyle = 'question-qr' | 'full-logo' | 'qr-only';

export interface RenderQrCardOptions {
  asesor: QrPrintableTarget;
  svgElement: SVGSVGElement;
  format?: QrExportFormat;
  includeDashedBorder?: boolean;
  stickerStyle?: StickerStyle;
  logoSrc?: string;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

async function svgElementToImage(svgElement: SVGSVGElement, targetSize: number): Promise<HTMLImageElement> {
  const cloned = svgElement.cloneNode(true) as SVGSVGElement;
  cloned.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  cloned.setAttribute('width', String(targetSize));
  cloned.setAttribute('height', String(targetSize));

  const serializer = new XMLSerializer();
  const svgString = serializer.serializeToString(cloned);
  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const blobUrl = URL.createObjectURL(svgBlob);

  try {
    return await loadImage(blobUrl);
  } finally {
    URL.revokeObjectURL(blobUrl);
  }
}

function fitSingleLineFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  startSize: number,
  weight = '900'
): number {
  let size = startSize;
  while (size > 20) {
    ctx.font = `${weight} ${size}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    if (ctx.measureText(text).width <= maxWidth) {
      return size;
    }
    size -= 1;
  }
  return size;
}

export async function renderQrStickerToPngBlob({
  asesor,
  svgElement,
  stickerStyle = 'question-qr',
}: Pick<RenderQrCardOptions, 'asesor' | 'svgElement' | 'stickerStyle'>): Promise<Blob> {
  const height =
    stickerStyle === 'full-logo'
      ? STICKER_HEIGHT_FULL
      : stickerStyle === 'question-qr'
      ? STICKER_HEIGHT_Q_ONLY
      : STICKER_HEIGHT_COMPACT;

  const canvas = document.createElement('canvas');
  canvas.width = STICKER_WIDTH;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el lienzo para generar la pegatina.');
  }

  // Fondo blanco puro para impresión térmica sin márgenes internos
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, STICKER_WIDTH, height);

  const isPunto = asesor.tipo === 'punto_atencion';
  const isEncuesta = asesor.tipo === 'encuesta';
  const singleLineTitle = isEncuesta
    ? '¡Tu opinión nos importa!'
    : isPunto
    ? '¿Cómo fue tu entrega hoy?'
    : '¿Cómo fue tu atención hoy?';

  const qrSize = STICKER_WIDTH; // 685x685 px (ocupa el 100% del ancho útil, cero márgenes)

  if (stickerStyle === 'question-qr') {
    // 1. Pregunta en 1 sola línea ocupando todo el ancho disponible
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000000';
    const titleFont = fitSingleLineFontSize(ctx, singleLineTitle, STICKER_WIDTH - 4, 54, '900');
    ctx.font = `900 ${titleFont}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    ctx.fillText(singleLineTitle, STICKER_WIDTH / 2, 62);

    // 2. QR de borde a borde debajo (y = 95 -> 780)
    const qrImg = await svgElementToImage(svgElement, qrSize);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(qrImg, 0, height - qrSize, qrSize, qrSize);
    ctx.imageSmoothingEnabled = true;
  } else {
    let qrY = 0;

    if (stickerStyle === 'full-logo') {
      // 1. Logo monocromático ocupando el 100% del ancho
      try {
        const bwLogo = await loadImage('/images/logo-interelectricos-bw.png');
        const ratio = STICKER_WIDTH / bwLogo.naturalWidth;
        const drawW = STICKER_WIDTH;
        const drawH = Math.round(bwLogo.naturalHeight * ratio);
        ctx.drawImage(bwLogo, 0, 0, drawW, drawH);
      } catch {
        ctx.fillStyle = '#000000';
        ctx.font = '900 44px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('INTERELÉCTRICOS', STICKER_WIDTH / 2, 82);
      }

      // 2. Pregunta en 1 sola línea a todo el ancho
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000000';
      const titleFont = fitSingleLineFontSize(ctx, singleLineTitle, STICKER_WIDTH - 4, 54, '900');
      ctx.font = `900 ${titleFont}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
      ctx.fillText(singleLineTitle, STICKER_WIDTH / 2, 206);

      // 3. Subtítulo en 1 sola línea a todo el ancho
      const subtitleText = isEncuesta
        ? 'Escanea y ayúdanos a mejorar'
        : 'Escanea con tu celular y califica';
      const subFont = fitSingleLineFontSize(ctx, subtitleText, STICKER_WIDTH - 4, 38, '700');
      ctx.font = `700 ${subFont}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
      ctx.fillText(subtitleText, STICKER_WIDTH / 2, 260);

      qrY = 290;
    }

    // QR ocupando el 100% del ancho
    const qrImg = await svgElementToImage(svgElement, qrSize);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(qrImg, 0, qrY, qrSize, qrSize);
    ctx.imageSmoothingEnabled = true;

    // Texto ID en negro puro pegado debajo del QR
    const label = `ID: ${asesor.codigoSlug}`;
    const idFont = fitSingleLineFontSize(ctx, label, STICKER_WIDTH - 4, 34, '800');
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000000';
    ctx.font = `800 ${idFont}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
    ctx.fillText(label, STICKER_WIDTH / 2, qrY + qrSize + 40);
  }

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Error al codificar la imagen PNG de la pegatina.'));
        return;
      }
      resolve(blob);
    }, 'image/png');
  });
}

export async function renderQrCardToPngBlob({
  asesor,
  svgElement,
  format = 'card-9x11',
  includeDashedBorder = true,
  stickerStyle = 'question-qr',
  logoSrc = '/images/logo-interelectricos.png',
}: RenderQrCardOptions): Promise<Blob> {
  if (format === 'sticker-62mm') {
    return renderQrStickerToPngBlob({ asesor, svgElement, stickerStyle });
  }
  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el lienzo para generar la imagen.');
  }

  // 1. Fondo blanco limpio
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  // 2. Borde punteado opcional de recorte
  if (includeDashedBorder) {
    ctx.save();
    drawRoundedRect(ctx, 20, 20, CARD_WIDTH - 40, CARD_HEIGHT - 40, 44);
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 4;
    ctx.setLineDash([18, 14]);
    ctx.stroke();
    ctx.restore();
  }

  // 3. Logotipo corporativo centrado
  try {
    const logoImg = await loadImage(logoSrc);
    const maxLogoH = 98;
    const maxLogoW = 700;
    const ratio = Math.min(maxLogoW / logoImg.naturalWidth, maxLogoH / logoImg.naturalHeight);
    const drawW = logoImg.naturalWidth * ratio;
    const drawH = logoImg.naturalHeight * ratio;
    const drawX = (CARD_WIDTH - drawW) / 2;
    ctx.drawImage(logoImg, drawX, 58, drawW, drawH);
  } catch {
    // Fallback de texto si el logo no carga
    ctx.fillStyle = '#0F172A';
    ctx.font = '900 44px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('INTERELÉCTRICOS', CARD_WIDTH / 2, 120);
  }

  const isPunto = asesor.tipo === 'punto_atencion';
  const isEncuesta = asesor.tipo === 'encuesta';
  const titleText = isEncuesta
    ? '¡Tu opinión nos importa!'
    : isPunto
    ? '¿Cómo fue la entrega de tu pedido?'
    : '¿Cómo fue tu atención hoy?';
  const subtitleText = isEncuesta
    ? 'Escanea y ayúdanos a mejorar'
    : isPunto
    ? 'Escanea con tu celular y califica tu entrega'
    : 'Escanea con tu celular y califica';

  // 4. Título principal más grande y llamativo
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0F172A';
  ctx.font = `900 ${isPunto ? 46 : 56}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.fillText(titleText, CARD_WIDTH / 2, 222);

  // 5. Subtítulo más legible
  ctx.fillStyle = '#475569';
  ctx.font = '700 34px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(subtitleText, CARD_WIDTH / 2, 268);

  // 6. Marco sutil del QR
  const boxX = 91;
  const boxY = 304;
  const boxW = 881;
  const boxH = 928;
  ctx.save();
  drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 32);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  // 7. Código QR rasterizado desde SVG a alta resolución (790x790 px)
  const qrSize = 790;
  const qrImg = await svgElementToImage(svgElement, qrSize);
  const qrX = (CARD_WIDTH - qrSize) / 2;
  const qrY = 336;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
  ctx.imageSmoothingEnabled = true;

  // 8. Identificador del asesor o punto debajo del QR
  ctx.textAlign = 'center';
  ctx.fillStyle = '#475569';
  ctx.font = '700 28px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.fillText(`ID: ${asesor.codigoSlug}`, CARD_WIDTH / 2, 1188);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Error al codificar la imagen PNG.'));
        return;
      }
      resolve(blob);
    }, 'image/png');
  });
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadSingleQrPng(options: RenderQrCardOptions) {
  const blob = await renderQrCardToPngBlob(options);
  const prefix = options.format === 'sticker-62mm' ? 'qr-pegatina-62mm' : 'qr';
  triggerBlobDownload(blob, `${prefix}-${options.asesor.codigoSlug}.png`);
}

export async function downloadQrBatchZip(
  items: Array<{ asesor: QrPrintableTarget; svgElement: SVGSVGElement }>,
  includeDashedBorder = true,
  format: QrExportFormat = 'card-9x11',
  stickerStyle: StickerStyle = 'question-qr'
) {
  if (items.length === 0) return;

  if (items.length === 1) {
    await downloadSingleQrPng({
      asesor: items[0].asesor,
      svgElement: items[0].svgElement,
      includeDashedBorder,
      stickerStyle,
      format,
    });
    return;
  }

  const filePrefix = format === 'sticker-62mm' ? 'qr-pegatina-62mm' : 'qr';
  const entries: ZipFileEntry[] = [];
  for (const item of items) {
    const pngBlob = await renderQrCardToPngBlob({
      asesor: item.asesor,
      svgElement: item.svgElement,
      includeDashedBorder,
      stickerStyle,
      format,
    });
    const buffer = await pngBlob.arrayBuffer();
    entries.push({
      name: `${filePrefix}-${item.asesor.codigoSlug}.png`,
      data: new Uint8Array(buffer),
    });
  }

  const zipBlob = createZipBlob(entries);
  const dateStamp = new Date().toISOString().slice(0, 10);
  const zipName =
    format === 'sticker-62mm'
      ? `pegatinas_qr_62mm_${dateStamp}.zip`
      : `fichas_qr_interelectricos_${dateStamp}.zip`;
  triggerBlobDownload(zipBlob, zipName);
}
