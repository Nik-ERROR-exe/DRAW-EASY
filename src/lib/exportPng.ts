import { renderGrid } from './renderGrid';
import { computeCoverFit, type ExportScale } from './gridMath';

async function loadImageBitmapOrElement(
  file: File
): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(file);
    } catch {
      // fallback below
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Could not decode image'));
      img.src = url;
    });
    return img;
  } finally {
    // keep url alive until image loaded; revoke after decode
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export async function generateExportBlob(
  file: File,
  scale: ExportScale,
  color: string,
  lineWidthMm: number,
  config: {
    pageWidth: number;
    pageHeight: number;
    cellSize: number;
    unit: 'mm' | 'cm';
  }
): Promise<Blob | null> {
  const img = await loadImageBitmapOrElement(file);
  const imgW = 'width' in img ? img.width : 0;
  const imgH = 'height' in img ? img.height : 0;

  const canvas = document.createElement('canvas');
  canvas.width = scale.exportWpx;
  canvas.height = scale.exportHpx;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    if ('close' in img && typeof img.close === 'function') img.close();
    return null;
  }

  const unitFactor = config.unit === 'cm' ? 10 : 1;
  const pageWmm = config.pageWidth * unitFactor;
  const pageHmm = config.pageHeight * unitFactor;
  const cellMm = config.cellSize * unitFactor;

  // Cover fit -> edge-to-edge, no white borders
  const fit = computeCoverFit(pageWmm, pageHmm, imgW, imgH);

  renderGrid(
    ctx,
    { ...fit, pageWmm, pageHmm, cellMm },
    img,
    color,
    lineWidthMm,
    scale.pxPerMm
  );

  const blob = await new Promise<Blob | null>((r) =>
    canvas.toBlob(r, 'image/png')
  );

  if ('close' in img && typeof img.close === 'function') img.close();
  return blob;
}