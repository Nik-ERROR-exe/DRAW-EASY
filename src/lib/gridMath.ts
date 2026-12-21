/**
 * Pure functions for grid coordinate math.
 * All units are in millimeters internally.
 */

export interface ContainFit {
  drawWmm: number;
  drawHmm: number;
  offXmm: number;
  offYmm: number;
}

export interface ExportScale {
  pxPerMm: number;
  exportWpx: number;
  exportHpx: number;
  capped: boolean;
}

/**
 * For edge-to-edge rendering, drawWmm = pageWmm, drawHmm = pageHmm.
 */
export function computeContainFit(
  pageWmm: number,
  pageHmm: number
): ContainFit {
  return { drawWmm: pageWmm, drawHmm: pageHmm, offXmm: 0, offYmm: 0 };
}

/**
 * Computes export scale based on 300 DPI or native resolution,
 * constrained by browser canvas limits.
 */
export function computeExportScale(
  pageWmm: number,
  pageHmm: number,
  imgNatW: number,
  imgNatH: number
): ExportScale {
  const MAX_SIDE = 16384;
  const MAX_AREA = 200_000_000;

  // Use the larger of the two resolution ratios to ensure no degradation
  const pxPerMm_img = Math.max(imgNatW / pageWmm, imgNatH / pageHmm);
  const pxPerMm_300 = 300 / 25.4;
  let pxPerMm = Math.max(pxPerMm_300, pxPerMm_img);
  let capped = false;

  // Enforce side limit
  const sideFactor = Math.min(
    MAX_SIDE / (pageWmm * pxPerMm),
    MAX_SIDE / (pageHmm * pxPerMm),
    1
  );
  if (sideFactor < 1) { 
    pxPerMm *= sideFactor; 
    capped = true; 
  }

  // Enforce area limit
  const areaPx = (pageWmm * pxPerMm) * (pageHmm * pxPerMm);
  if (areaPx > MAX_AREA) {
    pxPerMm *= Math.sqrt(MAX_AREA / areaPx);
    capped = true;
  }

  return {
    pxPerMm,
    exportWpx: Math.max(1, Math.round(pageWmm * pxPerMm)),
    exportHpx: Math.max(1, Math.round(pageHmm * pxPerMm)),
    capped,
  };
}
