import type { ContainFit } from './gridMath';

export function renderGrid(
  ctx: CanvasRenderingContext2D,
  config: ContainFit & { 
    pageWmm: number; 
    pageHmm: number; 
    cellMm: number; 
  },
  img: HTMLImageElement | ImageBitmap | null,
  color: string,
  lineWidthMm: number,
  pxPerMm: number
): void {
  // Clear/White background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  // Draw Image
  if (img) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      img,
      config.offXmm * pxPerMm,
      config.offYmm * pxPerMm,
      config.drawWmm * pxPerMm,
      config.drawHmm * pxPerMm
    );
  }

  // Draw Grid
  ctx.strokeStyle = color;
  ctx.lineCap = 'butt';
  ctx.lineWidth = Math.max(1, lineWidthMm * pxPerMm);

  // Vertical lines
  const cols = Math.floor(config.pageWmm / config.cellMm);
  for (let i = 0; i <= cols; i++) {
    const x = i * config.cellMm;
    ctx.beginPath();
    ctx.moveTo(x * pxPerMm, 0);
    ctx.lineTo(x * pxPerMm, config.pageHmm * pxPerMm);
    ctx.stroke();
  }
  // Ensure remainder partial cell is closed at edge
  if (config.pageWmm % config.cellMm !== 0) {
    ctx.beginPath();
    ctx.moveTo(config.pageWmm * pxPerMm, 0);
    ctx.lineTo(config.pageWmm * pxPerMm, config.pageHmm * pxPerMm);
    ctx.stroke();
  }

  // Horizontal lines
  const rows = Math.floor(config.pageHmm / config.cellMm);
  for (let i = 0; i <= rows; i++) {
    const y = i * config.cellMm;
    ctx.beginPath();
    ctx.moveTo(0, y * pxPerMm);
    ctx.lineTo(config.pageWmm * pxPerMm, y * pxPerMm);
    ctx.stroke();
  }
  // Ensure remainder partial cell is closed at edge
  if (config.pageHmm % config.cellMm !== 0) {
    ctx.beginPath();
    ctx.moveTo(0, config.pageHmm * pxPerMm);
    ctx.lineTo(config.pageWmm * pxPerMm, config.pageHmm * pxPerMm);
    ctx.stroke();
  }
}
