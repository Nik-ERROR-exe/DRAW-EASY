import { renderGrid } from './renderGrid';
import { computeContainFit, type ExportScale } from './gridMath';

export async function generateExportBlob(
  file: File,
  scale: ExportScale,
  color: string,
  lineWidthMm: number,
  config: { pageWidth: number, pageHeight: number, cellSize: number, unit: 'mm'|'cm' }
): Promise<Blob | null> {
  const img = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = scale.exportWpx;
  canvas.height = scale.exportHpx;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const unitFactor = config.unit === 'cm' ? 10 : 1;
  const pageWmm = config.pageWidth * unitFactor;
  const pageHmm = config.pageHeight * unitFactor;
  const cellMm = config.cellSize * unitFactor;

  // Use contain-fit for export
  const fit = computeContainFit(pageWmm, pageHmm, img.width, img.height);
  
  renderGrid(
    ctx, 
    { ...fit, pageWmm, pageHmm, cellMm }, 
    img, 
    color, 
    lineWidthMm, 
    scale.pxPerMm
  );

  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
  img.close();
  return blob;
}
