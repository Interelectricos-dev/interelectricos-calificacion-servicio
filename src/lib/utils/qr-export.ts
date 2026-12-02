import { Asesor } from '@/modules/asesores';
import { createZipBlob, ZipFileEntry } from './zip';

/**
 * Renderizador de Fichas QR en PNG de Alta Resolución (300 DPI: 1063 x 1300 px = 9 x 11 cm)
 * Opera 100% en cliente mediante HTML5 Canvas y SVG vectorial para nitidez de imprenta.
 */

const CARD_WIDTH = 1063;  // 9.0 cm @ 300 DPI
const CARD_HEIGHT = 1300; // 11.0 cm @ 300 DPI

export interface RenderQrCardOptions {
  asesor: Asesor;
  svgElement: SVGSVGElement;
  includeDashedBorder?: boolean;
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

export async function renderQrCardToPngBlob({
  asesor,
  svgElement,
  includeDashedBorder = true,
  logoSrc = '/images/logo-interelectricos.png',
}: RenderQrCardOptions): Promise<Blob> {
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
  const titleText = isPunto
    ? '¿Cómo fue la entrega de tu pedido?'
    : '¿Cómo fue tu atención hoy?';
  const subtitleText = isPunto
    ? 'Escanea con tu celular y califica tu entrega'
    : 'Escanea con tu celular y califica';

  // 4. Título principal
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0F172A';
  ctx.font = `900 ${isPunto ? 40 : 46}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.fillText(titleText, CARD_WIDTH / 2, 218);

  // 5. Subtítulo
  ctx.fillStyle = '#64748B';
  ctx.font = '600 28px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(subtitleText, CARD_WIDTH / 2, 260);

  // 6. Marco sutil del QR
  const boxX = 91;
  const boxY = 296;
  const boxW = 881;
  const boxH = 936;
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
  triggerBlobDownload(blob, `qr-${options.asesor.codigoSlug}.png`);
}

export async function downloadQrBatchZip(
  items: Array<{ asesor: Asesor; svgElement: SVGSVGElement }>,
  includeDashedBorder = true
) {
  if (items.length === 0) return;

  if (items.length === 1) {
    await downloadSingleQrPng({
      asesor: items[0].asesor,
      svgElement: items[0].svgElement,
      includeDashedBorder,
    });
    return;
  }

  const entries: ZipFileEntry[] = [];
  for (const item of items) {
    const pngBlob = await renderQrCardToPngBlob({
      asesor: item.asesor,
      svgElement: item.svgElement,
      includeDashedBorder,
    });
    const buffer = await pngBlob.arrayBuffer();
    entries.push({
      name: `qr-${item.asesor.codigoSlug}.png`,
      data: new Uint8Array(buffer),
    });
  }

  const zipBlob = createZipBlob(entries);
  const dateStamp = new Date().toISOString().slice(0, 10);
  triggerBlobDownload(zipBlob, `fichas_qr_interelectricos_${dateStamp}.zip`);
}
